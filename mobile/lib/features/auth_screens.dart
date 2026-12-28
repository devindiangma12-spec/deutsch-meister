import 'package:flutter/material.dart';
import '../core/auth.dart';
import '../core/theme.dart';
import '../widgets/widgets.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Pip(size: 176),
            const SizedBox(height: 20),
            const DeuFraLogo(fontSize: 44),
            const SizedBox(height: 8),
            const Text(
              'Learn German and French with Pip',
              style: TextStyle(
                color: DeuFraColors.muted,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 28),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var i = 0; i < 3; i++)
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    width: 10,
                    height: 10,
                    decoration: BoxDecoration(
                      color: DeuFraColors.red.withValues(alpha: 1 - i * .3),
                      shape: BoxShape.circle,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 40),
            const SizedBox(
              width: 180,
              child: Row(
                children: [
                  Expanded(child: FlagStripes(lang: 'de', height: 8)),
                  SizedBox(width: 12),
                  Expanded(child: FlagStripes(lang: 'fr', height: 8)),
                ],
              ),
            ),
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
  bool _busy = false;
  bool _register = false;
  bool _showPw = false;
  String _lang = 'de';
  final _name = TextEditingController();
  String? _error;
  String? _verifyMsg;

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      if (_register) {
        final msg = await widget.auth.register(
          _name.text,
          _email.text,
          _password.text,
          languageChoice: _lang,
        );
        if (msg != null && mounted) setState(() => _verifyMsg = msg);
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
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      }
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not send. Try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _label(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Text(text, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
      );

  Widget _langCard(String code, String name, String native) {
    final selected = _lang == code;
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => setState(() => _lang = code),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 10),
          decoration: BoxDecoration(
            color: selected
                ? DeuFraColors.blue.withValues(alpha: .07)
                : Theme.of(context).cardTheme.color,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: selected ? DeuFraColors.blue : DeuFraColors.border,
              width: selected ? 2 : 1,
            ),
          ),
          child: Stack(
            children: [
              Center(
                child: Column(
                  children: [
                    SizedBox(width: 56, child: FlagStripes(lang: code, height: 36)),
                    const SizedBox(height: 8),
                    Text(name, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                    Text(native, style: const TextStyle(color: DeuFraColors.muted, fontSize: 12)),
                  ],
                ),
              ),
              if (selected)
                const Positioned(
                  right: 0,
                  top: 0,
                  child: CircleAvatar(
                    radius: 10,
                    backgroundColor: DeuFraColors.blue,
                    child: Icon(Icons.check, size: 13, color: Colors.white),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final headline = Theme.of(context).textTheme.headlineMedium;
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
          children: [
            const Align(alignment: Alignment.centerLeft, child: DeuFraLogo(fontSize: 34)),
            if (_register) ...[
              const SizedBox(height: 22),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Create account', style: headline),
                        const SizedBox(height: 6),
                        const Text(
                          'Start learning with Pip in just a minute.',
                          style: TextStyle(color: DeuFraColors.muted, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
                  const Pip(size: 104),
                ],
              ),
            ] else ...[
              const SizedBox(height: 10),
              const Center(child: Pip(size: 176)),
              const SizedBox(height: 8),
              Center(child: Text('Welcome back', style: headline)),
              const SizedBox(height: 6),
              const Center(
                child: Text(
                  'Log in to continue learning German\nor French with Pip.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: DeuFraColors.muted, fontWeight: FontWeight.w600),
                ),
              ),
            ],
            const SizedBox(height: 26),
            Form(
              key: _form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (_register) ...[
                    _label('Name'),
                    TextFormField(
                      controller: _name,
                      decoration: const InputDecoration(
                        hintText: 'Your name',
                        prefixIcon: Icon(Icons.person_outline),
                      ),
                      validator: (v) => (v == null || v.trim().isEmpty)
                          ? 'Enter your name'
                          : null,
                    ),
                    const SizedBox(height: 14),
                    _label('Email'),
                  ],
                  TextFormField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: InputDecoration(
                      hintText: _register ? 'you@example.com' : 'Email address',
                      prefixIcon: const Icon(Icons.mail_outline),
                    ),
                    validator: validateEmail,
                  ),
                  const SizedBox(height: 14),
                  if (_register) _label('Password'),
                  TextFormField(
                    controller: _password,
                    obscureText: !_showPw,
                    decoration: InputDecoration(
                      hintText: _register ? 'Create a password' : 'Password',
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        icon: Icon(_showPw ? Icons.visibility_off_outlined : Icons.visibility_outlined),
                        onPressed: () => setState(() => _showPw = !_showPw),
                      ),
                    ),
                    validator: validatePassword,
                  ),
                ],
              ),
            ),
            if (!_register)
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: _busy ? null : _forgot,
                  child: const Text(
                    'Forgot password?',
                    style: TextStyle(color: DeuFraColors.blue, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            if (_register) ...[
              const SizedBox(height: 16),
              _label('Main language'),
              Row(
                children: [
                  _langCard('de', 'German', 'Deutsch'),
                  const SizedBox(width: 12),
                  _langCard('fr', 'French', 'Français'),
                ],
              ),
              if (_verifyMsg == null) ...[
                const SizedBox(height: 12),
                const Text(
                  'Use your real email — we send a verification link, and your account activates only after you open it.',
                  style: TextStyle(color: DeuFraColors.muted, fontWeight: FontWeight.w600),
                ),
              ],
            ],
            if (_verifyMsg != null) ...[
              const SizedBox(height: 14),
              Text(_verifyMsg!, style: const TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              TextButton(
                onPressed: _busy ? null : () async {
                  final msg = await widget.auth.resendVerification(_email.text);
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                  }
                },
                child: const Text('Resend verification email'),
              ),
            ],
            if (_error != null) ...[
              const SizedBox(height: 14),
              Text(_error!, style: const TextStyle(color: DeuFraColors.red)),
            ],
            const SizedBox(height: 20),
            ChunkyButton(
              label: _busy
                  ? 'Please wait...'
                  : (_register ? 'Sign up' : 'Log in'),
              onPressed: _busy ? null : _submit,
            ),
            const SizedBox(height: 18),
            Center(
              child: _register
                  ? Wrap(
                      children: [
                        const Text('Already have an account? ',
                            style: TextStyle(fontWeight: FontWeight.w600)),
                        GestureDetector(
                          onTap: () => setState(() => _register = false),
                          child: const Text('Log in',
                              style: TextStyle(
                                  color: DeuFraColors.red, fontWeight: FontWeight.w800)),
                        ),
                      ],
                    )
                  : Column(
                      children: [
                        const Text("Don't have an account?",
                            style: TextStyle(fontWeight: FontWeight.w600)),
                        GestureDetector(
                          onTap: () => setState(() => _register = true),
                          child: const Text('Create account',
                              style: TextStyle(
                                  color: DeuFraColors.red, fontWeight: FontWeight.w800)),
                        ),
                      ],
                    ),
            ),
            const SizedBox(height: 22),
            Center(
              child: Text(
                _register
                    ? 'By signing up you agree to our\nTerms & Privacy Policy.'
                    : 'German  •  French  •  Pre-A1 to C2',
                textAlign: TextAlign.center,
                style: const TextStyle(color: DeuFraColors.muted, fontSize: 12, fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class ChooseLanguageScreen extends StatelessWidget {
  const ChooseLanguageScreen({super.key, required this.auth});
  final AuthController auth;
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const DeuFraLogo(),
              const SizedBox(height: 28),
              Text(
                'What do you want to study?',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 8),
              const Text(
                'Pick your one main language. You can switch later in Profile.',
                style: TextStyle(color: DeuFraColors.muted),
              ),
              const SizedBox(height: 24),
              _langCard(context, 'de', 'German', 'Deutsch'),
              const SizedBox(height: 16),
              _langCard(context, 'fr', 'French', 'Français'),
              const Spacer(),
              const Center(child: Pip(size: 110)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _langCard(
    BuildContext context,
    String code,
    String name,
    String native,
  ) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () async {
          try {
            await auth.chooseLanguage(code);
          } catch (e) {
            if (context.mounted) {
              ScaffoldMessenger.of(
                context,
              ).showSnackBar(SnackBar(content: Text(e.toString())));
            }
          }
        },
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              FlagStripes(lang: code, height: 14),
              const SizedBox(height: 14),
              Text(name, style: Theme.of(context).textTheme.titleLarge),
              Text(native, style: const TextStyle(color: DeuFraColors.muted)),
            ],
          ),
        ),
      ),
    );
  }
}
