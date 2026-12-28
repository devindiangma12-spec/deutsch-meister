import 'package:deufra/features/mock/mock_exam.dart';
import 'package:flutter_test/flutter_test.dart';

/// Paper in the website/API shape: 4 sections × 5 questions × 5
/// points = 100. Section order Listening/Reading/Writing/Speaking.
Map<String, dynamic> _paper({
  String lang = 'de',
  String level = 'A1',
  int durationMinutes = 65,
  Map<String, dynamic>? passRule,
}) {
  Map<String, dynamic> q(String section, int n, String kind) => {
    'id': '$section-$n',
    'section': section,
    'kind': kind,
    'taskType': 'Task',
    'prompt': 'Question $n',
    'points': 5,
    if (kind == 'choice') ...{
      'options': ['right', 'wrong'],
      'answer': 'right',
    },
    if (kind == 'type') ...{
      'answer': 'Guten Morgen',
      'accept': ['guten morgen!'],
    },
    if (kind == 'speaking')
      'checklist': ['said hello', 'used the word', 'full sentence'],
  };
  return {
    'id': 'mock-$lang-$level-1',
    'lang': lang,
    'level': level,
    'seed': 1,
    'examLabel': 'Practice paper',
    'disclaimer': 'Practice only — not official, no certificate.',
    'durationMinutes': durationMinutes,
    'totalPoints': 100,
    'passRule':
        passRule ??
        {'minTotal': 60, 'minPerSection': null, 'text': 'Pass: 60 / 100'},
    'sections': [
      for (final section in ['listening', 'reading', 'writing', 'speaking'])
        {
          'id': section,
          'title': section,
          'points': 25,
          'questions': [
            for (var n = 1; n <= 5; n++)
              q(
                section,
                n,
                section == 'speaking'
                    ? 'speaking'
                    : n.isEven
                    ? 'type'
                    : 'choice',
              ),
          ],
        },
    ],
  };
}

void _answerAll(MockExam exam, {bool correct = true}) {
  for (final q in exam.allQuestions) {
    final id = q['id'] as String;
    switch (q['kind']) {
      case 'choice':
        exam.answers[id] = correct ? 'right' : 'wrong';
      case 'type':
        exam.answers[id] = correct ? 'guten morgen' : 'nope';
      case 'speaking':
        exam.checks[id] = [correct, correct, correct];
    }
  }
}

void main() {
  test('normalize typed answers like website (accents, ß, punctuation)', () {
    expect(normalizeMockAnswer('  Guten   Morgen! '), 'guten morgen');
    expect(normalizeMockAnswer('Straße'), 'strasse');
    expect(normalizeMockAnswer('Écris ça'), 'ecris ca');
  });

  test('test pattern: timings and pass text match website', () {
    expect(MockExam.minutesFor('de', 'A1'), 65);
    expect(MockExam.minutesFor('de', 'C2'), 210);
    expect(MockExam.minutesFor('fr', 'A1'), 80);
    expect(MockExam.minutesFor('fr', 'B1'), 135);
    expect(MockExam.passTextFor('de', 'A2'), 'Pass: 60 / 100');
    expect(
      MockExam.passTextFor('de', 'B1'),
      'Pass: 15 / 25 in every part · 60 / 100 overall',
    );
    expect(
      MockExam.passTextFor('fr', 'A1'),
      'Pass: 5 / 25 in every part · 50 / 100 overall',
    );
  });

  test('scoring: 4 sections x 25 = 100, all correct passes', () {
    final exam = MockExam(_paper());
    expect(exam.sections.map((s) => s['id']), [
      'listening',
      'reading',
      'writing',
      'speaking',
    ]);
    expect(exam.allQuestions.length, 20);
    _answerAll(exam);
    expect(exam.answeredCount, 20);
    expect(exam.sectionScores.map((s) => s.$2), [25, 25, 25, 25]);
    expect(exam.total, 100);
    expect(exam.passed, isTrue);
  });

  test('scoring: empty and wrong answers score 0, no retry in exam', () {
    final exam = MockExam(_paper());
    expect(exam.total, 0);
    expect(exam.passed, isFalse);
    _answerAll(exam, correct: false);
    // Speaking with no tick counts as not done (website rule).
    expect(exam.answeredCount, 15);
    expect(exam.total, 0);
  });

  test('speaking self-check scores by checklist fraction', () {
    final exam = MockExam(_paper());
    final speaking = exam.allQuestions.firstWhere(
      (q) => q['kind'] == 'speaking',
    );
    exam.checks[speaking['id'] as String] = [true, true, false];
    expect(exam.questionScore(speaking), 3.3);
    expect(exam.answeredCount, 1);
  });

  test('pass rules: French needs 5/25 in every part', () {
    final exam = MockExam(
      _paper(
        lang: 'fr',
        passRule: {'minTotal': 50, 'minPerSection': 5, 'text': 'DELF rule'},
      ),
    );
    _answerAll(exam);
    // Wipe speaking: 75/100 overall but 0/25 in one part -> fail.
    for (final q in exam.allQuestions.where((q) => q['kind'] == 'speaking')) {
      exam.checks[q['id'] as String] = [false, false, false];
    }
    expect(exam.total, 75);
    expect(exam.passed, isFalse);
  });

  test('timer counts down and auto-submits at zero', () {
    final exam = MockExam(_paper(durationMinutes: 1));
    expect(exam.secondsLeft, 60);
    expect(fmtMockTime(exam.secondsLeft), '1:00');
    for (var i = 0; i < 59; i++) {
      expect(exam.tick(), isFalse);
    }
    expect(exam.secondsLeft, 1);
    expect(exam.tick(), isTrue); // auto-submit
    expect(exam.secondsLeft, 0);
    expect(exam.submitted, isTrue);
    expect(exam.tick(), isFalse); // stays submitted
  });

  test('finish with empties needs confirm, then submits', () {
    final exam = MockExam(_paper());
    expect(exam.finish(), isFalse);
    expect(exam.confirmSubmit, isTrue);
    expect(exam.submitted, isFalse);
    expect(exam.finish(), isTrue);
    expect(exam.submitted, isTrue);
  });

  test('finish complete submits immediately', () {
    final exam = MockExam(_paper());
    _answerAll(exam);
    expect(exam.finish(), isTrue);
    expect(exam.submitted, isTrue);
  });
}
