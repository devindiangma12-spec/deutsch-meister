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
    await tester.pumpWidget(DeuFraApp(auth: auth));
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Log in'), findsOneWidget);
  });

  testWidgets('auth guard: no language asks to choose', (tester) async {
    final auth = _auth()
      ..debugSetUser(
        const SessionUser(id: '1', name: 'Gaurav', email: 'g@test.dev'),
      );
    await tester.pumpWidget(DeuFraApp(auth: auth));
    expect(find.text('What do you want to study?'), findsOneWidget);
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
}
