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
        final msg = await widget.auth.register(_name.text, _email.text, _password.text);
        if (msg != null && mounted) setState(() => _verifyMsg = msg);
      } else {
        await widget.auth.login(_email.text, _password.text);
      }
      // Auth guard in app root redirects automatically.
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            const SizedBox(height: 24),
            const Center(child: Pip(size: 140)),
            const SizedBox(height: 16),
            const Center(child: DeuFraLogo(fontSize: 36)),
            const SizedBox(height: 8),
            Center(
              child: Text(
                _register ? 'Create your account' : 'Welcome back',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
            ),
            const SizedBox(height: 28),
            Form(
              key: _form,
              child: Column(
                children: [
                  if (_register) ...[
                    TextFormField(
                      controller: _name,
                      decoration: const InputDecoration(labelText: 'Name'),
                      validator: (v) => (v == null || v.trim().isEmpty)
                          ? 'Enter your name'
                          : null,
                    ),
                    const SizedBox(height: 14),
                  ],
                  TextFormField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(labelText: 'Email'),
                    validator: validateEmail,
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _password,
                    obscureText: true,
                    decoration: const InputDecoration(labelText: 'Password'),
                    validator: validatePassword,
                  ),
                ],
              ),
            ),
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
            if (_register && _verifyMsg == null) ...[
              const SizedBox(height: 10),
              const Text('Use your real email — we send a verification link, and your account activates only after you open it.'),
            ],
            if (_error != null) ...[
              const SizedBox(height: 14),
              Text(_error!, style: const TextStyle(color: DeuFraColors.red)),
            ],
            const SizedBox(height: 22),
            ChunkyButton(
              label: _busy
                  ? 'Please wait...'
                  : (_register ? 'Create account' : 'Log in'),
              onPressed: _busy ? null : _submit,
            ),
            if (!_register)
              TextButton(
                onPressed: _busy ? null : _forgot,
                child: const Text('Forgot password?'),
              ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: () => setState(() => _register = !_register),
              child: Text(
                _register
                    ? 'Already have an account? Log in'
                    : 'New here? Create account',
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
