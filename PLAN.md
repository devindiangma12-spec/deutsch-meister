# DeuFra — Initial Plan

Demo-first, Duolingo-style app where clients register, learn German and
French, and track their level/progress. **Next.js + Tailwind frontend,
Next.js API routes backend, MongoDB for all user data.** No Supabase
(final decision by Dev).

## 1. Initial layout (pages / wireframe)

```
┌──────────────────────────────────────────────────────────────┐
│ Nav: DeuFra DE·FR | Translator Lessons Flashcards    │
│      Quiz | Log in / Start free   (or Dashboard / Log out)   │
├──────────────────────────────────────────────────────────────┤
│ /  LANDING                                                   │
│    Hero: "Learn German and French, one honest lesson…"       │
│    [Start learning free] [Try the translator]                │
│    Live counts from DB (687 DE cards · 132 FR · 40 lessons)  │
│    Feature cards ×6 · CTA band                               │
│                                                              │
│ /register · /login      centered card form                   │
│                                                              │
│ /dashboard  (protected)                                      │
│    Hallo, <name>!                                            │
│    ⭐ Level N  [progress bar]  X XP to next level            │
│    🎯 Daily goal  todayXp/50 XP [bar]                        │
│    [Total XP] [🔥 streak] [Cards due]                        │
│    🇩🇪 German card: CEFR estimate, % started, due, mastered, │
│       lessons done, [Review N due cards]                     │
│    🇫🇷 French card: same                                    │
│    Last 7 days activity · Recent quizzes                     │
│                                                              │
│ /translate  language selectors ⇄, textarea, result card      │
│             with honest coverage note + example chips        │
│                                                              │
│ /learn/flashcards?lang=de|fr                                 │
│    toggle DE/FR · progress line · big flip card · 🔊 speak   │
│    [Again][Hard][Good][Easy]  → schedules next review        │
│                                                              │
│ /learn/lessons   unit path: ① Unit header (x/y done, level)  │
│    lesson rows expand → explanation, rules, examples,        │
│    [Mark complete +20 XP] ✅ when done                       │
│                                                              │
│ /learn/quiz   DE/FR toggle → 10 MCQs → server-graded result  │
└──────────────────────────────────────────────────────────────┘
```

Design: clean light theme, magenta brand accent (#e20074), blue for French,
rounded cards, mobile-responsive. No fake stats — every number comes from
MongoDB.

## 2. Backend structure

```
src/
  app/
    page.tsx                 landing (server component, reads counts)
    login/ register/         auth pages
    dashboard/               protected progress dashboard
    translate/               translator UI
    learn/flashcards|lessons|quiz/
    api/                     ← backend (Next.js Route Handlers)
      auth/register|login|logout|me
      translate              dictionary translation (API-ready)
      flashcards/due|review  spaced repetition
      lessons                list + complete
      quiz                   generate + grade
      dashboard              aggregated progress
  components/  Nav, AuthForm, LangToggle
  lib/
    db.ts        Mongoose connection + all schemas + seeding + awardXp()
    auth.ts      scrypt password hashing + HMAC-signed session cookie
    translate.ts phrase book + dictionary pivot via English
    levels.ts    XP→level curve, daily goal, CEFR estimate
  data/          german/french vocabulary + lessons + phrases (seed source)
scripts/seed.mjs seed Atlas from src/data
```

Auth: email + password, scrypt hash, httpOnly signed session cookie
(30 days). No third-party auth service needed for the demo.

## 3. Data model (MongoDB collections)

| Collection | Key fields |
|---|---|
| `users` | name, email (unique), passwordHash, xp, streak, lastActiveDay |
| `vocabularies` | language de/fr, slug, word (with article), english, example, level, theme |
| `lessons` | language, slug, level, module (unit), title, body, examples[], rules[] |
| `cardprogresses` | userId, vocabId, intervalDays, ease, reps, lapses, dueAt |
| `lessonprogresses` | userId, lessonId, completedAt |
| `quizresults` | userId, language, score, total, createdAt |
| `activities` | userId, day, xp (daily goal + 7-day chart) |

Gamification (Duolingo-style): Level N starts at `100·(N−1)²` XP;
daily goal 50 XP; streak counts consecutive active days; flashcard review
+10 XP (Again +2), lesson +20 XP, quiz +5 XP/correct. Spaced repetition is
SM-2-style (Again/Hard/Good/Easy → growing intervals, mastered ≥ 21 days).

Translator honesty: built-in dictionary only (phrase book + all vocab,
German↔French pivots through English). Unknown words are reported, never
invented. `TRANSLATE_API_KEY` hook is ready for DeepL/Google in phase 2.

## 4. MongoDB vs Supabase (comparison for the record)

| | MongoDB (Atlas) ✅ chosen | Supabase |
|---|---|---|
| Database | Flexible JSON documents | Postgres (relational, SQL) |
| Auth | Build your own (done here: scrypt + cookie) | Built-in auth (email, OAuth, magic links) |
| Extras | Atlas Search, Charts | Storage, Realtime, Edge Functions |
| Free tier | M0 cluster, 512 MB | 500 MB DB, pauses when idle |
| Fit here | User progress = nested, evolving documents; one connection string; works anywhere | Easier if you want social login + file storage out of the box |

**Recommendation:** MongoDB is a good choice for this app and is what Dev
decided. Supabase's main advantage is built-in auth/storage; we already have
working auth, and progress data suits documents. If social login (Google)
or user file uploads become priorities later, Supabase (or NextAuth +
MongoDB) can be added without changing the learning features.

## 5. How to run

Local demo (zero setup, in-memory MongoDB auto-seeds):
`npm install && npm run dev` → http://localhost:3000

Real data: create free Atlas M0 cluster → set `MONGODB_URI` +
`SESSION_SECRET` in `.env.local` → `npm run seed` → `npm run dev`.
Full steps in README.

## 6. Roadmap

- **Phase 1 (this demo, done):** auth, dashboard (level/XP/streak/daily
  goal/progress %), flashcards + SRS, lesson unit path, quiz, translator,
  German content (687 cards/34 lessons), French starter (132 cards/6 lessons).
- **Phase 2:** Atlas production deploy on Vercel; real translation API
  (DeepL) via env key; expand French to A2/B1 (500+ cards, more units);
  password reset by email; Google login (NextAuth).
- **Phase 3:** speaking practice (speech recognition), listening exercises,
  leaderboards/friends, certificates, paid plans (Stripe), admin panel for
  adding content, mobile app (React Native reusing the same API).


## 7. Research implementation status (2026-12-24)

Implemented from the four-part DeuFra research (curriculum, sequential
materials/vocabulary, native real-life layer, zero-beginner audit):
Pre-A1 on-ramp + complete serial A1 (8 units × L1–L6) for both languages,
dual-track book/native content with register + exam-safe labels, 132 chunks
per language, French A1 vocabulary expanded 132 → 660 words, FSRS-style
scheduling with load caps, mistake repair, daily serial flow, can-do
portfolio, streak freezes, mixed exercise quiz (vocab MCQ, native-choice,
register, unit exercises), translator register labels.

A1+A2 complete 2026-12-25 (units 1–16/language, 102 lessons/language,
~1,300 A1+A2 words + 300 chunks per language). Remaining for B1–B2:
author units 17–32 per language in the same
locked sequence (vocab to ~3,900 productive + 1,500–2,000 receptive lemmas
per language), cliff-bridge lessons, graded readers/listening, exam mocks
(Goethe/DELF), pronunciation scoring, native audio review. Content data
files are structured so these slot in serially without engine changes.
