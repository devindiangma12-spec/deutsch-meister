import 'package:deufra/core/api.dart';
import 'package:deufra/core/auth.dart';
import 'package:deufra/features/auth_screens.dart';
import 'package:deufra/main.dart';
import 'package:deufra/widgets/widgets.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

AuthController _auth() =>
    AuthController(api: ApiClient(), store: MemoryTokenStore());

void main() {
  test('login validation', () {
    expect(validateEmail('bad'), isNotNull);
    expect(validateEmail('a@b.com'), isNull);
    expect(validatePassword('short'), isNotNull);
    expect(validatePassword('longenough'), isNull);
  });

  testWidgets('auth guard: logged out redirects to login', (tester) async {
    final auth = _auth()..debugSetUser(null);
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(DeuFraApp(auth: auth));
    expect(find.text('Welcome back'), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, -500)); await tester.pump();
    expect(find.text('Log in'), findsOneWidget);
    expect(find.text('Forgot password?'), findsOneWidget);
  });

  testWidgets('auth guard: no language asks to choose', (tester) async {
    final auth = _auth()
      ..debugSetUser(
        const SessionUser(id: '1', name: 'Gaurav', email: 'g@test.dev'),
      );
    await tester.pumpWidget(DeuFraApp(auth: auth));
    expect(find.text('What do you want\nto study?'), findsOneWidget);
    expect(find.text('German'), findsOneWidget);
    expect(find.text('French'), findsOneWidget);
  });

  testWidgets('floating nav has centre mic and tabs', (tester) async {
    var tapped = -1;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          bottomNavigationBar: FloatingNav(index: 0, onTap: (i) => tapped = i),
        ),
      ),
    );
    expect(find.byIcon(Icons.mic), findsOneWidget);
    for (final label in [
      'Home',
      'Lessons',
      'Speaking',
      'Progress',
      'Profile',
    ]) {
      expect(find.text(label), findsOneWidget);
    }
    await tester.tap(find.byIcon(Icons.mic));
    expect(tapped, 2);
  });

  testWidgets('logout returns to login screen', (tester) async {
    final auth = _auth()
      ..debugSetUser(
        const SessionUser(
          id: '1',
          name: 'Gaurav',
          email: 'g@test.dev',
          languageChoice: 'de',
        ),
      );
    await tester.pumpWidget(DeuFraApp(auth: auth));
    await tester.pump();
    expect(find.text('Welcome back'), findsNothing);
    auth.debugSetUser(null); // logout clears user -> guard redirects
    await tester.pump();
    expect(find.text('Welcome back'), findsOneWidget);
  });

  testWidgets('reveal fades/slides in and settles fully visible', (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: Scaffold(body: Reveal(index: 2, child: Text('Hello'))),
    ));
    final opacity = () => tester.widget<Opacity>(find.byType(Opacity)).opacity;
    expect(opacity(), 0);
    await tester.pump(const Duration(milliseconds: 140)); // stagger delay
    await tester.pump(const Duration(milliseconds: 260)); // mid-animation
    expect(opacity(), greaterThan(0));
    expect(opacity(), lessThan(1));
    await tester.pumpAndSettle();
    expect(opacity(), 1);
    expect(find.text('Hello'), findsOneWidget);
  });

  testWidgets('register matches mockup: language cards + sign up', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final auth = _auth()..debugSetUser(null);
    await tester.pumpWidget(DeuFraApp(auth: auth));
    await tester.drag(find.byType(ListView), const Offset(0, -600)); await tester.pump();
    await tester.tap(find.text('Create account'));
    await tester.pump();
    expect(find.text('Create account'), findsOneWidget);
    expect(find.text('Main language'), findsOneWidget);
    expect(find.text('German'), findsOneWidget);
    expect(find.text('French'), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, -600)); await tester.pump();
    expect(find.text('Sign up'), findsOneWidget);
  });
}
