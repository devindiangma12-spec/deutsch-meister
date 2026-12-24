# Deutsch Meister

A free German learning web app with English and Hinglish (Hindi in Roman script)
explanations, built for learners who think in Hindi and English.

No account and no server: everything runs in your browser, and your progress is
saved only in your browser's local storage.

## What's inside

Content counts below are the actual bundled data (the app also computes them at
runtime, so they can't drift from reality):

- **687 vocabulary flashcards** across A1–C2 and 40+ themes, each with an English
  meaning, a Hinglish meaning, and an example sentence
- **34 short lessons** (A1–C2) covering grammar and usage, with examples and
  common mistakes
- **14 curated quiz questions**, plus a 10-question vocabulary challenge generated
  from the flashcard deck
- **8 culture notes** on everyday life in Germany
- **5 German job-interview questions** with model answers
- An optional **30-question placement self-check** to pick a starting level
  (an estimate, not an official exam)

## How learning works

- **Spaced repetition:** grade each flashcard *Again / Hard / Good / Easy*. Cards
  you know return after longer gaps; cards you miss come back sooner. A word
  counts as "mastered" once its review interval reaches 21 days.
- **Daily goal & streak:** earn XP for real work — 2 XP per card review, 5 XP
  per correct quiz answer, 10 XP per finished lesson — and track it against a
  daily goal you choose.
- **Pronunciation:** tap the speaker icon to hear German words and sentences
  using your browser's built-in text-to-speech.
- **Your data is yours:** export your progress as JSON, import it on another
  device, or delete it entirely from Settings.

## Run it locally

Requires Node.js 18+.

```bash
git clone https://github.com/devindiangma12-spec/deutsch-meister.git
cd deutsch-meister
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

Production build:

```bash
npm run build     # outputs to dist/
npm run preview   # serve the production build locally
```

The build is a static site — `dist/` can be hosted on GitHub Pages, Netlify,
Vercel, or any static file host. No environment variables or backend needed.

## Project structure

```
src/
  App.jsx                  App shell and navigation
  components/              Dashboard, lessons, flashcards, quizzes, explore, settings
  lib/data.js              Loads and merges the bundled learning content
  lib/store.js             Progress state, XP, streak, spaced-repetition scheduling
  data/
    vocabulary.json        Flashcards (German, English, Hinglish, example, level, theme)
    lessons/               One JSON file per CEFR level (A1–C2)
    quizzes/               Curated quiz questions
    culture/               Culture notes
    interview/             Interview questions with model answers
    tests/                 Placement self-check questions
```

## Contributing content

Vocabulary entries live in `src/data/vocabulary.json`:

```json
{
  "id": "der-apfel",
  "german": "der Apfel",
  "english": "apple",
  "hinglish": "seb",
  "example": "Der Apfel ist rot und saftig.",
  "level": "A1",
  "theme": "Food & Beverages"
}
```

Keep example sentences correct and simple, include the article for nouns, and
add a Hinglish meaning where one exists.

## License

MIT
