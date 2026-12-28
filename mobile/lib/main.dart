import 'package:flutter/material.dart';
import 'core/api.dart';
import 'core/auth.dart';
import 'core/theme.dart';
import 'features/auth_screens.dart';
import 'features/screens.dart';
import 'widgets/widgets.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final auth = AuthController(api: ApiClient(), store: SecureTokenStore());
  auth.restore();
  runApp(DeuFraApp(auth: auth));
}

class DeuFraApp extends StatefulWidget {
  const DeuFraApp({super.key, required this.auth});
  final AuthController auth;
  @override
  State<DeuFraApp> createState() => _DeuFraAppState();
}

class _DeuFraAppState extends State<DeuFraApp> {
  ThemeMode _themeMode = ThemeMode.system;
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'DeuFra',
      debugShowCheckedModeBanner: false,
      theme: deuFraTheme(Brightness.light),
      darkTheme: deuFraTheme(Brightness.dark),
      themeMode: _themeMode,
      // Auth guard: every auth change rebuilds the root, so logout,
      // expired token or a 401 anywhere redirects straight to Login.
      home: AnimatedBuilder(
        animation: widget.auth,
        builder: (context, _) {
          switch (widget.auth.status) {
            case AuthStatus.loading:
              return const SplashScreen();
            case AuthStatus.loggedOut:
              return LoginScreen(auth: widget.auth);
            case AuthStatus.needsLanguage:
              return ChooseLanguageScreen(auth: widget.auth);
            case AuthStatus.loggedIn:
              return Shell(
                auth: widget.auth,
                themeMode: _themeMode,
                onTheme: (m) => setState(() => _themeMode = m),
              );
          }
        },
      ),
    );
  }
}

class Shell extends StatefulWidget {
  const Shell({
    super.key,
    required this.auth,
    required this.themeMode,
    required this.onTheme,
  });
  final AuthController auth;
  final ThemeMode themeMode;
  final ValueChanged<ThemeMode> onTheme;
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int _index = 0;
  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(auth: widget.auth, go: (i) => setState(() => _index = i)),
      LessonsScreen(auth: widget.auth),
      SpeakingScreen(auth: widget.auth),
      ProgressScreen(auth: widget.auth),
      ProfileScreen(
        auth: widget.auth,
        themeMode: widget.themeMode,
        onTheme: widget.onTheme,
      ),
    ];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: IndexedStack(index: _index, children: pages),
      ),
      bottomNavigationBar: FloatingNav(
        index: _index,
        onTap: (i) => setState(() => _index = i),
      ),
      extendBody: true,
    );
  }
}
