import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:speech_to_text/speech_recognition_error.dart';
import 'package:speech_to_text/speech_recognition_result.dart';
import 'package:speech_to_text/speech_to_text.dart';

import '../../core/api.dart';

/// Hybrid Speaking voice (Gaurav, 28 Dec 2026):
/// - Speech-to-text on the phone (free, de_DE / fr_FR locales).
/// - Pip's voice from the backend, same as website: GET /api/tts
///   (Azure neural mp3, cached). If the backend answers 501/502
///   (voice not configured / provider down) the phone voice speaks,
///   exactly like the website falls back to the browser voice.
enum VoicePhase { idle, listening, thinking, speaking, error }

abstract class SpeechRecognizer {
  Future<bool> initialize({
    required void Function(String status) onStatus,
    required void Function(String error) onError,
  });
  Future<void> listen({
    required String localeId,
    required void Function(String words, bool isFinal) onResult,
  });
  Future<void> stop();
  Future<void> cancel();
}

abstract class PipVoice {
  Future<void> speak(String text, String lang);
  Future<void> stop();
}

/// Voice state machine, testable with fakes (no real mic in tests).
class VoiceController extends ChangeNotifier {
  VoiceController({
    required this.recognizer,
    required this.pipVoice,
    required this.onTranscript,
  });

  final SpeechRecognizer recognizer;
  final PipVoice pipVoice;

  /// Final transcript -> screen sends it to /api/speaking/chat and
  /// returns Pip's reply text (null/empty = nothing to speak).
  final Future<String?> Function(String transcript) onTranscript;

  VoicePhase phase = VoicePhase.idle;
  String partial = '';
  String? error;
  bool _initialized = false;

  static String localeFor(String lang) => lang == 'fr' ? 'fr_FR' : 'de_DE';

  void _set(VoicePhase p, {String? error}) {
    phase = p;
    this.error = error;
    notifyListeners();
  }

  Future<void> toggleMic(String lang) async {
    if (phase == VoicePhase.listening) {
      await recognizer.stop(); // final result arrives via onResult
      return;
    }
    if (phase == VoicePhase.speaking) {
      await stopSpeaking();
      return;
    }
    if (phase == VoicePhase.thinking) return;
    partial = '';
    if (!_initialized) {
      _initialized = await recognizer.initialize(
        onStatus: (_) {},
        onError: (e) => _set(VoicePhase.error, error: e),
      );
      if (!_initialized) {
        _set(VoicePhase.error,
            error: 'Microphone unavailable. Allow mic permission and retry.');
        return;
      }
    }
    _set(VoicePhase.listening);
    await recognizer.listen(
      localeId: localeFor(lang),
      onResult: (words, isFinal) async {
        partial = words;
        notifyListeners();
        if (!isFinal) return;
        final transcript = words.trim();
        if (transcript.isEmpty) {
          _set(VoicePhase.idle);
          return;
        }
        _set(VoicePhase.thinking);
        try {
          final reply = await onTranscript(transcript);
          if (reply == null || reply.trim().isEmpty) {
            _set(VoicePhase.idle);
            return;
          }
          _set(VoicePhase.speaking);
          await pipVoice.speak(reply, lang);
          if (phase == VoicePhase.speaking) _set(VoicePhase.idle);
        } catch (e) {
          _set(VoicePhase.error, error: e.toString());
        }
      },
    );
  }

  /// Speak a reply that came from typed input too.
  Future<void> speakReply(String text, String lang) async {
    _set(VoicePhase.speaking);
    try {
      await pipVoice.speak(text, lang);
      if (phase == VoicePhase.speaking) _set(VoicePhase.idle);
    } catch (e) {
      _set(VoicePhase.error, error: e.toString());
    }
  }

  Future<void> stopSpeaking() async {
    await pipVoice.stop();
    _set(VoicePhase.idle);
  }

  @override
  void dispose() {
    recognizer.cancel();
    pipVoice.stop();
    super.dispose();
  }
}

class PluginSpeechRecognizer implements SpeechRecognizer {
  final _stt = SpeechToText();

  @override
  Future<bool> initialize({
    required void Function(String status) onStatus,
    required void Function(String error) onError,
  }) =>
      _stt.initialize(
        onStatus: onStatus,
        onError: (SpeechRecognitionError e) => onError(
          e.errorMsg == 'error_permission'
              ? 'Microphone permission denied. Allow it in Settings.'
              : 'Could not hear that. Try again.',
        ),
      );

  @override
  Future<void> listen({
    required String localeId,
    required void Function(String words, bool isFinal) onResult,
  }) =>
      _stt.listen(
        onResult: (SpeechRecognitionResult r) =>
            onResult(r.recognizedWords, r.finalResult),
        listenOptions: SpeechListenOptions(
          localeId: localeId,
          partialResults: true,
          cancelOnError: true,
        ),
      );

  @override
  Future<void> stop() => _stt.stop();

  @override
  Future<void> cancel() => _stt.cancel();
}

/// Backend TTS first (same Pip voice as website), phone voice fallback.
class BackendPipVoice implements PipVoice {
  BackendPipVoice(this.api);

  final ApiClient api;
  double rate = 0.9;
  final _player = AudioPlayer();
  final _fallback = FlutterTts();
  Completer<void>? _done;

  @override
  Future<void> speak(String text, String lang) async {
    final clean = text.trim();
    if (clean.isEmpty) return;
    try {
      final bytes = await api.getBytes('/api/tts', query: {
        'lang': lang,
        'text': clean.length > 600 ? clean.substring(0, 600) : clean,
        'rate': '$rate',
      });
      await _play(bytes);
    } on ApiException catch (e) {
      // 501 = neural voice not configured, 502 = provider down:
      // website falls back to browser voice, app to phone voice.
      if (e.statusCode == 501 || e.statusCode == 502) {
        await _speakFallback(clean, lang);
      } else {
        rethrow;
      }
    }
  }

  Future<void> _play(Uint8List bytes) async {
    _done = Completer<void>();
    final sub = _player.onPlayerComplete.listen((_) {
      if (!(_done?.isCompleted ?? true)) _done!.complete();
    });
    await _player.play(BytesSource(bytes, mimeType: 'audio/mpeg'));
    await _done!.future;
    await sub.cancel();
  }

  Future<void> _speakFallback(String text, String lang) async {
    await _fallback.setLanguage(lang == 'fr' ? 'fr-FR' : 'de-DE');
    await _fallback.setSpeechRate(0.45);
    _done = Completer<void>();
    _fallback.setCompletionHandler(() {
      if (!(_done?.isCompleted ?? true)) _done!.complete();
    });
    await _fallback.speak(text);
    await _done!.future;
  }

  @override
  Future<void> stop() async {
    await _player.stop();
    await _fallback.stop();
    if (!(_done?.isCompleted ?? true)) _done!.complete();
  }
}
