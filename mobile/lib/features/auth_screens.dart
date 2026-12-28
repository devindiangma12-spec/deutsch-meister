import 'package:flutter/material.dart';
import '../core/auth.dart';
import '../core/theme.dart';
import '../widgets/widgets.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      backgroundColor: dark ? const Color(0xFF111827) : Colors.white,
      body: SafeArea(
        child: Column(
          children: [
            const Spacer(flex: 3),
            const Pip(size: 205),
            const SizedBox(height: 26),
            const DeuFraLogo(fontSize: 54),
            const SizedBox(height: 10),
            Text('Learn German and French\nwith Pip',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 17, height: 1.35,
                    color: dark ? const Color(0xFFD4D4D8) : const Color(0xFF3F3F46),
                    fontWeight: FontWeight.w600)),
            const Spacer(flex: 2),
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Container(width: 18, height: 7, decoration: BoxDecoration(
                  color: DeuFraColors.red, borderRadius: BorderRadius.circular(999))),
              for (var i = 0; i < 2; i++)
                Container(margin: const EdgeInsets.only(left: 7), width: 7, height: 7,
                    decoration: const BoxDecoration(color: Color(0xFFD4D4D8), shape: BoxShape.circle)),
            ]),
            const Spacer(flex: 2),
            const Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              FlagBadge(lang: 'de', width: 46, height: 32),
              SizedBox(width: 16),
              FlagBadge(lang: 'fr', width: 46, height: 32),
            ]),
            const SizedBox(height: 42),
          ],
        ),
      ),
    );
  }
}

String? validateEmail(String? v) {
  if (v == null || !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(v.trim())) {
    return 'Enter a valid email';
  }
  return null;
}

String? validatePassword(String? v) =>
    (v == null || v.length < 8) ? 'Password must be 8+ characters' : null;

InputDecoration _field(String hint, IconData icon, {Widget? suffix}) => InputDecoration(
      hintText: hint,
      hintStyle: const TextStyle(color: Color(0xFFA1A1AA), fontSize: 15),
      prefixIcon: Icon(icon, size: 21, color: const Color(0xFF52525B)),
      suffixIcon: suffix,
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(vertical: 17),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFE7E7EC))),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFE7E7EC))),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: DeuFraColors.red, width: 1.8)),
    );

Widget _label(String text) => Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Text(text, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5)),
    );

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.auth});
  final AuthController auth;
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _name = TextEditingController();
  bool _busy = false;
  bool _register = false;
  bool _showPw = false;
  String _lang = 'de';
  String? _error;
  String? _verifyMsg;

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() { _busy = true; _error = null; });
    try {
      if (_register) {
        final msg = await widget.auth.register(_name.text, _email.text, _password.text,
            languageChoice: _lang);
        if (msg != null && mounted) setState(() => _verifyMsg = msg);
        if (msg == null) {
          // Direct session (legacy): apply the language picked on the card.
          try { await widget.auth.chooseLanguage(_lang); } catch (_) {}
        }
      } else {
        await widget.auth.login(_email.text, _password.text);
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _forgot() async {
    final email = _email.text.trim();
    if (email.isEmpty) {
      setState(() => _error = 'Enter your email above, then tap Forgot password.');
      return;
    }
    setState(() { _busy = true; _error = null; });
    try {
      final msg = await widget.auth.forgotPassword(email);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not send. Try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _pwField(String hint) => TextFormField(
        controller: _password,
        obscureText: !_showPw,
        decoration: _field(hint, Icons.lock_outline, suffix: IconButton(
          icon: Icon(_showPw ? Icons.visibility_off_outlined : Icons.visibility_outlined,
              size: 21, color: const Color(0xFF71717A)),
          onPressed: () => setState(() => _showPw = !_showPw),
        )),
        validator: validatePassword,
      );

  Widget _langCard(String code, String name, String native) {
    final selected = _lang == code;
    return Expanded(
      child: Material(
        color: selected ? const Color(0xFFEAF4FD) : Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14),
            side: BorderSide(color: selected ? const Color(0xFF0284C7) : const Color(0xFFE7E7EC),
                width: selected ? 1.8 : 1)),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: () => setState(() => _lang = code),
          child: Stack(children: [
            Padding(padding: const EdgeInsets.symmetric(vertical: 16),
              child: Center(child: Column(children: [
                FlagBadge(lang: code, width: 54, height: 38),
                const SizedBox(height: 10),
                Text(name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16)),
                Text(native, style: const TextStyle(color: DeuFraColors.muted, fontSize: 13)),
              ]))),
            if (selected)
              const Positioned(top: 8, right: 8, child: CircleAvatar(radius: 11,
                  backgroundColor: Color(0xFF0284C7),
                  child: Icon(Icons.check, size: 14, color: Colors.white))),
          ]),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Form(
          key: _form,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(26, 18, 26, 26),
            children: _register ? _registerChildren() : _loginChildren(),
          ),
        ),
      ),
    );
  }

  List<Widget> _loginChildren() => [
        const Align(alignment: Alignment.centerLeft, child: DeuFraLogo(fontSize: 42)),
        const SizedBox(height: 26),
        const Center(child: PipDisc(size: 212)),
        const SizedBox(height: 26),
        const Center(child: ScreenTitle('Welcome back', size: 31)),
        const SizedBox(height: 9),
        const Text('Log in to continue learning German\nor French with Pip.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Color(0xFF52525B), fontSize: 15.5, height: 1.4)),
        const SizedBox(height: 28),
        TextFormField(controller: _email, keyboardType: TextInputType.emailAddress,
            decoration: _field('Email address', Icons.mail_outline), validator: validateEmail),
        const SizedBox(height: 14),
        _pwField('Password'),
        Align(alignment: Alignment.centerRight,
          child: TextButton(onPressed: _busy ? null : _forgot,
              child: const Text('Forgot password?',
                  style: TextStyle(color: Color(0xFF0284C7), fontWeight: FontWeight.w700)))),
        if (_error != null) ...[
          Text(_error!, style: const TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w600)),
          const SizedBox(height: 12),
        ],
        ChunkyButton(label: _busy ? 'Please wait...' : 'Log in', onPressed: _busy ? null : _submit),
        const SizedBox(height: 26),
        const Center(child: Text("Don't have an account?", style: TextStyle(fontSize: 15))),
        Center(child: TextButton(
          onPressed: () => setState(() { _register = true; _error = null; }),
          child: const Text('Create account',
              style: TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w900, fontSize: 16)),
        )),
        const SizedBox(height: 34),
        const Center(child: Text('German  •  French  •  A1 to B2',
            style: TextStyle(color: Color(0xFF71717A), fontSize: 13.5))),
        const SizedBox(height: 10),
        Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          for (var i = 0; i < 3; i++)
            Container(margin: const EdgeInsets.symmetric(horizontal: 3), width: 6, height: 6,
                decoration: const BoxDecoration(color: Color(0xFFD4D4D8), shape: BoxShape.circle)),
        ]),
      ];

  List<Widget> _registerChildren() => [
        const Align(alignment: Alignment.centerLeft, child: DeuFraLogo(fontSize: 38)),
        const SizedBox(height: 22),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            ScreenTitle('Create account', size: 27),
            SizedBox(height: 8),
            Text('Start learning with Pip\nin just a minute.',
                style: TextStyle(color: Color(0xFF52525B), fontSize: 15, height: 1.4)),
          ])),
          const PipDisc(size: 118),
        ]),
        const SizedBox(height: 24),
        _label('Name'),
        TextFormField(controller: _name, decoration: _field('Your name', Icons.person_outline),
            validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your name' : null),
        const SizedBox(height: 16),
        _label('Email'),
        TextFormField(controller: _email, keyboardType: TextInputType.emailAddress,
            decoration: _field('you@example.com', Icons.mail_outline), validator: validateEmail),
        const SizedBox(height: 16),
        _label('Password'),
        _pwField('Create a password'),
        const SizedBox(height: 20),
        _label('Main language'),
        Row(children: [
          _langCard('de', 'German', 'Deutsch'),
          const SizedBox(width: 14),
          _langCard('fr', 'French', 'Français'),
        ]),
        if (_verifyMsg != null) ...[
          const SizedBox(height: 18),
          Container(padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: const Color(0xFFEAF4FD), borderRadius: BorderRadius.circular(14)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(_verifyMsg!, style: const TextStyle(fontWeight: FontWeight.w700, height: 1.4)),
              TextButton(
                onPressed: _busy ? null : () async {
                  final msg = await widget.auth.resendVerification(_email.text);
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                },
                child: const Text('Resend verification email',
                    style: TextStyle(color: Color(0xFF0284C7), fontWeight: FontWeight.w800)),
              ),
            ])),
        ] else ...[
          const SizedBox(height: 14),
          const Text('Use your real email — we send a verification link, and your account activates only after you open it.',
              style: TextStyle(color: DeuFraColors.muted, fontSize: 13, height: 1.4)),
        ],
        if (_error != null) ...[
          const SizedBox(height: 14),
          Text(_error!, style: const TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w600)),
        ],
        const SizedBox(height: 22),
        ChunkyButton(label: _busy ? 'Please wait...' : 'Sign up', onPressed: _busy ? null : _submit),
        const SizedBox(height: 20),
        Center(child: Wrap(children: [
          const Text('Already have an account? ', style: TextStyle(fontSize: 15)),
          GestureDetector(
            onTap: () => setState(() { _register = false; _error = null; }),
            child: const Text('Log in',
                style: TextStyle(color: DeuFraColors.red, fontWeight: FontWeight.w900, fontSize: 15)),
          ),
        ])),
        const SizedBox(height: 26),
        const Text('By signing up you agree to our\nTerms & Privacy Policy.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Color(0xFF71717A), fontSize: 13, height: 1.45)),
      ];
}

class ChooseLanguageScreen extends StatefulWidget {
  const ChooseLanguageScreen({super.key, required this.auth});
  final AuthController auth;
  @override
  State<ChooseLanguageScreen> createState() => _ChooseLanguageState();
}

class _ChooseLanguageState extends State<ChooseLanguageScreen> {
  String _selected = 'de';
  bool _busy = false;

  Widget _card(String code, String name, String sub) {
    final selected = _selected == code;
    return Material(
      color: selected ? const Color(0xFFFFF1F2) : Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: selected ? DeuFraColors.red : const Color(0xFFE7E7EC),
              width: selected ? 1.8 : 1)),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => setState(() => _selected = code),
        child: Stack(clipBehavior: Clip.none, children: [
          Padding(padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 20),
            child: Row(children: [
              FlagBadge(lang: code, width: 74, height: 52),
              const SizedBox(width: 18),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900)),
                const SizedBox(height: 3),
                Text(sub, style: const TextStyle(color: DeuFraColors.muted, fontSize: 14)),
              ])),
              const Icon(Icons.chevron_right, size: 28),
            ])),
          if (selected)
            const Positioned(top: -10, right: -6, child: CircleAvatar(radius: 14,
                backgroundColor: DeuFraColors.red,
                child: Icon(Icons.check, size: 17, color: Colors.white))),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: ListView(padding: const EdgeInsets.fromLTRB(26, 18, 26, 26), children: [
          const Align(alignment: Alignment.centerLeft, child: DeuFraLogo(fontSize: 30)),
          const SizedBox(height: 30),
          const Center(child: SpeechBubble("Let's go!")),
          const SizedBox(height: 6),
          const Center(child: Pip(size: 132)),
          const SizedBox(height: 18),
          const Center(child: ScreenTitle('What do you want\nto study?', size: 30)),
          const SizedBox(height: 12),
          const Text('Pick one language to start.\nYou can add the other later.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Color(0xFF52525B), fontSize: 15.5, height: 1.4)),
          const SizedBox(height: 30),
          _card('de', 'German', 'Deutsch · A1 to C2'),
          const SizedBox(height: 16),
          _card('fr', 'French', 'Français · A1 to C2'),
          const SizedBox(height: 28),
          ChunkyButton(
            label: _busy ? 'Please wait...' : 'Choose',
            onPressed: _busy ? null : () async {
              setState(() => _busy = true);
              try {
                await widget.auth.chooseLanguage(_selected);
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
                }
              } finally {
                if (mounted) setState(() => _busy = false);
              }
            },
          ),
          const SizedBox(height: 18),
          const Center(child: Text('German and French, unit by unit.',
              style: TextStyle(color: Color(0xFF71717A), fontSize: 13.5))),
          const SizedBox(height: 26),
          const Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            _FootStat(Icons.menu_book_outlined, '637 circles'),
            _FootStat(Icons.emoji_events_outlined, 'Mock exams'),
            _FootStat(Icons.track_changes_outlined, 'A1 to C2'),
          ]),
        ]),
      ),
    );
  }
}

class _FootStat extends StatelessWidget {
  const _FootStat(this.icon, this.label);
  final IconData icon; final String label;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 18), const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
      ]);
}
