import 'package:deufra/features/lessons/lesson_player.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('normalize answers', () {
    expect(normalizeAnswer('  Guten   Morgen! '), 'guten morgen');
    expect(normalizeAnswer('Bonjour.'), 'bonjour');
  });

  test('wrong answer retries same round, correct advances', () {
    final g = LessonGame(total: 24);
    expect(g.answer(false), isFalse);
    expect(g.index, 0);
    expect(g.answer(true), isTrue);
    expect(g.index, 1);
    expect(g.firstTryCorrect, 0); // not first try
  });

  test('pass gate: all correct passes, stars by first-try', () {
    final g = LessonGame(total: 24);
    for (var i = 0; i < 24; i++) {
      g.answer(true);
    }
    expect(g.finished, isTrue);
    expect(g.passed, isTrue);
    expect(g.stars, 3);
  });

  test('skip capped at half, skipped still passes gate', () {
    final g = LessonGame(total: 4);
    g.skip();
    g.skip();
    expect(g.canSkip, isFalse);
    g.skip(); // ignored
    expect(g.skipped, 2);
    g.answer(true);
    g.answer(true);
    expect(g.passed, isTrue);
  });

  test('boss: wrong moves on, needs 80% first-try', () {
    final g = LessonGame(total: 10, boss: true);
    g.answer(false);
    expect(g.index, 1);
    for (var i = 0; i < 9; i++) {
      g.answer(true);
    }
    expect(g.firstTryCorrect, 9);
    expect(g.passed, isTrue);
    final fail = LessonGame(total: 10, boss: true);
    for (var i = 0; i < 10; i++) {
      fail.answer(i < 7);
    }
    expect(fail.passed, isFalse);
  });
}
