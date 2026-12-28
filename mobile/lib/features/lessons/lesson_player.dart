import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/auth.dart';
import '../../core/theme.dart';
import '../../widgets/widgets.dart';
import '../speaking/voice.dart';

typedef Json = Map<String, dynamic>;
List<dynamic> _list(dynamic v) => v is List ? v : const [];
Json _map(dynamic v) => v is Map<String, dynamic> ? v : const {};
String _s(dynamic v, [String f = '']) => v?.toString() ?? f;

String normalizeAnswer(String s) => s
    .toLowerCase()
    .trim()
    .replaceAll(RegExp(r'[.!?,;:]'), '')
    .replaceAll(RegExp(r'\s+'), ' ');

/// Pure game logic (unit-tested): pass gate mirrors server rules —
/// normal lesson: every non-skipped round correct, at most half
/// skipped; boss: 80% first-try.
class LessonGame {
  LessonGame({required this.total, this.boss = false});
  final int total;
  final bool boss;
  int index = 0, correct = 0, skipped = 0, firstTryCorrect = 0;
  final _attempted = <int>{};

  bool get finished => index >= total;
  double get progress => total == 0 ? 1 : index / total;
  int get stars => total == 0
      ? 0
      : (firstTryCorrect / total >= 0.9
          ? 3
          : firstTryCorrect / total >= 0.7
              ? 2
              : 1);
  bool get canSkip => skipped < total ~/ 2;

  /// Returns true when the round is cleared and game advances.
  bool answer(bool ok) {
    if (finished) return false;
    final first = _attempted.add(index);
    if (ok) {
      correct++;
      if (first) firstTryCorrect++;
      index++;
      return true;
    }
    if (boss) {
      index++; // boss: wrong moves on, no same-question retry
      return true;
    }
    return false; // retry directly, feedback stays on top
  }

  void skip() {
    if (finished || !canSkip) return;
    skipped++;
    index++;
  }

  /// Resume exactly where left off (Dev, 2026-12-28).
  void restore({required int index, required int correct, required int skipped}) {
    this.index = index.clamp(0, total);
    this.correct = correct;
    this.skipped = skipped;
    for (var i = 0; i < this.index; i++) {
      _attempted.add(i);
    }
    firstTryCorrect = correct;
  }

  bool get passed => boss
      ? firstTryCorrect >= (total * 0.8).ceil()
      : correct + skipped == total && skipped <= total ~/ 2;
}

class LessonPlayerScreen extends StatefulWidget {
  const LessonPlayerScreen({super.key, required this.auth, required this.slug});
  final AuthController auth;
  final String slug;
  @override
  State<LessonPlayerScreen> createState() => _State();
}

class _State extends State<LessonPlayerScreen> {
  Json? _data;
  Json? _activity;
  String? _error;
  bool _playing = false;
  bool _cleared = false;
  String? _gateMsg;
  LessonGame? _game;
  Json? _session;
  (bool, String)? _feedback; // shown ON TOP of question (Dev rule)

  String get _lang => widget.slug.startsWith('fr:') ? 'fr' : 'de';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final results = await Future.wait([
        widget.auth.api.get(
            '/api/lessons?lang=$_lang&slug=${Uri.encodeComponent(widget.slug)}'),
        widget.auth.api.get(
            '/api/activities?lang=$_lang&lesson=${Uri.encodeComponent(widget.slug)}'),
        widget.auth.api.get(
            '/api/lessons?view=session&slug=${Uri.encodeComponent('${widget.slug}:act:lesson')}'),
      ]);
      if (!mounted) return;
      setState(() {
        _data = results[0];
        _activity = _map(results[1]['activity']);
        _session = _map(results[2]['session']);
        _error = null;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
  }

  List<Json> get _rounds =>
      [for (final r in _list(_activity?['rounds'])) _map(r)];

  void _startGame() => setState(() {
        _playing = true;
        _feedback = null;
        _game = LessonGame(
            total: _rounds.length, boss: _activity?['boss'] == true);
        final sess = _session;
        if (sess != null && sess.isNotEmpty) {
          _game!.restore(
            index: (sess['roundIdx'] as num?)?.toInt() ?? 0,
            correct: (sess['score'] as num?)?.toInt() ?? 0,
            skipped: (sess['skipped'] as num?)?.toInt() ?? 0,
          );
        }
      });

  /// Save in-progress state after every question (Dev, 2026-12-28):
  /// closing the app resumes at the exact question, server-side so
  /// website and app share the same place.
  void _saveSession() {
    final game = _game;
    if (game == null || game.finished) return;
    widget.auth.api.post('/api/lessons', {
      'action': 'save-session',
      'slug': _s(_activity?['id'], '${widget.slug}:act:lesson'),
      'roundIdx': game.index,
      'score': game.correct,
      'skipped': game.skipped,
      'scoredRounds': [for (var i = 0; i < game.index; i++) i],
    }).catchError((_) => <String, dynamic>{});
  }

  Future<void> _onAnswer(bool ok, [String? why]) async {
    final game = _game!;
    final advanced = game.answer(ok);
    setState(() => _feedback = (
          ok,
          ok
              ? 'Correct! ${why ?? ''}'.trim()
              : 'Not quite — try again. ${why ?? ''}'.trim()
        ));
    if (advanced && game.finished) {
      await Future<void>.delayed(const Duration(milliseconds: 700));
      await _finish();
    } else if (advanced) {
      _saveSession();
      await Future<void>.delayed(const Duration(milliseconds: 700));
      if (mounted) setState(() => _feedback = null);
    }
  }

  Future<void> _finish() async {
    final game = _game!;
    if (!game.passed) {
      setState(() {
        _playing = false;
        _gateMsg = game.boss
            ? 'Boss not beaten yet — you need 80%. Quick repair, then try again.'
            : 'Not cleared yet — every question must be correct.';
      });
      return;
    }
    try {
      // Activity first (+10 XP, pass gate), then lesson (+20 XP).
      await widget.auth.api.post('/api/lessons', {
        'slug': _s(_activity?['id'], '${widget.slug}:act:lesson'),
        'score': game.boss ? game.firstTryCorrect : game.correct,
        'total': game.boss ? game.total : game.correct,
        'skipped': game.skipped,
      });
      final d = await widget.auth.api
          .post('/api/lessons', {'slug': widget.slug});
      if (!mounted) return;
      setState(() {
        _cleared = true;
        _playing = false;
        _gateMsg = null;
        _data = {...?_data, 'nextLesson': d['nextLesson']};
      });
    } catch (e) {
      if (mounted) {
        setState(() {
          _playing = false;
          _gateMsg = e.toString();
        });
      }
    }
  }

  @override
  Widget build(BuildContext c) {
    return Scaffold(
      body: SafeArea(child: _body(c)),
    );
  }

  Widget _body(BuildContext c) {
    if (_error != null) {
      return Column(children: [
        _topBar(c, ''),
        Expanded(child: ErrorState(message: _error!, onRetry: _load)),
      ]);
    }
    if (_data == null) return const PageSkeleton();
    final lesson = _map(_data!['lesson']);
    if (lesson.isEmpty) {
      return Column(children: [
        _topBar(c, ''),
        const Expanded(
            child: EmptyState(
                title: 'Lesson not found',
                message: 'This circle is not on your path.')),
      ]);
    }
    final prev = _map(_data!['prev']);
    final completed = lesson['completed'] == true || _cleared;
    final locked = !completed && prev.isNotEmpty && prev['completed'] != true;
    if (locked) {
      return Column(children: [
        _topBar(c, _s(lesson['level'])),
        Expanded(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Pip(size: 110),
                const SizedBox(height: 12),
                const Text('This lesson is locked',
                    style:
                        TextStyle(fontSize: 24, fontWeight: FontWeight.w900)),
                const SizedBox(height: 8),
                Text('${_s(lesson['unit'])} · ${_s(lesson['role'])}',
                    style: const TextStyle(color: DeuFraColors.muted)),
                const SizedBox(height: 20),
                ChunkyButton(
                  label: 'Go to my current lesson',
                  onPressed: () => Navigator.of(c).pushReplacement(
                      MaterialPageRoute(
                          builder: (_) => LessonPlayerScreen(
                              auth: widget.auth, slug: _s(prev['slug'])))),
                ),
              ]),
            ),
          ),
        ),
      ]);
    }
    if (_cleared) return _complete(c, lesson);
    if (completed) return _completedView(c, lesson);
    if (_playing && _game != null && !_game!.finished) return _gameView(c);
    return _lessonView(c, lesson, completed);
  }

  Widget _topBar(BuildContext c, String chip) => Padding(
        padding: const EdgeInsets.fromLTRB(12, 12, 20, 4),
        child: Row(children: [
          TextButton.icon(
            onPressed: () => Navigator.of(c).maybePop(),
            icon: const Icon(Icons.arrow_back),
            label: const Text('Back'),
          ),
          const Spacer(),
          if (chip.isNotEmpty) Chip(label: Text(chip)),
        ]),
      );

  Widget _complete(BuildContext c, Json lesson) {
    final following = _map(_data?['following']);
    final next = _s(_data?['nextLesson'], _s(following['slug']));
    final stars = _game?.stars ?? 3;
    return Column(children: [
      _topBar(c, _s(lesson['level'])),
      Expanded(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Pip(size: 170),
              const SizedBox(height: 12),
              const Text('Lesson complete!',
                  style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
              const SizedBox(height: 8),
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                for (var i = 0; i < 3; i++)
                  Icon(Icons.star,
                      size: 40,
                      color: i < stars
                          ? const Color(0xFFF59E0B)
                          : DeuFraColors.border),
              ]),
              const SizedBox(height: 8),
              const Text('+30 XP earned',
                  style: TextStyle(
                      fontWeight: FontWeight.w800, color: DeuFraColors.green)),
              const SizedBox(height: 24),
              if (next.isNotEmpty)
                ChunkyButton(
                  label: 'Next lesson',
                  onPressed: () => Navigator.of(c).pushReplacement(
                      MaterialPageRoute(
                          builder: (_) => LessonPlayerScreen(
                              auth: widget.auth, slug: next))),
                ),
              const SizedBox(height: 10),
              TextButton(
                  onPressed: () => Navigator.of(c).maybePop(),
                  child: const Text('Back to my path')),
            ]),
          ),
        ),
      ),
    ]);
  }

  /// Completed lesson can never be repeated (Dev, 2026-12-28).
  Widget _completedView(BuildContext c, Json lesson) {
    final following = _map(_data?['following']);
    final next = _s(_data?['nextLesson'], _s(following['slug']));
    return Column(children: [
      _topBar(c, _s(lesson['level'])),
      Expanded(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Pip(size: 150),
              const SizedBox(height: 12),
              const Text('Lesson completed',
                  style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
              const SizedBox(height: 8),
              Text('${_s(lesson['unit'])} · ${_s(lesson['role'])} — done. Keep moving forward!',
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: DeuFraColors.muted)),
              const SizedBox(height: 24),
              if (next.isNotEmpty)
                ChunkyButton(
                  label: 'Go to my next lesson',
                  onPressed: () => Navigator.of(c).pushReplacement(
                      MaterialPageRoute(
                          builder: (_) => LessonPlayerScreen(
                              auth: widget.auth, slug: next))),
                ),
              const SizedBox(height: 10),
              TextButton(
                  onPressed: () => Navigator.of(c).maybePop(),
                  child: const Text('Back to my path')),
            ]),
          ),
        ),
      ),
    ]);
  }

  Widget _lessonView(BuildContext c, Json lesson, bool completed) {
    final idx = (_data?['index'] as num?)?.toInt() ?? 0;
    final total = (_data?['total'] as num?)?.toInt() ?? 0;
    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        _topBar(c, '${_s(lesson['level'])} · ${_s(lesson['unit'])}'),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Lesson ${idx + 1} of $total',
                style: const TextStyle(
                    color: DeuFraColors.muted, fontWeight: FontWeight.w700)),
            Text(_s(lesson['role'], _s(lesson['title'])),
                style:
                    const TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
            Text(_s(lesson['title']),
                style: const TextStyle(color: DeuFraColors.muted)),
            if (completed)
              _banner(true, 'Cleared!'),
            if (_gateMsg != null) _banner(false, _gateMsg!),
            if (_s(lesson['canDo']).isNotEmpty)
              _section('You can do this', _s(lesson['canDo'])),
            if (_s(lesson['story']).isNotEmpty)
              _section('Story', _s(lesson['story'])),
            if (_s(lesson['body']).isNotEmpty)
              _section('Look at the new words', _s(lesson['body'])),
            for (final ex in _list(lesson['examples']))
              _example(_map(ex)),
            if (_list(lesson['dialogue']).isNotEmpty) ...[
              _section('Listen to the talk', ''),
              for (final d in _list(lesson['dialogue']))
                _example(_map(d)),
            ],
            if (_map(lesson['grammar']).isNotEmpty) ...[
              _section('Grammar: ${_s(_map(lesson['grammar'])['title'])}',
                  _s(_map(lesson['grammar'])['plainEnglish'])),
              for (final ex in _list(_map(lesson['grammar'])['examples']))
                _example(_map(ex)),
            ],
            if (_s(lesson['mission']).isNotEmpty)
              _section('Real-life mission', _s(lesson['mission'])),
            const SizedBox(height: 20),
            if (_rounds.isEmpty)
              const EmptyState(
                  title: 'Game loading',
                  message: 'The 24-question game is on its way.')
            else
              ChunkyButton(
                label: (_session != null && _session!.isNotEmpty && ((_session!['roundIdx'] as num?)?.toInt() ?? 0) > 0) ? 'Continue where I left off' : 'Now play the game!',
                onPressed: _startGame,
              ),
          ]),
        ),
      ],
    );
  }

  Widget _banner(bool ok, String text) => Container(
        margin: const EdgeInsets.only(top: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: ok ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Row(children: [
          Icon(ok ? Icons.check_circle : Icons.info,
              color: ok ? DeuFraColors.green : DeuFraColors.red),
          const SizedBox(width: 10),
          Expanded(child: Text(text,
              style: const TextStyle(fontWeight: FontWeight.w700))),
        ]),
      );

  Widget _section(String title, String body) => Padding(
        padding: const EdgeInsets.only(top: 18),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title,
              style:
                  const TextStyle(fontSize: 19, fontWeight: FontWeight.w900)),
          if (body.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(body, style: const TextStyle(height: 1.45)),
          ],
        ]),
      );

  Widget _example(Json ex) {
    final target = _s(ex['target'] ?? ex['text'] ?? ex['line'] ?? ex['de'] ?? ex['fr']);
    final english = _s(ex['english'] ?? ex['translation'] ?? ex['meaning']);
    final speaker = _s(ex['speaker'] ?? ex['who']);
    if (target.isEmpty && english.isEmpty) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.only(top: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFF4F4F5),
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (speaker.isNotEmpty)
              Text(speaker,
                  style: const TextStyle(
                      color: DeuFraColors.muted,
                      fontWeight: FontWeight.w700,
                      fontSize: 12)),
            if (target.isNotEmpty)
              Text(target,
                  style: const TextStyle(
                      fontWeight: FontWeight.w800, fontSize: 16)),
            if (english.isNotEmpty)
              Text(english,
                  style: const TextStyle(color: DeuFraColors.muted)),
          ]),
        ),
        if (target.isNotEmpty)
          IconButton(
            icon: const Icon(Icons.volume_up),
            onPressed: () =>
                BackendPipVoice(widget.auth.api).speak(target, _lang),
          ),
      ]),
    );
  }

  Widget _gameView(BuildContext c) {
    final game = _game!;
    final round = _rounds[game.index];
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
      children: [
        Row(children: [
          TextButton.icon(
            onPressed: () => setState(() => _playing = false),
            icon: const Icon(Icons.arrow_back),
            label: const Text('Back'),
          ),
          const Spacer(),
          Text('Question ${game.index + 1} of ${game.total}',
              style: const TextStyle(fontWeight: FontWeight.w800)),
        ]),
        const SizedBox(height: 8),
        LinearProgressIndicator(
          value: game.progress,
          minHeight: 10,
          borderRadius: BorderRadius.circular(5),
          color: DeuFraColors.red,
          backgroundColor: DeuFraColors.border,
        ),
        // Feedback ON TOP of the question (Dev rule).
        if (_feedback != null) _banner(_feedback!.$1, _feedback!.$2),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFFEFF6FF),
            borderRadius: BorderRadius.circular(18),
          ),
          child: Text(_s(round['instruction'], 'Answer'),
              textAlign: TextAlign.center,
              style: const TextStyle(fontWeight: FontWeight.w800)),
        ),
        const SizedBox(height: 16),
        _RoundPlayer(
          key: ValueKey(game.index),
          round: round,
          lang: _lang,
          auth: widget.auth,
          onAnswer: _onAnswer,
        ),
        if (game.canSkip && !game.boss)
          TextButton(
            onPressed: () async {
              game.skip();
              _saveSession();
              setState(() => _feedback = null);
              if (game.finished) await _finish();
            },
            child: const Text('Skip this one'),
          ),
      ],
    );
  }
}

class _RoundPlayer extends StatefulWidget {
  const _RoundPlayer({
    super.key,
    required this.round,
    required this.lang,
    required this.auth,
    required this.onAnswer,
  });
  final Json round;
  final String lang;
  final AuthController auth;
  final Future<void> Function(bool, [String?]) onAnswer;
  @override
  State<_RoundPlayer> createState() => _RoundState();
}

class _RoundState extends State<_RoundPlayer> {
  String? _picked;
  final _type = TextEditingController();
  final _built = <String>[];
  final _matched = <String>{};
  String? _selLeft;
  String _heard = '';
  bool _listening = false;

  Json get r => widget.round;
  String get kind => _s(r['kind'], 'choice');

  @override
  void dispose() {
    _type.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext c) {
    return switch (kind) {
      'match' || 'flip' => _pairs(),
      'order' => _order(),
      'type' => _typeRound(),
      'speak' => _speak(),
      _ => _choice(),
    };
  }

  Widget _prompt(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Text(text,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
      );

  Widget _choice() {
    final answer = _s(r['answer']);
    return Column(children: [
      _prompt(_s(r['prompt'])),
      if (_s(r['speak']).isNotEmpty)
        IconButton.filled(
          icon: const Icon(Icons.volume_up),
          onPressed: () =>
              BackendPipVoice(widget.auth.api).speak(_s(r['speak']), widget.lang),
        ),
      for (final o in _list(r['options']))
        Padding(
          padding: const EdgeInsets.only(top: 10),
          child: SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.all(16),
                backgroundColor: _picked == '$o'
                    ? ('$o' == answer
                        ? DeuFraColors.green
                        : DeuFraColors.red)
                    : null,
                foregroundColor: _picked == '$o' ? Colors.white : null,
              ),
              onPressed: () {
                setState(() => _picked = '$o');
                widget.onAnswer('$o' == answer, _s(r['why']));
                if ('$o' != answer) {
                  Future<void>.delayed(const Duration(milliseconds: 600),
                      () { if (mounted) setState(() => _picked = null); });
                }
              },
              child: Text('$o', style: const TextStyle(fontSize: 17)),
            ),
          ),
        ),
    ]);
  }

  Widget _typeRound() => Column(children: [
        _prompt(_s(r['prompt'])),
        TextField(
          controller: _type,
          textAlign: TextAlign.center,
          decoration: const InputDecoration(hintText: 'Type this word...'),
          onSubmitted: (_) => _checkType(),
        ),
        const SizedBox(height: 14),
        ChunkyButton(label: 'Check', onPressed: _checkType),
      ]);

  void _checkType() {
    final ok = normalizeAnswer(_type.text) == normalizeAnswer(_s(r['answer']));
    widget.onAnswer(ok, _s(r['why']));
    if (!ok) _type.clear();
  }

  Widget _order() {
    final words = [for (final w in _list(r['words'])) '$w'];
    final joiner = words.every((w) => w.length == 1) ? '' : ' ';
    return Column(children: [
      _prompt(_s(r['prompt'])),
      Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
            color: const Color(0xFFF4F4F5),
            borderRadius: BorderRadius.circular(18)),
        child: Text(_built.isEmpty ? '...' : _built.join(joiner),
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
      ),
      const SizedBox(height: 14),
      Wrap(spacing: 8, runSpacing: 8, alignment: WrapAlignment.center, children: [
        for (var i = 0; i < words.length; i++)
          ChoiceChip(
            label: Text(words[i]),
            selected: _built.where((w) => w == words[i]).length >
                words.sublist(0, i).where((w) => w == words[i]).length &&
                _built.contains(words[i]),
            onSelected: _built.length < words.length &&
                    _built.where((w) => w == words[i]).length <
                        words.where((w) => w == words[i]).length
                ? (_) => setState(() => _built.add(words[i]))
                : null,
          ),
      ]),
      const SizedBox(height: 14),
      Row(mainAxisAlignment: MainAxisAlignment.center, children: [
        TextButton(
            onPressed: () => setState(_built.clear),
            child: const Text('Clear')),
        const SizedBox(width: 10),
        ChunkyButton(
          label: 'Check',
          onPressed: _built.length == words.length
              ? () {
                  final ok = normalizeAnswer(_built.join(joiner)) ==
                      normalizeAnswer(_s(r['answer']));
                  widget.onAnswer(ok, _s(r['why']));
                  if (!ok) setState(_built.clear);
                }
              : null,
        ),
      ]),
    ]);
  }

  Widget _pairs() {
    final pairs = [
      for (final p in _list(r['pairs']))
        if (p is List && p.length >= 2) ('${p[0]}', '${p[1]}'),
    ];
    final rights = [for (final p in pairs) p.$2]..sort();
    return Column(children: [
      for (final p in pairs)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Row(children: [
            Expanded(
              child: OutlinedButton(
                style: OutlinedButton.styleFrom(
                  backgroundColor: _matched.contains(p.$1)
                      ? DeuFraColors.green
                      : _selLeft == p.$1
                          ? DeuFraColors.red
                          : null,
                  foregroundColor:
                      _matched.contains(p.$1) || _selLeft == p.$1
                          ? Colors.white
                          : null,
                ),
                onPressed: _matched.contains(p.$1)
                    ? null
                    : () => setState(() => _selLeft = p.$1),
                child: Text(p.$1),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: OutlinedButton(
                onPressed: () {
                  final left = _selLeft;
                  if (left == null) return;
                  final pair = pairs.firstWhere((x) => x.$1 == left);
                  if (pair.$2 == rights[pairs.indexOf(p)]) {
                    setState(() {
                      _matched.add(left);
                      _selLeft = null;
                    });
                    if (_matched.length == pairs.length) {
                      widget.onAnswer(true);
                    }
                  } else {
                    widget.onAnswer(false);
                    setState(() => _selLeft = null);
                  }
                },
                child: Text(rights[pairs.indexOf(p)]),
              ),
            ),
          ]),
        ),
    ]);
  }

  Widget _speak() {
    final say = _s(r['say'], _s(r['prompt']));
    return Column(children: [
      _prompt(say),
      if (_s(r['english']).isNotEmpty)
        Text(_s(r['english']),
            style: const TextStyle(color: DeuFraColors.muted)),
      const SizedBox(height: 14),
      Row(mainAxisAlignment: MainAxisAlignment.center, children: [
        IconButton.filled(
          icon: const Icon(Icons.volume_up),
          onPressed: () =>
              BackendPipVoice(widget.auth.api).speak(say, widget.lang),
        ),
        const SizedBox(width: 16),
        IconButton.filled(
          icon: Icon(_listening ? Icons.stop : Icons.mic),
          style: IconButton.styleFrom(backgroundColor: DeuFraColors.red),
          onPressed: _listen,
        ),
      ]),
      if (_heard.isNotEmpty) ...[
        const SizedBox(height: 10),
        Text('You said: $_heard',
            style: const TextStyle(fontStyle: FontStyle.italic)),
      ],
    ]);
  }

  Future<void> _listen() async {
    final rec = PluginSpeechRecognizer();
    final ok = await rec.initialize(
        onStatus: (_) {}, onError: (_) => setState(() => _listening = false));
    if (!ok) {
      widget.onAnswer(false, 'Microphone unavailable.');
      return;
    }
    setState(() => _listening = true);
    await rec.listen(
      localeId: VoiceController.localeFor(widget.lang),
      onResult: (words, isFinal) {
        setState(() => _heard = words);
        if (!isFinal) return;
        setState(() => _listening = false);
        final say = _s(r['say'], _s(r['prompt']));
        widget.onAnswer(normalizeAnswer(words) == normalizeAnswer(say));
      },
    );
  }
}
