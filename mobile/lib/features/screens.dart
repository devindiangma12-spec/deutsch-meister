import 'package:flutter/material.dart';
import '../core/auth.dart';
import '../core/theme.dart';
import '../widgets/widgets.dart';
import 'speaking/voice.dart';
import 'lessons/lesson_player.dart';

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

Widget _header(BuildContext c, String title, [String? sub]) => Padding(
  padding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
  child: Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const DeuFraLogo(fontSize: 24),
      const SizedBox(height: 14),
      Text(title, style: Theme.of(c).textTheme.headlineMedium),
      if (sub != null)
        Text(sub, style: const TextStyle(color: DeuFraColors.muted)),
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
    final per = _map(d[lang]);
    return ListView(
      children: [
        _header(
          c,
          'Hallo, ${_s(user['name'], widget.auth.user?.name ?? '')}!',
          'Pip, your learning buddy',
        ),
        Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Row(
                    children: [
                      const Pip(size: 110),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              lang == 'fr'
                                  ? 'Continue French'
                                  : 'Continue German',
                              style: Theme.of(c).textTheme.titleLarge,
                            ),
                            const SizedBox(height: 6),
                            Text(
                              '${_n(per['lessonsDone'])} lessons done',
                              style: const TextStyle(color: DeuFraColors.muted),
                            ),
                            const SizedBox(height: 14),
                            ChunkyButton(
                              label: 'Continue',
                              icon: Icons.play_arrow,
                              onPressed: () => widget.go(1),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(
                            Icons.local_fire_department,
                            color: DeuFraColors.red,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '${_n(user['streak'])} day streak',
                            style: Theme.of(c).textTheme.titleMedium,
                          ),
                          const Spacer(),
                          Text(
                            '${_n(user['xp'])} XP',
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Daily goal: ${_n(goal['todayXp'])} / ${_n(goal['goalXp'])} XP',
                      ),
                      const SizedBox(height: 8),
                      LinearProgressIndicator(
                        value: (_n(goal['pct']) / 100).clamp(0, 1).toDouble(),
                        color: DeuFraColors.red,
                        backgroundColor: DeuFraColors.border,
                        minHeight: 10,
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _quick(
                      c,
                      Icons.style_outlined,
                      'Flashcards',
                      () => _push(c, FlashcardsScreen(auth: widget.auth)),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _quick(
                      c,
                      Icons.quiz_outlined,
                      'Quiz',
                      () => _push(c, QuizScreen(auth: widget.auth)),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _quick(
                      c,
                      Icons.menu_book_outlined,
                      'Reading',
                      () => _push(c, ReadingScreen(auth: widget.auth)),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _quick(
                      c,
                      Icons.translate_outlined,
                      'Translator',
                      () => _push(c, TranslatorScreen(auth: widget.auth)),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _quick(
                      c,
                      Icons.fact_check_outlined,
                      'Mock exam',
                      () => _push(c, MockScreen(auth: widget.auth)),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _quick(
                      c,
                      Icons.replay_outlined,
                      'Review',
                      () => _push(c, ReviewScreen(auth: widget.auth)),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 110),
            ],
          ),
        ),
      ],
    );
  }

  Widget _quick(
    BuildContext c,
    IconData icon,
    String label,
    VoidCallback tap,
  ) => Card(
    child: InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: tap,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          children: [
            Icon(icon, size: 30),
            const SizedBox(height: 8),
            Text(label, style: const TextStyle(fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    ),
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
  Future<Json> fetch() =>
      widget.auth.api.get('/api/lessons?lang=${widget.auth.lang}');
  @override
  Widget body(BuildContext c, Json d) {
    var lessons = _list(d['lessons']);
    final done = lessons.where((l) => _map(l)['completed'] == true).length;
    final levels = <String>{
      for (final l in lessons) _s(_map(l)['level'], 'Pre-A1'),
    }.toList();
    if (level != null)
      lessons = lessons
          .where((l) => _s(_map(l)['level'], 'Pre-A1') == level)
          .toList();
    final next = _s(d['nextLesson']);
    return ListView(
      children: [
        _header(
          c,
          'Your path, unit by unit',
          '$done of ${lessons.length} lessons done',
        ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
          child: Row(
            children: [
              ChoiceChip(
                label: const Text('My unit'),
                selected: level == null,
                onSelected: (_) => setState(() => level = null),
              ),
              for (final lv in levels)
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: ChoiceChip(
                    label: Text(lv),
                    selected: level == lv,
                    onSelected: (_) => setState(() => level = lv),
                  ),
                ),
            ],
          ),
        ),
        if (lessons.isEmpty)
          const EmptyState(
            title: 'No lessons here yet',
            message: 'Try another level.',
          ),
        for (var i = 0; i < lessons.length && i < 60; i++)
          _lessonTile(c, _map(lessons[i]), i, next),
        const SizedBox(height: 110),
      ],
    );
  }

  Widget _lessonTile(BuildContext c, Json l, int i, String next) {
    final completed = l['completed'] == true;
    final isNext = _s(l['slug']) == next;
    final offset = [0.0, 56.0, 88.0, 56.0][i % 4];
    return Padding(
      padding: EdgeInsets.only(left: 32 + offset, right: 20, top: 10),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () => Navigator.of(c).push(MaterialPageRoute(
            builder: (_) =>
                LessonPlayerScreen(auth: widget.auth, slug: _s(l['slug'])))),
        child: Row(
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: completed
                  ? DeuFraColors.green
                  : isNext
                  ? DeuFraColors.red
                  : Colors.white,
              border: Border.all(color: DeuFraColors.border, width: 2),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: .08),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Icon(
              completed
                  ? Icons.check
                  : isNext
                  ? Icons.play_arrow
                  : Icons.lock_outline,
              color: completed || isNext ? Colors.white : DeuFraColors.muted,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (isNext)
                  const Text(
                    'START',
                    style: TextStyle(
                      color: DeuFraColors.red,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                Text(
                  _s(l['title'], 'Lesson'),
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                Text(
                  _s(l['canDo'] ?? l['level']),
                  style: const TextStyle(
                    color: DeuFraColors.muted,
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ),
        ],
        ),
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
  bool _busy = false;
  late final VoiceController _voice;

  @override
  void initState() {
    super.initState();
    _voice = VoiceController(
      recognizer: PluginSpeechRecognizer(),
      pipVoice: BackendPipVoice(widget.auth.api),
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
    final active = _voice.phase == VoicePhase.listening ||
        _voice.phase == VoicePhase.speaking;
    return Column(
      children: [
        _header(c, 'Speaking with Pip',
            widget.auth.lang == 'fr' ? 'French' : 'German'),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Row(children: [
            for (final f in ['fluency', 'accuracy', 'shadowing'])
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(f[0].toUpperCase() + f.substring(1)),
                  selected: _focus == f,
                  onSelected: (_) => setState(() => _focus = f),
                ),
              ),
            for (final t in ['Free talk', 'Introduce yourself', 'At the café'])
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(t),
                  selected: _topic == t,
                  onSelected: (_) => setState(() => _topic = t),
                ),
              ),
          ]),
        ),
        const SizedBox(height: 8),
        // Pip + waveform/status card, like website speaking page.
        Container(
          margin: const EdgeInsets.symmetric(horizontal: 20),
          padding: const EdgeInsets.symmetric(vertical: 14),
          decoration: BoxDecoration(
            color: const Color(0xFFF4F4F5),
            borderRadius: BorderRadius.circular(24),
          ),
          child: Column(children: [
            const Pip(size: 110),
            const SizedBox(height: 8),
            _Waveform(active: active),
            const SizedBox(height: 6),
            Text(_status,
                textAlign: TextAlign.center,
                style: TextStyle(
                    color: _voice.phase == VoicePhase.error
                        ? DeuFraColors.red
                        : DeuFraColors.muted)),
            if (_voice.partial.isNotEmpty &&
                _voice.phase == VoicePhase.listening)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 6, 16, 0),
                child: Text('"${_voice.partial}"',
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontStyle: FontStyle.italic)),
              ),
          ]),
        ),
        Expanded(
          child: _messages.isEmpty
              ? const Center(
                  child: Text('Your conversation with Pip appears here.',
                      style: TextStyle(color: DeuFraColors.muted)))
              : ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    for (final m in _messages)
                      Align(
                        alignment: m.$1
                            ? Alignment.centerRight
                            : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(14),
                          constraints: const BoxConstraints(maxWidth: 300),
                          decoration: BoxDecoration(
                            color: m.$1
                                ? DeuFraColors.red
                                : const Color(0xFFF4F4F5),
                            borderRadius: BorderRadius.circular(18),
                          ),
                          child: Text(m.$2,
                              style: TextStyle(
                                  color: m.$1
                                      ? Colors.white
                                      : DeuFraColors.ink)),
                        ),
                      ),
                    if (_busy && _voice.phase == VoicePhase.idle)
                      const Text('Pip is speaking...',
                          style: TextStyle(color: DeuFraColors.muted)),
                  ],
                ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 104),
          child: Row(children: [
            IconButton.filled(
              key: const Key('speaking-mic'),
              onPressed: () => _voice.toggleMic(widget.auth.lang),
              icon: Icon(active ? Icons.stop : Icons.mic),
              style: IconButton.styleFrom(
                  backgroundColor: active
                      ? DeuFraColors.ink
                      : DeuFraColors.red),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: TextField(
                controller: _input,
                decoration: const InputDecoration(
                    hintText: 'Type in German or French...'),
                onSubmitted: (_) => _send(),
              ),
            ),
            const SizedBox(width: 10),
            IconButton.filled(
              onPressed: _send,
              icon: const Icon(Icons.send),
              style:
                  IconButton.styleFrom(backgroundColor: DeuFraColors.red),
            ),
          ]),
        ),
      ],
    );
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
                    ? DeuFraColors.red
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
    return ListView(
      children: [
        _header(c, 'Things you can do now'),
        Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Row(
                    children: [
                      const Pip(size: 96),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${_n(user['xp'])} XP',
                              style: Theme.of(c).textTheme.titleLarge,
                            ),
                            Text(
                              '${_n(user['streak'])} day streak · ${_n(per['lessonsDone'])} lessons done',
                              style: const TextStyle(color: DeuFraColors.muted),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              if (canDos.isEmpty)
                const EmptyState(
                  title: 'Nothing mastered yet',
                  message: 'Finish your first lesson and it will show up here.',
                ),
              for (final item in canDos)
                Card(
                  child: ListTile(
                    leading: Icon(
                      _map(item)['achieved'] == true
                          ? Icons.check_circle
                          : Icons.circle_outlined,
                      color: _map(item)['achieved'] == true
                          ? DeuFraColors.green
                          : DeuFraColors.muted,
                    ),
                    title: Text(
                      _s(_map(item)['canDo'] ?? _map(item)['title'], 'Can-do'),
                    ),
                  ),
                ),
              const SizedBox(height: 110),
            ],
          ),
        ),
      ],
    );
  }
}

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({
    super.key,
    required this.auth,
    required this.themeMode,
    required this.onTheme,
  });
  final AuthController auth;
  final ThemeMode themeMode;
  final ValueChanged<ThemeMode> onTheme;
  @override
  Widget build(BuildContext c) {
    final user = auth.user;
    return ListView(
      children: [
        _header(c, 'Profile'),
        Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              Card(
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: DeuFraColors.red,
                    child: Text(
                      (user?.name.isNotEmpty ?? false)
                          ? user!.name[0].toUpperCase()
                          : '?',
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  title: Text(
                    user?.name ?? '',
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  subtitle: Text(user?.email ?? ''),
                ),
              ),
              const SizedBox(height: 20),
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Appearance',
                  style: Theme.of(c).textTheme.titleMedium,
                ),
              ),
              const SizedBox(height: 10),
              SegmentedButton<ThemeMode>(
                segments: const [
                  ButtonSegment(
                    value: ThemeMode.light,
                    label: Text('Light'),
                    icon: Icon(Icons.light_mode_outlined),
                  ),
                  ButtonSegment(
                    value: ThemeMode.dark,
                    label: Text('Dark'),
                    icon: Icon(Icons.dark_mode_outlined),
                  ),
                  ButtonSegment(
                    value: ThemeMode.system,
                    label: Text('System'),
                    icon: Icon(Icons.phone_android_outlined),
                  ),
                ],
                selected: {themeMode},
                onSelectionChanged: (s) => onTheme(s.first),
              ),
              const SizedBox(height: 20),
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Learning',
                  style: Theme.of(c).textTheme.titleMedium,
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  for (final code in ['de', 'fr'])
                    Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(right: code == 'de' ? 12 : 0),
                        child: Card(
                          color: auth.lang == code
                              ? DeuFraColors.red.withValues(alpha: .08)
                              : null,
                          child: InkWell(
                            borderRadius: BorderRadius.circular(20),
                            onTap: () => auth.chooseLanguage(code),
                            child: Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                children: [
                                  FlagStripes(lang: code),
                                  const SizedBox(height: 10),
                                  Text(
                                    code == 'de' ? 'German' : 'French',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  if (auth.lang == code)
                                    const Icon(
                                      Icons.check,
                                      color: DeuFraColors.red,
                                    ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 28),
              ChunkyButton(
                label: 'Log out',
                icon: Icons.logout,
                onPressed: auth.logout,
              ),
              const SizedBox(height: 110),
            ],
          ),
        ),
      ],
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
                child: Text(
                  'Practice only. Listening, Reading, Writing and Speaking. Pass: 60/100.',
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        Wrap(
          spacing: 8,
          children: [
            for (final lv in ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
              ChoiceChip(
                label: Text(lv),
                selected: level == lv,
                onSelected: (_) => setState(() => level = lv),
              ),
          ],
        ),
        const SizedBox(height: 24),
        const Center(child: Pip(size: 130)),
        const SizedBox(height: 24),
        ChunkyButton(
          label: 'Start my $level mock',
          onPressed: () async {
            try {
              final d = await widget.auth.api.get(
                '/api/mock?lang=${widget.auth.lang}&level=$level',
              );
              if (!c.mounted) return;
              final paper = _map(d['paper']);
              _push(
                c,
                ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Text(
                      '$level mock paper',
                      style: Theme.of(c).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Sections: ${_list(paper['sections']).length} · '
                      'Questions: ${_list(paper['questions']).length}',
                    ),
                    const SizedBox(height: 12),
                    const EmptyState(
                      title: 'Paper loaded',
                      message:
                          'Full timed mock answering comes in the next milestone.',
                    ),
                  ],
                ),
              );
            } catch (e) {
              if (c.mounted) {
                ScaffoldMessenger.of(
                  c,
                ).showSnackBar(SnackBar(content: Text(e.toString())));
              }
            }
          },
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
