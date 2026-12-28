import 'package:deufra/features/speaking/voice.dart';
import 'package:flutter_test/flutter_test.dart';

class FakeRecognizer implements SpeechRecognizer {
  bool initOk = true;
  String? locale;
  void Function(String, bool)? _onResult;
  @override
  Future<bool> initialize({
    required void Function(String) onStatus,
    required void Function(String) onError,
  }) async => initOk;
  @override
  Future<void> listen({
    required String localeId,
    required void Function(String, bool) onResult,
  }) async {
    locale = localeId;
    _onResult = onResult;
  }

  void emit(String words, bool isFinal) => _onResult!(words, isFinal);
  @override
  Future<void> stop() async {}
  @override
  Future<void> cancel() async {}
}

class FakePipVoice implements PipVoice {
  final spoken = <(String, String)>[];
  bool stopped = false;
  @override
  Future<void> speak(String text, String lang) async =>
      spoken.add((text, lang));
  @override
  Future<void> stop() async => stopped = true;
}

void main() {
  test('locale by language', () {
    expect(VoiceController.localeFor('de'), 'de_DE');
    expect(VoiceController.localeFor('fr'), 'fr_FR');
  });

  test('voice flow: listen -> transcript -> reply spoken -> idle', () async {
    final rec = FakeRecognizer();
    final pip = FakePipVoice();
    final phases = <VoicePhase>[];
    late VoiceController c;
    c = VoiceController(
      recognizer: rec,
      pipVoice: pip,
      onTranscript: (t) async => 'Hallo! Du sagtest: $t',
    )..addListener(() => phases.add(c.phase));
    await c.toggleMic('de');
    expect(rec.locale, 'de_DE');
    expect(c.phase, VoicePhase.listening);
    rec.emit('Guten Morgen', false);
    expect(c.partial, 'Guten Morgen');
    rec.emit('Guten Morgen', true);
    await Future<void>.delayed(Duration.zero);
    expect(pip.spoken, [('Hallo! Du sagtest: Guten Morgen', 'de')]);
    expect(c.phase, VoicePhase.idle);
    expect(phases, contains(VoicePhase.thinking));
    expect(phases, contains(VoicePhase.speaking));
  });

  test('mic unavailable -> error state, no crash', () async {
    final c = VoiceController(
      recognizer: FakeRecognizer()..initOk = false,
      pipVoice: FakePipVoice(),
      onTranscript: (_) async => null,
    );
    await c.toggleMic('fr');
    expect(c.phase, VoicePhase.error);
    expect(c.error, contains('Microphone'));
  });

  test('empty transcript -> idle, nothing sent', () async {
    final rec = FakeRecognizer();
    var sent = false;
    final c = VoiceController(
      recognizer: rec,
      pipVoice: FakePipVoice(),
      onTranscript: (_) async {
        sent = true;
        return null;
      },
    );
    await c.toggleMic('de');
    rec.emit('   ', true);
    await Future<void>.delayed(Duration.zero);
    expect(sent, isFalse);
    expect(c.phase, VoicePhase.idle);
  });
}
