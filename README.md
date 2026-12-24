# DeutschMeister — Learn German & French

A Duolingo-style learning web app for **German 🇩🇪 and French 🇫🇷**:
register/login, spaced-repetition flashcards, structured lessons (unit path),
quizzes, a German ↔ French ↔ English translator, and a dashboard with
**XP, level, streak, daily goal and progress %** — all user data saved in
**MongoDB**.

**Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS (frontend)
· Next.js API routes (backend) · MongoDB via Mongoose (database).

Content: 687 German vocabulary cards + 34 German lessons (A1–C2, reused from
the original DeutschMeister content), 132 French starter cards + 6 French
lessons, 28-phrase German/French/English phrase book. All counts shown in the
UI are computed live from the database — no inflated claims.

See **[PLAN.md](PLAN.md)** for the initial layout, backend structure, data
model, MongoDB vs Supabase comparison, and roadmap.

## Run locally (zero setup)

```bash
npm install
npm run dev
# open http://localhost:3000
```

No database setup needed for a first look: if `MONGODB_URI` is not set, an
in-memory MongoDB starts automatically and seeds itself with the German +
French content. ⚠️ That data (including registered users) resets when the
server restarts — it is for demo/local trial only.

## Run with real MongoDB (MongoDB Atlas, free)

1. Create a free account at <https://www.mongodb.com/atlas>, create a free
   **M0 cluster**.
2. In Atlas: *Database Access* → add a database user (username + password).
   *Network Access* → allow your IP (or `0.0.0.0/0` for demo/Vercel).
3. *Connect → Drivers* → copy the connection string, e.g.
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/deutsch-meister?retryWrites=true&w=majority`
4. Create `.env.local` (see `.env.example`):
   ```bash
   MONGODB_URI=mongodb+srv://...
   SESSION_SECRET=<long random string>
   ```
5. Seed the content once, then run:
   ```bash
   MONGODB_URI="mongodb+srv://..." npm run seed
   npm run dev
   ```
   (The app also auto-seeds an empty database on first start.)

Now registered users, XP, streaks and card progress persist in MongoDB.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Production | MongoDB Atlas connection string. Unset = in-memory demo DB. |
| `SESSION_SECRET` | Production | Signs session cookies. Use a long random string. |
| `TRANSLATE_API_KEY` / `TRANSLATE_API_URL` | Optional | Plug in DeepL/Google Translate later (see `src/lib/translate.ts`). |

## Pages

| Route | What it is |
|---|---|
| `/` | Landing page (live content counts from DB) |
| `/register`, `/login` | Auth |
| `/dashboard` | Level, XP, streak, daily goal, per-language progress %, due reviews |
| `/translate` | German ↔ French ↔ English dictionary translator |
| `/learn/flashcards?lang=de\|fr` | Spaced-repetition flashcards + pronunciation |
| `/learn/lessons` | Unit path of lessons with completion tracking |
| `/learn/quiz` | Multiple-choice quiz, server-graded |

## API routes (backend)

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/api/auth/register` | POST | – | Create account (scrypt-hashed password), set session cookie |
| `/api/auth/login` | POST | – | Log in |
| `/api/auth/logout` | POST | – | Log out |
| `/api/auth/me` | GET | cookie | Current user |
| `/api/translate` | POST | – | `{text, from, to}` dictionary translation |
| `/api/flashcards/due?lang=&limit=` | GET | ✅ | Due reviews + new cards |
| `/api/flashcards/review` | POST | ✅ | Grade a card (0–3), reschedule, +XP |
| `/api/lessons?lang=` | GET | optional | Lessons + completion flags |
| `/api/lessons` | POST | ✅ | Mark lesson complete (+20 XP once) |
| `/api/quiz?lang=&count=` | GET | ✅ | Generated questions (answers not sent) |
| `/api/quiz` | POST | ✅ | Grade answers, save result, +XP |
| `/api/dashboard` | GET | ✅ | Level/XP/streak/daily goal/progress |

## Database schema (MongoDB collections)

`users` (name, email unique, passwordHash, xp, streak, lastActiveDay) ·
`vocabularies` (language, slug, word, english, example, level, theme) ·
`lessons` (language, slug, level, module=unit, title, body, examples, rules) ·
`cardprogresses` (userId, vocabId, intervalDays, ease, reps, lapses, dueAt) ·
`lessonprogresses` (userId, lessonId, completedAt) ·
`quizresults` (userId, language, score, total) ·
`activities` (userId, day, xp). Schemas: `src/lib/db.ts`.

## Deployment (Vercel + Atlas)

1. Push to GitHub, import the repo in Vercel.
2. Set env vars `MONGODB_URI` (Atlas; allow `0.0.0.0/0` in Network Access)
   and `SESSION_SECRET`.
3. Deploy. Run `npm run seed` once against Atlas (or let first request
   auto-seed).

## Scripts

`npm run dev` · `npm run build` · `npm run start` · `npm run seed`
