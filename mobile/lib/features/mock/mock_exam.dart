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
num _n(dynamic v) => v is num ? v : num.tryParse('$v') ?? 0;

/// Same loose compare as the website mock: case, ß, accents and
/// punctuation don't block a typed answer.
String normalizeMockAnswer(String v) {
  var s = v.toLowerCase().replaceAll('ß', 'ss');
  const accents = {
    'à': 'a',
    'á': 'a',
    'â': 'a',
    'ä': 'ae',
    'ã': 'a',
    'å': 'a',
    'è': 'e',
    'é': 'e',
    'ê': 'e',
    'ë': 'e',
    'ì': 'i',
    'í': 'i',
    'î': 'i',
    'ï': 'i',
    'ò': 'o',
    'ó': 'o',
    'ô': 'o',
    'ö': 'oe',
    'õ': 'o',
    'ù': 'u',
    'ú': 'u',
    'û': 'u',
    'ü': 'ue',
    'ç': 'c',
    'ñ': 'n',
    'ÿ': 'y',
    'œ': 'oe',
    'æ': 'ae',
  };
  accents.forEach((k, r) => s = s.replaceAll(k, r));
  return s
      .replaceAll(RegExp(r'[^a-z0-9 ]'), ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}

String fmtMockTime(int s) =>
    '${s ~/ 60}:${(s < 0 ? 0 : s % 60).toString().padLeft(2, '0')}';

String fmtMockScore(num v) =>
    v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);

/// Pure mock logic (unit-tested), mirroring the website test pattern
/// exactly: 4 sections (Listening / Reading / Writing / Speaking) ×
/// 25 points = 100, 5 points per question, timed with auto-submit at
/// zero, pass rule taken from the paper (German A1/A2 60/100, German
/// B1+ 60/100 + 15/25 per part, French 50/100 + 5/25 per part).
/// No retry/skip during the exam — empty answers score 0, finishing
/// early with empties needs a confirm, like the website.
class MockExam {
  MockExam(this.paper)
    : secondsLeft = (_n(paper['durationMinutes']) * 60).round();

  final Json paper;
  final answers = <String, String>{};
  final checks = <String, List<bool>>{};
  final transcripts = <String, String>{};
  final showModel = <String, bool>{};
  int secondsLeft;
  bool submitted = false;
  bool confirmSubmit = false;

  List<Json> get sections => [
    for (final s in _list(paper['sections'])) _map(s),
  ];
  List<Json> get allQuestions => [
    for (final s in sections)
      for (final q in _list(s['questions'])) _map(q),
  ];

  static int minutesFor(String lang, String level) =>
      const {
        'A1': 65,
        'A2': 90,
        'B1': 120,
        'B2': 150,
        'C1': 180,
        'C2': 210,
      }[level]! +
      (lang == 'fr' ? 15 : 0);

  static String passTextFor(String lang, String level) => lang == 'de'
      ? (['B1', 'B2', 'C1', 'C2'].contains(level)
            ? 'Pass: 15 / 25 in every part · 60 / 100 overall'
            : 'Pass: 60 / 100')
      : 'Pass: 5 / 25 in every part · 50 / 100 overall';

  int get answeredCount => allQuestions.where((q) {
    final id = _s(q['id']);
    return q['kind'] == 'speaking'
        ? (checks[id] ?? const []).any((c) => c)
        : (answers[id]?.trim().isNotEmpty ?? false);
  }).length;

  double questionScore(Json q) {
    final id = _s(q['id']);
    final points = _n(q['points']).toDouble();
    if (q['kind'] == 'speaking') {
      final total = _list(q['checklist']).length;
      final denom = total == 0 ? 3 : total;
      final done = (checks[id] ?? const []).where((c) => c).length;
      return (done / denom * points * 10).round() / 10;
    }
    final answer = answers[id];
    if (answer == null || answer.isEmpty) return 0;
    if (q['kind'] == 'choice') return answer == q['answer'] ? points : 0;
    final accepted = [
      _s(q['answer']),
      for (final a in _list(q['accept'])) _s(a),
    ].map(normalizeMockAnswer);
    return accepted.contains(normalizeMockAnswer(answer)) ? points : 0;
  }

  List<(Json, double)> get sectionScores => [
    for (final s in sections)
      (
        s,
        ([
                      for (final q in _list(s['questions'])) _map(q),
                    ].fold<double>(0, (sum, q) => sum + questionScore(q)) *
                    10)
                .round() /
            10,
      ),
  ];

  double get total =>
      (sectionScores.fold<double>(0, (a, s) => a + s.$2) * 10).round() / 10;

  bool get passed {
    final rule = _map(paper['passRule']);
    final minPer = rule['minPerSection'];
    return total >= _n(rule['minTotal']) &&
        (minPer == null || sectionScores.every((s) => s.$2 >= _n(minPer)));
  }

  /// One timer second. Returns true when time ran out and the exam
  /// auto-submitted (website behaviour).
  bool tick() {
    if (submitted) return false;
    if (secondsLeft <= 1) {
      secondsLeft = 0;
      submit();
      return true;
    }
    secondsLeft--;
    return false;
  }

  void submit() => submitted = true;

  /// Finish button: with empty questions the first tap only arms the
  /// confirm (returns false), the second submits. Returns true once
  /// submitted.
  bool finish() {
    if (submitted) return true;
    if (answeredCount < allQuestions.length && !confirmSubmit) {
      confirmSubmit = true;
      return false;
    }
    submit();
    return true;
  }
}

class MockExamScreen extends StatefulWidget {
  const MockExamScreen({
    super.key,
    required this.auth,
    required this.level,
    this.seed = 1,
  });
  final AuthController auth;
  final String level;
  final int seed;
  @override
  State<MockExamScreen> createState() => _State();
}

class _State extends State<MockExamScreen> {
  MockExam? _exam;
  String? _error;
  bool _loading = true;
  int _seed = 1;
  Timer? _timer;
  final _scroll = ScrollController();
  final _sectionKeys = <String, GlobalKey>{};
  final _controllers = <String, TextEditingController>{};
  late final _voice = BackendPipVoice(widget.auth.api);

  String get _lang => widget.auth.lang;

  @override
  void initState() {
    super.initState();
    _seed = widget.seed;
    _load(_seed);
  }

  @override
  void dispose() {
    _timer?.cancel();
    _scroll.dispose();
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  TextEditingController _controller(String id) =>
      _controllers.putIfAbsent(id, TextEditingController.new);

  Future<void> _load(int seed) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      // One paper call, same API as the website; nothing independent
      // to parallelise here.
      final d = await widget.auth.api.get(
        '/api/mock?lang=$_lang&level=${widget.level}&seed=$seed',
      );
      if (!mounted) return;
      final paper = _map(d['paper']);
      for (final c in _controllers.values) {
        c.dispose();
      }
      _controllers.clear();
      _sectionKeys.clear();
      setState(() {
        _seed = seed;
        _exam = paper.isEmpty ? null : MockExam(paper);
        _loading = false;
      });
      _startTimer();
      if (_scroll.hasClients) _scroll.jumpTo(0);
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      final exam = _exam;
      if (!mounted || exam == null || exam.submitted) return;
      final auto = exam.tick();
      setState(() {});
      if (auto && _scroll.hasClients) _scroll.jumpTo(0);
    });
  }

  Future<void> _listen(String text) async {
    try {
      await _voice.speak(text, _lang);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  @override
  Widget build(BuildContext c) {
    return Scaffold(body: SafeArea(child: _body(c)));
  }

  Widget _topBar(BuildContext c, MockExam? exam) => Padding(
    padding: const EdgeInsets.fromLTRB(20, 14, 20, 6),
    child: Column(children: [
      AppTopBar(initial: (widget.auth.user?.name.isNotEmpty ?? false) ? widget.auth.user!.name[0].toUpperCase() : 'G'),
      Row(children: [
        IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => Navigator.of(c).maybePop()),
        const Text('Back', softWrap: false, style: TextStyle(fontWeight: FontWeight.w800)),
        const Spacer(),
        if (exam != null)
          Container(padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
            decoration: BoxDecoration(color: const Color(0xFFFFE4E6), borderRadius: BorderRadius.circular(999)),
            child: Text(
              exam.submitted ? '${fmtMockScore(exam.total)} / 100'
                  : '${fmtMockTime(exam.secondsLeft)} · ${exam.answeredCount}/${exam.allQuestions.length} done',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900,
                  color: !exam.submitted && exam.secondsLeft < 300 ? DeuFraColors.red : DeuFraColors.ink))),
      ]),
    ]),
  );

  Widget _body(BuildContext c) {
    if (_loading) {
      return Column(
        children: [
          _topBar(c, null),
          const Expanded(child: _MockSkeleton()),
        ],
      );
    }
    if (_error != null) {
      return Column(
        children: [
          _topBar(c, null),
          Expanded(
            child: ErrorState(message: _error!, onRetry: () => _load(_seed)),
          ),
        ],
      );
    }
    final exam = _exam;
    if (exam == null || exam.allQuestions.isEmpty) {
      return Column(
        children: [
          _topBar(c, null),
          const Expanded(
            child: EmptyState(
              title: 'No mock paper yet',
              message: 'This level has no paper right now. Try another level.',
            ),
          ),
        ],
      );
    }
    final paper = exam.paper;
    return Column(
      children: [
        _topBar(c, exam),
        // Section navigation: jump chips, same section order as website.
        SizedBox(
          height: 44,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 20),
            children: [
              for (final s in exam.sections)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: MockChip(label: _s(s['title']).split('·').first.trim(), selected: false,
                    onTap: () {
                      final ctx = _sectionKeys[_s(s['id'])]?.currentContext;
                      if (ctx != null) {
                        Scrollable.ensureVisible(
                          ctx,
                          duration: const Duration(milliseconds: 350),
                        );
                      }
                    },
                  ),
                ),
            ],
          ),
        ),
        Expanded(
          child: ListView(
            controller: _scroll,
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
            children: [
              Eyebrow('Mock exam · ${widget.auth.lang == 'fr' ? 'French' : 'German'}', icon: Icons.emoji_events_outlined),
              const SizedBox(height: 7),
              ScreenTitle('${_s(paper['examLabel'])} · Paper ${_n(paper['seed'])}', size: 26),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: DeuFraColors.amberBg,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.info_outline, color: DeuFraColors.amber),
                    const SizedBox(width: 10),
                    Expanded(child: Text(_s(paper['disclaimer']))),
                  ],
                ),
              ),
              if (exam.submitted) ...[
                const SizedBox(height: 16),
                _resultCard(c, exam),
              ],
              for (final section in exam.sections) ...[
                const SizedBox(height: 24),
                Text(
                  key: _sectionKeys.putIfAbsent(
                    _s(section['id']),
                    GlobalKey.new,
                  ),
                  '${_s(section['title'])} · 25 points',
                  style: Theme.of(c).textTheme.titleLarge,
                ),
                if (_s(section['instructions']).isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(
                      _s(section['instructions']),
                      style: const TextStyle(color: DeuFraColors.muted),
                    ),
                  ),
                const SizedBox(height: 12),
                for (final (qi, q) in [
                  for (final raw in _list(section['questions'])) _map(raw),
                ].indexed) ...[
                  _questionCard(c, exam, q, qi),
                  const SizedBox(height: 12),
                ],
              ],
              if (!exam.submitted) _finishCard(c, exam),
            ],
          ),
        ),
      ],
    );
  }

  Widget _resultCard(BuildContext c, MockExam exam) {
    final rule = _map(exam.paper['passRule']);
    final minPer = rule['minPerSection'];
    return Card(
      color: exam.passed ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Text(
              exam.passed ? 'PASS!' : 'Not yet — keep going!',
              style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 6),
            Text(
              'You got ${fmtMockScore(exam.total)} / 100 points. ${_s(rule['text'])}',
              textAlign: TextAlign.center,
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 16),
            for (final (section, score) in exam.sectionScores) ...[
              Row(
                children: [
                  Expanded(
                    child: Text(
                      _s(section['title']),
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                  Text(
                    '${fmtMockScore(score)} / 25'
                    '${minPer == null
                        ? ''
                        : score >= _n(minPer)
                        ? ' ✓'
                        : ' under ${fmtMockScore(_n(minPer))}'}',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              LinearProgressIndicator(
                value: (score / 25).clamp(0, 1).toDouble(),
                minHeight: 8,
                borderRadius: BorderRadius.circular(999),
              ),
              const SizedBox(height: 12),
            ],
            ChunkyButton(
              label: 'New paper',
              icon: Icons.shuffle,
              onPressed: () => _load(_seed + 1),
            ),
            const SizedBox(height: 10),
            TextButton(
              onPressed: () => Navigator.of(c).maybePop(),
              child: const Text('Change level'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _finishCard(BuildContext c, MockExam exam) {
    final empty = exam.allQuestions.length - exam.answeredCount;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Text(
              'Done: ${exam.answeredCount} / ${exam.allQuestions.length} '
              'questions · ${fmtMockTime(exam.secondsLeft)} left',
              style: const TextStyle(
                color: DeuFraColors.muted,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (exam.confirmSubmit && empty > 0) ...[
              const SizedBox(height: 8),
              Text(
                '$empty empty · 0 points each',
                style: const TextStyle(
                  color: DeuFraColors.red,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
            const SizedBox(height: 14),
            ChunkyButton(
              label: exam.confirmSubmit && empty > 0
                  ? 'Yes, finish my mock'
                  : 'Finish my mock',
              onPressed: () {
                final done = exam.finish();
                setState(() {});
                if (done && _scroll.hasClients) _scroll.jumpTo(0);
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _questionCard(BuildContext c, MockExam exam, Json q, int qi) {
    final id = _s(q['id']);
    final score = exam.questionScore(q);
    final points = _n(q['points']);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${qi + 1}. ${_s(q['taskType'])} · ${fmtMockScore(points)} points'
              '${exam.submitted ? ' · you got ${fmtMockScore(score)}' : ''}',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                letterSpacing: .4,
                color: exam.submitted
                    ? (score == points
                          ? DeuFraColors.green
                          : score > 0
                          ? DeuFraColors.amber
                          : DeuFraColors.red)
                    : DeuFraColors.muted,
              ),
            ),
            // Feedback ON TOP of the question in review (website pattern).
            if (exam.submitted) ...[
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: score == points
                      ? const Color(0xFFD1FAE5)
                      : score > 0
                      ? const Color(0xFFFEF3C7)
                      : const Color(0xFFFEE2E2),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (q['kind'] != 'speaking')
                      Text(
                        score == points
                            ? 'Correct!'
                            : 'Right answer: ${_s(q['answer'])}'
                                  '${(exam.answers[id]?.isNotEmpty ?? false) && score != points ? ' · You wrote: “${exam.answers[id]}”' : ''}',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    if (_s(q['audioText']).isNotEmpty)
                      Text('You heard: ${_s(q['audioText'])}'),
                    if (q['kind'] == 'speaking' &&
                        (exam.transcripts[id]?.isNotEmpty ?? false))
                      Text('Your transcript: “${exam.transcripts[id]}”'),
                    if (_s(q['explanation']).isNotEmpty)
                      Text(
                        _s(q['explanation']),
                        style: const TextStyle(color: DeuFraColors.muted),
                      ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 8),
            Text(
              _s(q['prompt']),
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
            ),
            if (_s(q['stimulus']).isNotEmpty) ...[
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: DeuFraColors.surface,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  _s(q['stimulus']),
                  style: const TextStyle(fontSize: 17),
                ),
              ),
            ],
            if (_s(q['audioText']).isNotEmpty) ...[
              const SizedBox(height: 12),
              ChunkyButton(
                label: exam.submitted
                    ? 'Listen again'
                    : 'Listen (again is okay)',
                icon: Icons.play_arrow,
                color: DeuFraColors.blue,
                onPressed: () => _listen(_s(q['audioText'])),
              ),
            ],
            const SizedBox(height: 12),
            if (q['kind'] == 'choice')
              for (final o in [for (final x in _list(q['options'])) _s(x)]) ...[
                _optionButton(exam, q, o),
                const SizedBox(height: 8),
              ],
            if (q['kind'] == 'type')
              TextField(
                controller: _controller(id),
                enabled: !exam.submitted,
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                ),
                decoration: InputDecoration(
                  hintText: _lang == 'de'
                      ? 'Schreib hier deine Antwort…'
                      : 'Écris ta réponse ici…',
                ),
                onChanged: (v) => setState(() => exam.answers[id] = v),
              ),
            if (q['kind'] == 'speaking') _speakingBody(c, exam, q),
          ],
        ),
      ),
    );
  }

  Widget _optionButton(MockExam exam, Json q, String option) {
    final id = _s(q['id']);
    final picked = exam.answers[id] == option;
    final showRight = exam.submitted && option == q['answer'];
    final bg = showRight
        ? const Color(0xFFBBF7D0)
        : picked && exam.submitted
        ? DeuFraColors.red
        : picked
        ? DeuFraColors.red
        : DeuFraColors.surface;
    final fg = picked && !showRight ? Colors.white : null;
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: exam.submitted
            ? null
            : () => setState(() => exam.answers[id] = option),
        child: Container(
          constraints: const BoxConstraints(minHeight: 56),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          alignment: Alignment.centerLeft,
          child: Row(
            children: [
              Expanded(
                child: Text(
                  option,
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    color: fg,
                  ),
                ),
              ),
              if (showRight) const Icon(Icons.check, color: DeuFraColors.green),
              if (picked && exam.submitted && !showRight)
                const Icon(Icons.close, color: Colors.white),
            ],
          ),
        ),
      ),
    );
  }

  Widget _speakingBody(BuildContext c, MockExam exam, Json q) {
    final id = _s(q['id']);
    final checklist = [for (final x in _list(q['checklist'])) _s(x)];
    final checks = exam.checks.putIfAbsent(
      id,
      () => List<bool>.filled(checklist.length, false),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Speaking · 30–60 seconds'
          '${_s(q['targetWord']).isNotEmpty ? ' · Use the word “${_s(q['targetWord'])}”.' : ''}',
          style: const TextStyle(
            color: DeuFraColors.muted,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 8),
        for (final (i, item) in checklist.indexed)
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            title: Text(
              item,
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            value: i < checks.length && checks[i],
            onChanged: exam.submitted
                ? null
                : (v) => setState(() {
                    while (checks.length <= i) {
                      checks.add(false);
                    }
                    checks[i] = v ?? false;
                  }),
          ),
        TextField(
          controller: _controller('transcript-$id'),
          enabled: !exam.submitted,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: 'Optional: type what you said here (your transcript)…',
          ),
          onChanged: (v) => exam.transcripts[id] = v,
        ),
        if (_s(q['model']).isNotEmpty) ...[
          TextButton(
            onPressed: () => setState(
              () => exam.showModel[id] = !(exam.showModel[id] ?? false),
            ),
            child: Text(
              (exam.showModel[id] ?? false)
                  ? 'Hide model sentence'
                  : 'Peek at a model sentence',
            ),
          ),
          if (exam.showModel[id] ?? false)
            Row(
              children: [
                Expanded(
                  child: Text(
                    _s(q['model']),
                    style: const TextStyle(fontSize: 17),
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.volume_up),
                  onPressed: () => _listen(_s(q['model'])),
                ),
              ],
            ),
        ],
      ],
    );
  }
}

/// Page-specific skeleton matching the exam layout (header, disclaimer,
/// section title, question cards with options) so loading causes no
/// sudden UI shift.
class _MockSkeleton extends StatelessWidget {
  const _MockSkeleton();
  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
      children: const [
        SkeletonBox(height: 34, width: 260),
        SizedBox(height: 12),
        SkeletonBox(height: 52, radius: 16),
        SizedBox(height: 24),
        SkeletonBox(height: 28, width: 200),
        SizedBox(height: 12),
        SkeletonBox(height: 220, radius: 20),
        SizedBox(height: 12),
        SkeletonBox(height: 220, radius: 20),
        SizedBox(height: 12),
        SkeletonBox(height: 220, radius: 20),
      ],
    );
  }
}
