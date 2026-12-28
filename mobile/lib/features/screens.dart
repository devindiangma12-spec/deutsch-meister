import 'package:flutter/material.dart';
import '../core/auth.dart';
import '../core/theme.dart';
import '../widgets/widgets.dart';
import 'speaking/voice.dart';
import 'lessons/lesson_player.dart';
import 'mock/mock_exam.dart';

typedef Json = Map<String, dynamic>;
List<dynamic> _list(dynamic v) => v is List ? v : const [];
Json _map(dynamic v) => v is Map<String, dynamic> ? v : const {};
String _s(dynamic v, [String fallback = '']) => v?.toString() ?? fallback;
num _n(dynamic v) => v is num ? v : num.tryParse('$v') ?? 0;

abstract class _FetchScreen extends StatefulWidget {
  const _FetchScreen({super.key, required this.auth});
  final AuthController auth;
}

abstract class _FetchState<T extends _FetchScreen> extends State<T> {
  Json? data;
  String? error;
  bool loading = true;
  Future<Json> fetch();
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final d = await fetch();
      if (mounted)
        setState(() {
          data = d;
          error = null;
          loading = false;
        });
    } catch (e) {
      if (mounted)
        setState(() {
          error = e.toString();
          loading = false;
        });
    }
  }

  Widget body(BuildContext context, Json data);
  @override
  Widget build(BuildContext context) {
    if (loading && data == null) return const PageSkeleton();
    if (error != null && data == null)
      return ErrorState(message: error!, onRetry: load);
    return PipRefresh(onRefresh: load, child: body(context, data ?? const {}));
  }
}

Widget _header(BuildContext c, String title, [String? sub, String? eyebrow, IconData? eyebrowIcon, String initial = 'G']) => Padding(
  padding: const EdgeInsets.fromLTRB(20, 14, 20, 8),
  child: Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      AppTopBar(initial: initial),
      const SizedBox(height: 20),
      if (eyebrow != null) ...[Eyebrow(eyebrow, icon: eyebrowIcon), const SizedBox(height: 7)],
      ScreenTitle(title),
      if (sub != null) ...[
        const SizedBox(height: 6),
        Text(sub, style: const TextStyle(color: Color(0xFF52525B), fontSize: 15)),
      ],
    ],
  ),
);

class HomeScreen extends _FetchScreen {
  const HomeScreen({super.key, required super.auth, required this.go});
  final ValueChanged<int> go;
  @override
  State<HomeScreen> createState() => _HomeState();
}

class _HomeState extends _FetchState<HomeScreen> {
  @override
  Future<Json> fetch() => widget.auth.api.get('/api/dashboard');
  @override
  Widget body(BuildContext c, Json d) {
    final user = _map(d['user']);
    final goal = _map(d['dailyGoal']);
    final lang = widget.auth.lang;
    final name = _s(user['name'], widget.auth.user?.name ?? '');
    final pct = (_n(goal['pct']) / 100).clamp(0, 1).toDouble();
    return ListView(
      children: [
        Padding(padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
          child: Row(children: [
            const DeuFraLogo(fontSize: 25), const Spacer(),
            _pill(Icons.local_fire_department, '${_n(user['streak'])}', const Color(0xFFFFF1F2), DeuFraColors.red),
            const SizedBox(width: 8),
            _pill(Icons.bolt, '${_n(user['xp'])}', const Color(0xFFFFFBEB), DeuFraColors.amber),
          ])),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SoftCard(color: const Color(0xFFF2F8FE), padding: const EdgeInsets.all(18),
              child: Column(children: [
                Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Pip(size: 104),
                  const SizedBox(width: 14),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const ScreenTitle('Pip, your\nlearning buddy', size: 24),
                    const SizedBox(height: 8),
                    Text(lang == 'fr' ? 'Bonjour $name! Ready to learn French today?' : 'Hallo $name! Ready to learn German today?',
                        style: const TextStyle(color: Color(0xFF52525B), fontSize: 14.5, height: 1.35)),
                  ])),
                ]),
                const SizedBox(height: 16),
                ChunkyButton(label: lang == 'fr' ? 'Continue French' : 'Continue German',
                    icon: Icons.arrow_forward, onPressed: () => widget.go(1)),
              ])),
            const SizedBox(height: 16),
            Row(children: [
              Expanded(child: SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const CircleAvatar(radius: 19, backgroundColor: Color(0xFFFFE4E6),
                    child: Icon(Icons.track_changes_outlined, color: DeuFraColors.red, size: 20)),
                const SizedBox(height: 12),
                const Text('Daily goal', style: TextStyle(color: Color(0xFF52525B), fontSize: 13.5)),
                Text('${_n(goal['todayXp'])} / ${_n(goal['goalXp'])} XP',
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                const SizedBox(height: 10),
                MockProgress(value: pct, height: 7),
              ]))),
              const SizedBox(width: 14),
              Expanded(child: SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Icon(Icons.local_fire_department, color: Color(0xFFF97316), size: 34),
                const SizedBox(height: 8),
                const Text('Streak', style: TextStyle(color: Color(0xFF52525B), fontSize: 13.5)),
                Text('${_n(user['streak'])} days', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                Text(_n(user['streak']) == 0 ? 'Start today!' : 'Keep it going!',
                    style: const TextStyle(color: Color(0xFF52525B), fontSize: 13.5)),
              ]))),
            ]),
            const SizedBox(height: 16),
            SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Row(children: [
                Text('Your week', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
                Spacer(),
                Text('Last 7 days', style: TextStyle(color: DeuFraColors.muted, fontSize: 13)),
              ]),
              const SizedBox(height: 16),
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                for (var i = 0; i < 7; i++)
                  Column(children: [
                    Text('MTWTFSS'[i], style: const TextStyle(color: DeuFraColors.muted, fontSize: 12.5, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 8),
                    Container(width: 36, height: 36, alignment: Alignment.center,
                      decoration: BoxDecoration(shape: BoxShape.circle,
                        border: Border.all(color: i == DateTime.now().weekday - 1 ? DeuFraColors.red : const Color(0xFFE7E7EC), width: 1.6)),
                      child: i == DateTime.now().weekday - 1
                          ? Text('MTWTFSS'[i], style: const TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w900))
                          : null),
                  ]),
              ]),
            ])),
            const SizedBox(height: 16),
            SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Choose your language', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
              const SizedBox(height: 14),
              Row(children: [
                _langChoice(c, 'de', 'German', lang),
                const SizedBox(width: 12),
                _langChoice(c, 'fr', 'French', lang),
              ]),
            ])),
            const SizedBox(height: 20),
            const Text('Practice', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: _quick(c, Icons.style_outlined, 'Flashcards', () => _push(c, FlashcardsScreen(auth: widget.auth)))),
              const SizedBox(width: 12),
              Expanded(child: _quick(c, Icons.quiz_outlined, 'Quiz', () => _push(c, QuizScreen(auth: widget.auth)))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: _quick(c, Icons.menu_book_outlined, 'Reading', () => _push(c, ReadingScreen(auth: widget.auth)))),
              const SizedBox(width: 12),
              Expanded(child: _quick(c, Icons.translate_outlined, 'Translator', () => _push(c, TranslatorScreen(auth: widget.auth)))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: _quick(c, Icons.fact_check_outlined, 'Mock exam', () => _push(c, MockScreen(auth: widget.auth)))),
              const SizedBox(width: 12),
              Expanded(child: _quick(c, Icons.replay_outlined, 'Review', () => _push(c, ReviewScreen(auth: widget.auth)))),
            ]),
            const SizedBox(height: 110),
          ]),
        ),
      ],
    );
  }

  Widget _pill(IconData icon, String text, Color bg, Color fg) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999),
            border: Border.all(color: const Color(0xFFE7E7EC))),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 17, color: fg), const SizedBox(width: 5),
          Text(text, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
        ]),
      );

  Widget _langChoice(BuildContext c, String code, String name, String lang) {
    final selected = lang == code;
    return Expanded(child: Material(
      color: selected ? const Color(0xFFFFF1F2) : Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: selected ? DeuFraColors.red : const Color(0xFFE7E7EC), width: selected ? 1.6 : 1)),
      child: InkWell(borderRadius: BorderRadius.circular(14),
        onTap: () => widget.auth.chooseLanguage(code),
        child: Stack(children: [
          Padding(padding: const EdgeInsets.all(14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            FlagBadge(lang: code, width: 46, height: 32),
            const SizedBox(height: 10),
            Text(name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15.5)),
            const Text('A1 · 637 circles', style: TextStyle(color: DeuFraColors.muted, fontSize: 12.5)),
          ])),
          if (selected) const Positioned(top: 8, right: 8, child: CircleAvatar(radius: 10,
              backgroundColor: DeuFraColors.red, child: Icon(Icons.check, size: 13, color: Colors.white))),
        ])),
    ));
  }

  Widget _quick(BuildContext c, IconData icon, String label, VoidCallback tap) => SoftCard(
        onTap: tap,
        child: Column(children: [
          CircleAvatar(radius: 24, backgroundColor: const Color(0xFFEAF4FD),
              child: Icon(icon, size: 24, color: const Color(0xFF0284C7))),
          const SizedBox(height: 10),
          Text(label, style: const TextStyle(fontWeight: FontWeight.w800)),
        ]),
      );
}

void _push(BuildContext c, Widget page) => Navigator.of(c).push(
  MaterialPageRoute(
    builder: (_) => Scaffold(
      appBar: AppBar(title: const DeuFraLogo(fontSize: 22)),
      body: page,
    ),
  ),
);

class LessonsScreen extends _FetchScreen {
  const LessonsScreen({super.key, required super.auth});
  @override
  State<LessonsScreen> createState() => _LessonsState();
}

class _LessonsState extends _FetchState<LessonsScreen> {
  String? level;
  @override
  Future<Json> fetch() => widget.auth.api.get('/api/lessons?lang=${widget.auth.lang}');
  @override
  Widget body(BuildContext c, Json d) {
    final all = _list(d['lessons']);
    final doneAll = all.where((l) => _map(l)['completed'] == true).length;
    final levels = <String>{for (final l in all) _s(_map(l)['level'], 'Pre-A1')}.toList();
    var lessons = level == null ? all : all.where((l) => _s(_map(l)['level'], 'Pre-A1') == level).toList();
    final done = lessons.where((l) => _map(l)['completed'] == true).length;
    final next = _s(d['nextLesson']);
    final shownLevel = level ?? (lessons.isNotEmpty ? _s(_map(lessons.first)['level'], 'Pre-A1') : 'Pre-A1');
    return ListView(children: [
      _header(c, 'Your path, unit by unit', null, 'Lessons · Unit by unit', Icons.menu_book_outlined,
          (widget.auth.user?.name.isNotEmpty ?? false) ? widget.auth.user!.name[0].toUpperCase() : 'G'),
      Padding(padding: const EdgeInsets.fromLTRB(20, 6, 20, 0), child: Column(children: [
        Row(children: [
          Column(children: [const SpeechBubble('Hi!'), const Pip(size: 92)]),
          const SizedBox(width: 16),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('$doneAll of ${all.length} circles done · ${levels.length} units',
                style: const TextStyle(fontSize: 14.5, color: Color(0xFF3F3F46))),
            const SizedBox(height: 10),
            MockProgress(value: all.isEmpty ? 0 : doneAll / all.length, height: 9, color: const Color(0xFFD4D4D8)),
          ])),
        ]),
        const SizedBox(height: 16),
        SoftCard(onTap: () => _push(c, MockScreen(auth: widget.auth)),
          child: Row(children: [
            const Icon(Icons.emoji_events_outlined, size: 28),
            const SizedBox(width: 14),
            const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Mock exam — A1 to C2', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w900)),
              SizedBox(height: 3),
              Text('Goethe-style · pass 60/100 · Practice only, not official',
                  style: TextStyle(color: Color(0xFF52525B), fontSize: 13.5, height: 1.35)),
            ])),
            const Icon(Icons.arrow_forward, color: DeuFraColors.red),
          ])),
      ])),
      SingleChildScrollView(scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(20, 18, 20, 6),
        child: Row(children: [
          MockChip(label: 'My unit', icon: Icons.play_arrow, selected: level == null,
              onTap: () => setState(() => level = null)),
          for (final lv in levels) ...[
            const SizedBox(width: 9),
            MockChip(label: '$lv  ${all.where((l) => _s(_map(l)['level'], 'Pre-A1') == lv && _map(l)['completed'] == true).length}/${all.where((l) => _s(_map(l)['level'], 'Pre-A1') == lv).length}',
                icon: Icons.play_arrow, selected: level == lv,
                onTap: () => setState(() => level = lv)),
          ],
        ])),
      Padding(padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
        child: Container(
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 8),
          decoration: BoxDecoration(color: const Color(0xFFFFF5F6), borderRadius: BorderRadius.circular(22),
              border: Border.all(color: const Color(0xFFFECDD3))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const Icon(Icons.eco_outlined, size: 21),
              const SizedBox(width: 8),
              Text(shownLevel, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
              const SizedBox(width: 10),
              const Text('Start here', style: TextStyle(color: Color(0xFF52525B))),
              const Spacer(),
              Container(padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 6),
                decoration: BoxDecoration(color: DeuFraColors.red, borderRadius: BorderRadius.circular(999)),
                child: const Text('You are here', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12.5))),
            ]),
            const SizedBox(height: 10),
            Text('$done/${lessons.length} lessons done',
                style: const TextStyle(color: Color(0xFF52525B), fontSize: 14)),
            const SizedBox(height: 10),
            MockProgress(value: lessons.isEmpty ? 0 : done / lessons.length, height: 8, color: const Color(0xFFFDA4AF)),
            const SizedBox(height: 8),
            if (lessons.isEmpty)
              const EmptyState(title: 'No lessons here yet', message: 'Try another level.'),
            for (var i = 0; i < lessons.length && i < 60; i++)
              _lessonTile(c, _map(lessons[i]), i, next),
            const SizedBox(height: 14),
          ]),
        )),
      const SizedBox(height: 110),
    ]);
  }

  Widget _lessonTile(BuildContext c, Json l, int i, String next) {
    final completed = l['completed'] == true;
    final isNext = _s(l['slug']) == next;
    final offset = [0.0, 54.0, 86.0, 54.0][i % 4];
    final size = isNext ? 76.0 : 52.0;
    return Padding(
      padding: EdgeInsets.only(left: offset, top: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () => Navigator.of(c).push(MaterialPageRoute(
            builder: (_) => LessonPlayerScreen(auth: widget.auth, slug: _s(l['slug'])))),
        child: Row(children: [
          Container(
            width: size, height: size, alignment: Alignment.center,
            decoration: BoxDecoration(shape: BoxShape.circle,
              color: completed ? DeuFraColors.red : isNext ? DeuFraColors.red : Colors.white,
              border: Border.all(color: completed || isNext ? Colors.white : const Color(0xFFBAE6FD), width: 2.5),
              boxShadow: [BoxShadow(color: (isNext ? DeuFraColors.red : Colors.black).withValues(alpha: .22),
                  blurRadius: 14, offset: const Offset(0, 5))]),
            child: isNext
                ? const Column(mainAxisSize: MainAxisSize.min, children: [
                    Text('START', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 12)),
                    Icon(Icons.play_arrow, color: Colors.white, size: 24),
                  ])
                : Icon(completed ? Icons.check : Icons.menu_book_outlined,
                    color: completed ? Colors.white : const Color(0xFF0284C7), size: 23),
          ),
          const SizedBox(width: 16),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${i + 1}', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
            Text(_s(l['title'], 'Lesson'),
                style: const TextStyle(color: Color(0xFF3F3F46), fontSize: 14.5)),
            if (_s(l['canDo']).isNotEmpty)
              Text(_s(l['canDo']), style: const TextStyle(color: DeuFraColors.muted, fontSize: 12.5)),
          ])),
        ]),
      ),
    );
  }
}

class SpeakingScreen extends StatefulWidget {
  const SpeakingScreen({super.key, required this.auth});
  final AuthController auth;
  @override
  State<SpeakingScreen> createState() => _SpeakingState();
}

class _SpeakingState extends State<SpeakingScreen> {
  final _input = TextEditingController();
  final _messages = <(bool, String)>[];
  String _focus = 'fluency';
  String _topic = 'Free talk';
  bool _slow = true;
  late final BackendPipVoice _pipVoice;
  bool _busy = false;
  late final VoiceController _voice;

  @override
  void initState() {
    super.initState();
    _voice = VoiceController(
      recognizer: PluginSpeechRecognizer(),
      pipVoice: _pipVoice = BackendPipVoice(widget.auth.api),
      onTranscript: (t) => _sendText(t, voice: true),
    )..addListener(() { if (mounted) setState(() {}); });
  }

  @override
  void dispose() {
    _voice.dispose();
    _input.dispose();
    super.dispose();
  }

  /// Sends to /api/speaking/chat, returns Pip reply for TTS.
  Future<String?> _sendText(String text, {bool voice = false}) async {
    if (text.isEmpty) return null;
    setState(() {
      _messages.add((true, text));
      _busy = true;
    });
    try {
      final d = await widget.auth.api.post('/api/speaking/chat', {
        'lang': widget.auth.lang,
        'mode': _topic,
        'focus': _focus,
        'inputSource': voice ? 'voice' : 'text',
        'message': text,
        'history': [
          for (final m in _messages)
            {'role': m.$1 ? 'you' : 'pip', 'text': m.$2},
        ],
      });
      final reply = _s(d['reply'], 'Pip is listening. Try again.');
      if (mounted) setState(() => _messages.add((false, reply)));
      return reply;
    } catch (e) {
      if (mounted) setState(() => _messages.add((false, e.toString())));
      return null;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _send() async {
    final text = _input.text.trim();
    if (text.isEmpty || _busy) return;
    _input.clear();
    final reply = await _sendText(text);
    if (reply != null) await _voice.speakReply(reply, widget.auth.lang);
  }

  String get _status => switch (_voice.phase) {
        VoicePhase.listening => 'Listening... tap mic to stop',
        VoicePhase.thinking => 'Pip is thinking...',
        VoicePhase.speaking => 'Pip is speaking... tap mic to stop',
        VoicePhase.error => _voice.error ?? 'Voice error. Try again.',
        VoicePhase.idle => 'Tap the mic or type to talk with Pip',
      };

  @override
  Widget build(BuildContext c) {
    final active = _voice.phase == VoicePhase.listening || _voice.phase == VoicePhase.speaking;
    final langName = widget.auth.lang == 'fr' ? 'French' : 'German';
    return Column(children: [
      Padding(padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          AppTopBar(initial: (widget.auth.user?.name.isNotEmpty ?? false) ? widget.auth.user!.name[0].toUpperCase() : 'G'),
          const SizedBox(height: 18),
          Eyebrow('Voice call · $langName'),
          const SizedBox(height: 7),
          Row(children: [
            const ScreenTitle('Speaking with Pip'),
            const SizedBox(width: 10),
            FlagBadge(lang: widget.auth.lang, width: 38, height: 27),
          ]),
          const SizedBox(height: 14),
          Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            decoration: BoxDecoration(color: const Color(0xFFFFE4E6), borderRadius: BorderRadius.circular(999)),
            child: const Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(Icons.track_changes_outlined, size: 16, color: DeuFraColors.red),
              SizedBox(width: 7),
              Text('Your level: Pre-A1 · speaking A1 · auto',
                  style: TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w800, fontSize: 13)),
            ])),
          const SizedBox(height: 14),
          Wrap(spacing: 9, runSpacing: 9, children: [
            for (final f in ['fluency', 'accuracy', 'shadowing'])
              MockChip(label: f[0].toUpperCase() + f.substring(1), blue: true,
                  selected: _focus == f, onTap: () => setState(() => _focus = f)),
          ]),
          const SizedBox(height: 12),
          Row(children: [
            const SizedBox(width: 58),
            const Text('Voice speed:', style: TextStyle(color: Color(0xFF3F3F46), fontSize: 14)),
            const SizedBox(width: 10),
            MockChip(label: 'Slow', blue: true, selected: _slow,
                onTap: () => setState(() { _slow = true; _pipVoice.rate = 0.75; })),
            const SizedBox(width: 9),
            MockChip(label: 'Normal', blue: true, selected: !_slow,
                onTap: () => setState(() { _slow = false; _pipVoice.rate = 1.0; })),
          ]),
          const SizedBox(height: 14),
          Wrap(spacing: 9, runSpacing: 9, children: [
            for (final t in ['Free talk', 'Introduce yourself', 'At the café', 'Shopping', 'Asking directions', 'At the doctor', 'Course tutor'])
              MockChip(label: t, selected: _topic == t, onTap: () => setState(() => _topic = t)),
          ]),
        ])),
      const SizedBox(height: 16),
      Expanded(child: ListView(padding: const EdgeInsets.fromLTRB(20, 0, 20, 0), children: [
        SoftCard(padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 16),
          child: Column(children: [
            const Pip(size: 158),
            const SizedBox(height: 10),
            _Waveform(active: active),
            const SizedBox(height: 8),
            Text(_status, textAlign: TextAlign.center,
                style: TextStyle(color: _voice.phase == VoicePhase.error ? DeuFraColors.red : const Color(0xFF3F3F46),
                    fontWeight: FontWeight.w600)),
            const SizedBox(height: 10),
            const MockProgress(value: .35, color: Color(0xFF0284C7), height: 5),
            if (_voice.partial.isNotEmpty && _voice.phase == VoicePhase.listening)
              Padding(padding: const EdgeInsets.only(top: 10),
                  child: Text('"${_voice.partial}"', textAlign: TextAlign.center,
                      style: const TextStyle(fontStyle: FontStyle.italic))),
          ])),
        const SizedBox(height: 14),
        if (_messages.isEmpty)
          const Center(child: Padding(padding: EdgeInsets.symmetric(vertical: 8),
              child: Text('Your conversation with Pip appears here.',
                  style: TextStyle(color: DeuFraColors.muted))))
        else
          for (final m in _messages)
            Align(alignment: m.$1 ? Alignment.centerRight : Alignment.centerLeft,
              child: Container(margin: const EdgeInsets.only(bottom: 10), padding: const EdgeInsets.all(14),
                constraints: const BoxConstraints(maxWidth: 300),
                decoration: BoxDecoration(color: m.$1 ? DeuFraColors.red : const Color(0xFFF4F4F5),
                    borderRadius: BorderRadius.circular(18)),
                child: Text(m.$2, style: TextStyle(color: m.$1 ? Colors.white : DeuFraColors.ink)))),
        if (_busy && _voice.phase == VoicePhase.idle)
          const Text('Pip is speaking...', style: TextStyle(color: DeuFraColors.muted)),
      ])),
      Padding(padding: const EdgeInsets.fromLTRB(20, 8, 20, 104),
        child: Row(children: [
          Material(color: active ? DeuFraColors.ink : DeuFraColors.red, shape: const CircleBorder(),
            elevation: 6, shadowColor: DeuFraColors.red.withValues(alpha: .45),
            child: InkWell(customBorder: const CircleBorder(), key: const Key('speaking-mic'),
              onTap: () => _voice.toggleMic(widget.auth.lang),
              child: SizedBox(width: 62, height: 62,
                  child: Icon(active ? Icons.stop : Icons.mic, color: Colors.white, size: 29)))),
          const SizedBox(width: 12),
          Expanded(child: TextField(controller: _input,
              decoration: const InputDecoration(hintText: 'Type in German or French...'),
              onSubmitted: (_) => _send())),
          const SizedBox(width: 10),
          IconButton.filled(onPressed: _send, icon: const Icon(Icons.send),
              style: IconButton.styleFrom(backgroundColor: DeuFraColors.red)),
        ])),
    ]);
  }
}

/// Animated bars while listening/speaking, still otherwise.
class _Waveform extends StatefulWidget {
  const _Waveform({required this.active});
  final bool active;
  @override
  State<_Waveform> createState() => _WaveformState();
}

class _WaveformState extends State<_Waveform>
    with SingleTickerProviderStateMixin {
  late final _c = AnimationController(
      vsync: this, duration: const Duration(milliseconds: 700))
    ..repeat(reverse: true);

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (context, child) => Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < 9; i++)
            Container(
              width: 4,
              height: widget.active
                  ? 8 + 18 * (0.5 + 0.5 * ((_c.value + i / 9) % 1 - 0.5).abs() * 2)
                  : 8,
              margin: const EdgeInsets.symmetric(horizontal: 2),
              decoration: BoxDecoration(
                color: widget.active
                    ? const Color(0xFF0284C7)
                    : DeuFraColors.muted,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
        ],
      ),
    );
  }
}

class ProgressScreen extends _FetchScreen {
  const ProgressScreen({super.key, required super.auth});
  @override
  State<ProgressScreen> createState() => _ProgressState();
}

class _ProgressState extends _FetchState<ProgressScreen> {
  @override
  Future<Json> fetch() => widget.auth.api.get('/api/dashboard');
  @override
  Widget body(BuildContext c, Json d) {
    final user = _map(d['user']);
    final per = _map(d[widget.auth.lang]);
    final canDos = _list(per['canDos'] ?? d['canDos']);
    final mastered = canDos.where((i) => _map(i)['achieved'] == true).length;
    const icons = [Icons.chat_bubble_outline, Icons.chat_bubble_outline, Icons.verified_user_outlined, Icons.star_outline, Icons.track_changes_outlined];
    const bgs = [Color(0xFFFFE4E6), Color(0xFFE0F2FE), Color(0xFFDCFCE7), Color(0xFFF3E8FF), Color(0xFFE0F2FE)];
    const fgs = [DeuFraColors.red, Color(0xFF0284C7), DeuFraColors.green, Color(0xFF9333EA), Color(0xFF0284C7)];
    return ListView(children: [
      _header(c, 'Things you can do now', 'Small steps, real progress.', 'Progress', Icons.bar_chart,
          (widget.auth.user?.name.isNotEmpty ?? false) ? widget.auth.user!.name[0].toUpperCase() : 'G'),
      Padding(padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
        child: Column(children: [
          SoftCard(color: const Color(0xFFEAF4FD), child: Row(children: [
            Column(children: [const SpeechBubble('Keep going!'), const Pip(size: 92)]),
            const SizedBox(width: 16),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Your summary', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w900)),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('$mastered', style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900)),
                  const Text('Mastered', style: TextStyle(color: Color(0xFF52525B), fontSize: 13)),
                ])),
                Container(width: 1, height: 52, color: const Color(0xFFBAE6FD)),
                const SizedBox(width: 16),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${canDos.length - mastered}', style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900)),
                  const Text('Due today', style: TextStyle(color: Color(0xFF52525B), fontSize: 13)),
                ])),
              ]),
              const SizedBox(height: 8),
              Text('${_n(user['xp'])} XP · ${_n(per['lessonsDone'])} lessons done',
                  style: const TextStyle(color: Color(0xFF52525B), fontSize: 13, fontWeight: FontWeight.w700)),
            ])),
          ])),
          const SizedBox(height: 16),
          if (canDos.isEmpty)
            const EmptyState(title: 'Nothing mastered yet',
                message: 'Finish your first lesson and it will show up here.'),
          for (var i = 0; i < canDos.length; i++) ...[
            SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                CircleAvatar(radius: 22, backgroundColor: bgs[i % bgs.length],
                    child: Icon(icons[i % icons.length], color: fgs[i % fgs.length], size: 21)),
                const SizedBox(width: 14),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_s(_map(canDos[i])['canDo'] ?? _map(canDos[i])['title'], 'Can-do'),
                      style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w900)),
                  Text('${widget.auth.lang == 'fr' ? 'French' : 'German'} · ${_s(_map(canDos[i])['level'], 'A1')}',
                      style: const TextStyle(color: DeuFraColors.muted, fontSize: 13)),
                ])),
                Icon(_map(canDos[i])['achieved'] == true ? Icons.check_circle : Icons.chevron_right,
                    color: _map(canDos[i])['achieved'] == true ? DeuFraColors.green : DeuFraColors.red),
              ]),
              const SizedBox(height: 14),
              Row(children: [
                Text(_map(canDos[i])['achieved'] == true ? 'Done' : 'In progress',
                    style: const TextStyle(color: Color(0xFF52525B), fontSize: 12.5)),
                const SizedBox(width: 12),
                Expanded(child: MockProgress(
                    value: _map(canDos[i])['achieved'] == true ? 1 : .45,
                    color: fgs[i % fgs.length], height: 7)),
              ]),
            ])),
            const SizedBox(height: 12),
          ],
          SoftCard(color: const Color(0xFFFFF7ED), child: Row(children: [
            const CircleAvatar(radius: 22, backgroundColor: Color(0xFFFFEDD5),
                child: Icon(Icons.local_fire_department, color: Color(0xFFF97316), size: 22)),
            const SizedBox(width: 14),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${_n(user['streak'])}-day streak', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
              const Text('Practice a little every day!', style: TextStyle(color: Color(0xFF52525B), fontSize: 13.5)),
            ])),
            for (var i = 0; i < 5; i++)
              Icon(Icons.local_fire_department, size: 19,
                  color: i < _n(user['streak']) ? const Color(0xFFF97316) : const Color(0xFFD4D4D8)),
          ])),
          const SizedBox(height: 110),
        ])),
    ]);
  }
}

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key, required this.auth, required this.themeMode, required this.onTheme});
  final AuthController auth;
  final ThemeMode themeMode;
  final ValueChanged<ThemeMode> onTheme;
  @override
  Widget build(BuildContext c) {
    final user = auth.user;
    return ListView(children: [
      Padding(padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const DeuFraLogo(fontSize: 25), const Spacer(),
            Container(width: 42, height: 42, alignment: Alignment.center,
              decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white,
                  border: Border.all(color: DeuFraColors.border)),
              child: const Icon(Icons.settings_outlined, size: 21)),
          ]),
          const SizedBox(height: 20),
          const ScreenTitle('Profile'),
          const SizedBox(height: 6),
          const Text('Manage your account and learning.',
              style: TextStyle(color: Color(0xFF52525B), fontSize: 15)),
        ])),
      Padding(padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SoftCard(child: Row(children: [
            Container(width: 58, height: 58, alignment: Alignment.center,
              decoration: const BoxDecoration(color: Color(0xFFE3F0FB), shape: BoxShape.circle),
              child: const Pip(size: 50, bounce: false)),
            const SizedBox(width: 14),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(user?.name ?? '', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
              Text(user?.email ?? '', style: const TextStyle(color: Color(0xFF52525B), fontSize: 13.5)),
              const SizedBox(height: 7),
              Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: const Color(0xFFFFE4E6), borderRadius: BorderRadius.circular(999)),
                child: const Text('◎ Pre-A1 · Speaking A1',
                    style: TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w800, fontSize: 12))),
            ])),
            const Icon(Icons.chevron_right),
          ])),
          const SizedBox(height: 24),
          const Text('Appearance', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w900)),
          const SizedBox(height: 12),
          Row(children: [
            _themeTile(ThemeMode.light, Icons.light_mode_outlined, 'Light'),
            const SizedBox(width: 12),
            _themeTile(ThemeMode.dark, Icons.dark_mode_outlined, 'Dark'),
            const SizedBox(width: 12),
            _themeTile(ThemeMode.system, Icons.laptop_outlined, 'System'),
          ]),
          const SizedBox(height: 24),
          const Text('Learning language', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w900)),
          const SizedBox(height: 12),
          _langRow('de', 'German', 'Current language · Deutsch'),
          const SizedBox(height: 12),
          _langRow('fr', 'French', 'Français'),
          const SizedBox(height: 26),
          Material(color: const Color(0xFFFFF1F2),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: Color(0xFFFECDD3))),
            child: InkWell(borderRadius: BorderRadius.circular(14), onTap: auth.logout,
              child: const Padding(padding: EdgeInsets.symmetric(horizontal: 18, vertical: 16),
                child: Row(children: [
                  Icon(Icons.logout, color: DeuFraColors.red),
                  Expanded(child: Center(child: Text('Log out',
                      style: TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w900, fontSize: 16)))),
                  SizedBox(width: 24),
                ])))),
          const SizedBox(height: 110),
        ])),
    ]);
  }

  Widget _themeTile(ThemeMode mode, IconData icon, String label) {
    final selected = themeMode == mode;
    return Expanded(child: Material(
      color: selected ? const Color(0xFFEAF4FD) : Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: selected ? const Color(0xFF0284C7) : const Color(0xFFE7E7EC),
              width: selected ? 1.8 : 1)),
      child: InkWell(borderRadius: BorderRadius.circular(16), onTap: () => onTheme(mode),
        child: Padding(padding: const EdgeInsets.symmetric(vertical: 18),
          child: Column(children: [
            Icon(icon, size: 30),
            const SizedBox(height: 9),
            Text(label, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
            const SizedBox(height: 8),
            Container(width: 9, height: 9, decoration: BoxDecoration(shape: BoxShape.circle,
                color: selected ? const Color(0xFF0284C7) : Colors.transparent)),
          ]))),
    ));
  }

  Widget _langRow(String code, String name, String sub) {
    final selected = auth.lang == code;
    return Material(
      color: selected ? const Color(0xFFEAF4FD) : Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: selected ? const Color(0xFF0284C7) : const Color(0xFFE7E7EC),
              width: selected ? 1.8 : 1)),
      child: InkWell(borderRadius: BorderRadius.circular(16), onTap: () => auth.chooseLanguage(code),
        child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
          child: Row(children: [
            FlagBadge(lang: code, width: 48, height: 34),
            const SizedBox(width: 14),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
              Text(selected ? sub : (code == 'de' ? 'Deutsch' : 'Français'),
                  style: const TextStyle(color: Color(0xFF52525B), fontSize: 13)),
            ])),
            Switch(value: selected, activeThumbColor: Colors.white,
                activeTrackColor: const Color(0xFF0284C7),
                onChanged: (_) => auth.chooseLanguage(code)),
          ]))),
    );
  }
}

class FlashcardsScreen extends _FetchScreen {
  const FlashcardsScreen({super.key, required super.auth});
  @override
  State<FlashcardsScreen> createState() => _FlashState();
}

class _FlashState extends _FetchState<FlashcardsScreen> {
  int i = 0;
  bool flipped = false;
  @override
  Future<Json> fetch() => widget.auth.api.get(
    '/api/flashcards/due?lang=${widget.auth.lang}&limit=20',
  );
  @override
  Widget body(BuildContext c, Json d) {
    final cards = _list(d['cards'] ?? d['items'] ?? d['due']);
    if (cards.isEmpty)
      return const EmptyState(
        title: 'No cards due',
        message: 'Great job. Come back later for review.',
      );
    final card = _map(cards[i % cards.length]);
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('Flashcards', style: Theme.of(c).textTheme.headlineMedium),
        Text(
          'Card ${i % cards.length + 1} of ${cards.length}',
          style: const TextStyle(color: DeuFraColors.muted),
        ),
        const SizedBox(height: 20),
        GestureDetector(
          onTap: () => setState(() => flipped = !flipped),
          child: Card(
            child: SizedBox(
              height: 280,
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    flipped
                        ? _s(
                            card['back'] ??
                                card['meaning'] ??
                                card['translation'],
                            '—',
                          )
                        : _s(
                            card['front'] ?? card['word'] ?? card['term'],
                            '—',
                          ),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        const Center(
          child: Text(
            'Tap card to flip',
            style: TextStyle(color: DeuFraColors.muted),
          ),
        ),
        const SizedBox(height: 20),
        Row(
          children: [
            Expanded(
              child: ChunkyButton(
                label: 'Again',
                color: DeuFraColors.muted,
                onPressed: () => setState(() {
                  i++;
                  flipped = false;
                }),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ChunkyButton(
                label: 'Got it',
                onPressed: () => setState(() {
                  i++;
                  flipped = false;
                }),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class QuizScreen extends _FetchScreen {
  const QuizScreen({super.key, required super.auth});
  @override
  State<QuizScreen> createState() => _QuizState();
}

class _QuizState extends _FetchState<QuizScreen> {
  int i = 0;
  int score = 0;
  String? picked;
  @override
  Future<Json> fetch() =>
      widget.auth.api.get('/api/quiz?lang=${widget.auth.lang}&count=10');
  @override
  Widget body(BuildContext c, Json d) {
    final qs = _list(d['questions']);
    if (d['locked'] == true || qs.isEmpty) {
      return EmptyState(
        title: 'Quiz locked',
        message: _s(
          d['message'],
          'Finish your first lesson to unlock the quiz.',
        ),
      );
    }
    if (i >= qs.length) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Pip(size: 140),
            const SizedBox(height: 16),
            Text(
              'Score: $score / ${qs.length}',
              style: Theme.of(c).textTheme.headlineMedium,
            ),
            const SizedBox(height: 16),
            ChunkyButton(
              label: 'Play again',
              onPressed: () => setState(() {
                i = 0;
                score = 0;
              }),
            ),
          ],
        ),
      );
    }
    final q = _map(qs[i]);
    final options = _list(q['options'] ?? q['choices']);
    final answer = _s(q['answer'] ?? q['correct']);
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Quiz ${i + 1} of ${qs.length}',
          style: const TextStyle(color: DeuFraColors.muted),
        ),
        const SizedBox(height: 12),
        Text(
          _s(q['question'] ?? q['prompt'], 'Question'),
          style: Theme.of(c).textTheme.titleLarge,
        ),
        const SizedBox(height: 20),
        for (final o in options)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Card(
              color: picked == null
                  ? null
                  : _s(o) == answer
                  ? DeuFraColors.green.withValues(alpha: .15)
                  : _s(o) == picked
                  ? DeuFraColors.red.withValues(alpha: .12)
                  : null,
              child: ListTile(
                title: Text(_s(_map(o)['text'] ?? o)),
                onTap: picked != null
                    ? null
                    : () => setState(() {
                        picked = _s(o);
                        if (picked == answer) score++;
                      }),
              ),
            ),
          ),
        if (picked != null)
          ChunkyButton(
            label: 'Next',
            onPressed: () => setState(() {
              i++;
              picked = null;
            }),
          ),
      ],
    );
  }
}

class ReadingScreen extends _FetchScreen {
  const ReadingScreen({super.key, required super.auth});
  @override
  State<ReadingScreen> createState() => _ReadingState();
}

class _ReadingState extends _FetchState<ReadingScreen> {
  @override
  Future<Json> fetch() =>
      widget.auth.api.get('/api/reading?lang=${widget.auth.lang}');
  @override
  Widget body(BuildContext c, Json d) {
    final items = _list(d['items']);
    return ListView(
      children: [
        _header(c, 'Reading'),
        if (items.isEmpty)
          const EmptyState(
            title: 'Nothing to read yet',
            message: 'Stories and jokes will appear here.',
          ),
        for (final item in items)
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
            child: Card(
              child: ListTile(
                title: Text(
                  _s(_map(item)['title'], 'Story'),
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: Text(_s(_map(item)['level'] ?? _map(item)['type'])),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => _push(
                  c,
                  ListView(
                    padding: const EdgeInsets.all(20),
                    children: [
                      Text(
                        _s(_map(item)['title'], 'Story'),
                        style: Theme.of(c).textTheme.headlineMedium,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        _s(
                          _map(item)['body'] ??
                              _map(item)['text'] ??
                              _map(item)['content'],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class ReviewScreen extends _FetchScreen {
  const ReviewScreen({super.key, required super.auth});
  @override
  State<ReviewScreen> createState() => _ReviewState();
}

class _ReviewState extends _FetchState<ReviewScreen> {
  @override
  Future<Json> fetch() =>
      widget.auth.api.get('/api/review?lang=${widget.auth.lang}');
  @override
  Widget body(BuildContext c, Json d) {
    final rounds = _list(d['rounds']);
    return ListView(
      children: [
        _header(
          c,
          'Daily review',
          '${_n(d['due'])} due · ${_n(d['mastered'])} mastered',
        ),
        if (rounds.isEmpty)
          const EmptyState(
            title: 'All caught up',
            message: 'Nothing due for review right now.',
          ),
        for (final r in rounds)
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
            child: Card(
              child: ListTile(
                leading: const Icon(Icons.replay_outlined),
                title: Text(
                  _s(
                    _map(r)['prompt'] ?? _map(r)['word'] ?? _map(r)['title'],
                    'Review item',
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class MockScreen extends StatefulWidget {
  const MockScreen({super.key, required this.auth});
  final AuthController auth;
  @override
  State<MockScreen> createState() => _MockState();
}

class _MockState extends State<MockScreen> {
  String level = 'A1';
  @override
  Widget build(BuildContext c) {
    final lang = widget.auth.lang;
    final minutes = MockExam.minutesFor(lang, level);
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('Mock exam', style: Theme.of(c).textTheme.headlineMedium),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: DeuFraColors.amberBg,
            borderRadius: BorderRadius.circular(16),
          ),
          child: const Row(
            children: [
              Icon(Icons.info_outline, color: DeuFraColors.amber),
              SizedBox(width: 10),
              Expanded(
                child: Text('Practice only — not official, no certificate.'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'Listening · Reading · Writing · Speaking · 25 points each',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 8),
        Text(
          MockExam.passTextFor(lang, level),
          style: const TextStyle(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 4),
        Text(
          '$minutes minutes',
          style: const TextStyle(
              color: DeuFraColors.muted, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 20),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final lv in ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
              ChoiceChip(
                label: Text(
                    lv == 'A1' ? '$lv · first steps' : '$lv · everyday life'),
                selected: level == lv,
                onSelected: (_) => setState(() => level = lv),
              ),
          ],
        ),
        const SizedBox(height: 24),
        const Center(child: Pip(size: 130)),
        const SizedBox(height: 24),
        ChunkyButton(
          label: 'Start my $level mock ($minutes min)',
          onPressed: () => Navigator.of(c).push(
            MaterialPageRoute(
              builder: (_) =>
                  MockExamScreen(auth: widget.auth, level: level),
            ),
          ),
        ),
      ],
    );
  }
}

class TranslatorScreen extends StatefulWidget {
  const TranslatorScreen({super.key, required this.auth});
  final AuthController auth;
  @override
  State<TranslatorScreen> createState() => _TranslatorState();
}

class _TranslatorState extends State<TranslatorScreen> {
  final _input = TextEditingController();
  String _from = 'de';
  String _to = 'en';
  String? _result;
  bool _busy = false;
  Future<void> _translate() async {
    if (_input.text.trim().isEmpty) return;
    setState(() => _busy = true);
    try {
      final d = await widget.auth.api.post('/api/translate', {
        'text': _input.text.trim(),
        'from': _from,
        'to': _to,
      });
      if (mounted)
        setState(
          () => _result = _s(
            d['translation'] ?? d['result'] ?? d['text'],
            'No translation returned.',
          ),
        );
    } catch (e) {
      if (mounted) setState(() => _result = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext c) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('Translator', style: Theme.of(c).textTheme.headlineMedium),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: _langPicker(_from, (v) => setState(() => _from = v)),
            ),
            IconButton(
              onPressed: () => setState(() {
                final t = _from;
                _from = _to;
                _to = t;
              }),
              icon: const Icon(Icons.swap_horiz),
            ),
            Expanded(child: _langPicker(_to, (v) => setState(() => _to = v))),
          ],
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _input,
          maxLines: 4,
          decoration: const InputDecoration(hintText: 'Type here...'),
        ),
        const SizedBox(height: 16),
        ChunkyButton(
          label: _busy ? 'Translating...' : 'Translate',
          onPressed: _busy ? null : _translate,
        ),
        if (_result != null) ...[
          const SizedBox(height: 20),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Text(_result!, style: const TextStyle(fontSize: 18)),
            ),
          ),
        ],
      ],
    );
  }

  Widget _langPicker(String value, ValueChanged<String> onChanged) =>
      DropdownButtonFormField<String>(
        initialValue: value,
        items: const [
          DropdownMenuItem(value: 'de', child: Text('German')),
          DropdownMenuItem(value: 'fr', child: Text('French')),
          DropdownMenuItem(value: 'en', child: Text('English')),
        ],
        onChanged: (v) {
          if (v != null) onChanged(v);
        },
      );
}
