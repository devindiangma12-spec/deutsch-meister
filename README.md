# DeuFra — Learn German & French

A Duolingo-style learning web app for **German 🇩🇪 and French 🇫🇷**:
register/login, spaced-repetition flashcards, structured lessons (unit path),
quizzes, a German ↔ French ↔ English translator, and a dashboard with
**XP, level, streak, daily goal and progress %** — all user data saved in
**MongoDB**.

**Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS (frontend)
· Next.js API routes (backend) · MongoDB via Mongoose (database).

**Design system v2 (2026-12-25, full redesign):** Baloo 2 display +
Nunito body type (OFL, Google Fonts stylesheet with system fallbacks), white + light-blue canvas with red/light-blue glows (Dev's colours: red, white, light blue — Duolingo-app-inspired clean theme), gradient
display headlines, eyebrow pills, stat tiles, chunky tactile buttons
(primary/bleu/gold/ghost), layered soft cards, chips. **All UI text is
English** — headings, buttons, menu, instructions, errors, summaries,
activity and speaking-page labels. German/French appears only as learning
content, always with the English translation beside it (`.target` /
`.gloss`); Pip's spoken conversation stays same-language German/French.
**UI (2026-12-25):** Pip 🦊, DeuFra's own animated fox mascot (original
SVG/CSS, no external assets) — idle bob/blink/tail-wag, tap reactions with
speech bubbles in English, celebrates lesson/quiz completion
(confetti-lite), encourages on mistakes, guards the streak on the dashboard.
Lesson path is a serial winding column of circular nodes (S-curve, dotted
route line, progress ring per node, unit colour banners, bouncing START on
the current node, grey locked nodes ahead) — Duolingo-inspired pattern,
DeuFra's own palette/mascot/iconography, not a copy. Chunky tactile buttons,
animated progress bars, micro-animations; `prefers-reduced-motion` respected.
The menu is a clean professional grouped sheet (avatar chip + animated
burger → Learn / Practice / Account, icon tiles, subtitles, active states).
**Fun activities (2026-12-25):** EVERY lesson circle contains its own 24-question mixed activity (speaking, listening, word arranging, matching, choosing, typing) generated only from that lesson's taught material — 150 lessons × 24 = 3,600 questions per language — plus 50 activity nodes per language woven into
the ramp (2 Pre-A1 + 2 per unit × 24 units, after lessons 3 and 6) — matching
pairs, tap-the-article race, listen & choose, sentence builder, odd-one-out,
dialogue completion, memory flip, speed round, word building, picture choice.
Each uses only material taught by that point, opens with a trick/loophole tip
(e.g. German endings -ung/-heit/-keit are always *die*, -chen always *das*;
French -tion/-té almost always *la*), gives instant feedback with Pip
reactions, and awards +10 XP once.

**Child-simple lessons (2026-12-25):** lessons teach line by line in a
fixed 4-step journey (👀 Look → 👂 Listen → 🗣️ Say it → 🎮 Play) — one
sentence/word per big card with translation and a big 🔊 button, dialogue
as chat bubbles one line at a time, grammar as "The easy rule" in short
lines. Every activity/quiz question states one clear job in simple
English ("Make this sentence: …" with the English meaning shown big),
big tap targets, a 🆘 Help me step-by-step hint, and feedback that always
shows ✅/❌, what you made, the correct sentence (spoken + written), its
meaning, and Try again. Quiz is one question at a time. No timers, no
punishment — built to teach children the simplest way.

**Lesson pages + pass gate (2026-12-25):** tapping a circle on the ramp
opens the lesson on its **own page** (`/learn/lesson/[slug]`, bonus games
at `/learn/activity/[id]`) — full line-by-line lesson with its
24-question activity inside that page, back button returns to the ramp
at the same circle. **Pass rule:** a wrong answer has no Next button —
it must be retried until correct; the lesson clears only when every
question ends right, and only then does the next circle unlock (locked
lessons show a locked screen, no peeking/skipping). Enforced in the UI
and server-side (`POST /api/lessons` checks serial order, cleared game,
and activity score === total).

**Deep course (2026-12-25):** 6 lessons/unit alone were too thin — a
fast child could click through A1+A2 in days with retention untested.
Now every unit = 6 core lessons (L1–L6) + 6 SHORT practice lessons
(L7–L12, ~5 min each: 🎧 dictation detective, 🗣️ speaking mission,
📖 reading adventure, ✍️ writing workshop, 🔀 mix-and-match combos,
👑 mastery game — own fun task + 24-question game only, never the unit
text repeated) + 👑 Unit Boss test (20 mixed questions from the unit +
earlier units, first-try scoring, pass 80% to unlock the next unit;
fail = quick repair round + retry with different questions, no
punishment). Every level ends with a 🏆 Level Boss (30 questions, 80%
to unlock the next level); Pre-A1 has a 15-question Start Boss.
**Totals per language: 637 circles = 582 lessons (Pre-A1 6 + 96/level
A1–C2) + 55 boss tests.** Spaced retention: 3 items per cleared lesson
+ every mistake enter a 1/3/7/14/30-day review queue (varied form each
time, max 8/day ≈ 2 minutes, offered first on the dashboard at
`/learn/review`); "truly learned/mastered" only after the 30-day
review passes. Mastery % per unit/level (lessons 60% + boss 20% +
spaced-mastered 20%) on dashboard/progress/admin. Pacing shown honestly
(remaining circles ≈ days at 1 short lesson/day, no pressure).
Existing progress migrates safely: core slugs unchanged, completed
lessons stay completed, new practice/boss circles insert after core.
Guardrail (Dev): deepening must never feel lengthy or boring — short
lessons, game/story/mission variety, boss = game not exam, quick
review, no grind, no punishment, progress always visible.

**Unit-wise lesson path (2026-12-25):** all 637 circles/language are
divided **level → unit** instead of one long ramp: LEVEL header sections
(Pre-A1 🌱 Start here, A1 👋 First steps … C2 🏆 Mastery; label, x/48
lessons — Pre-A1 x/6 — progress bar, ✅/▶/🔒 state), inside each level
its 8 UNIT sections (Pre-A1 = start unit; Units 1–48). Each unit banner
shows "Unit N", title, level chip, can-do, x/6 lessons + 🎮 bonus games
with progress bar and state (✅ done / ▶ you are here, red-ringed /
🔒 locked grey but visible); the unit's 6 S-curve lesson circles + 2
bonus games (after lessons 3 and 6) live inside its section, pass-gate
locks and START bubble unchanged. Sticky quick-nav chip bar
(Pre-A1 A1 A2 B1 B2 C1 C2 with x/total + "▶ My unit" jump); the page
opens scrolled to the current unit unless a `#lesson-…`/`#unit-N`/
`#level-x` hash is present (back-from-lesson still lands on the same
circle). Off-screen unit sections use `content-visibility` so 637
lessons stay fast. `serialLessons` gained additive `unitNumber`
(0 = Pre-A1, 1–48), `unitTitle`, `unitIndex` (slugs unchanged);
`/api/dashboard` additively returns per-language `units[]`, `levels[]`,
`currentUnit` (and unit fields on `nextLesson`/`canDos`). Dashboard and
`/learn/progress` show a current-unit card (Unit N, title, x/6, next
lesson) plus a per-level unit-tile grid (done/current/locked) linking
to `/learn/lessons#unit-N` / `#level-x` anchors; Progress can-dos are
grouped by level with unit links.

**Weak-list fixes (2026-12-25):** Dashboard is the one home screen
(XP/streak/Continue + Today's step-by-step flow folded in; old
`/learn/today` redirects there). `/learn/progress` is now only the
can-do portfolio ("What you learned" — things you can do now, no
duplicate stats). Guests also pick **one** main language (saved on the
device; explicit Change via the same picker) — no side-by-side toggle
anywhere. Flashcards and quiz are gated to lessons already reached in
the main language (serial share, same rule as lesson activities): no
lesson finished = "Finish your first lesson first", A2/B1+ material
never appears early. Every German noun card shows its plural
(`src/data/german-plurals.json`, 844/844 nouns; "—" = no plural in
normal use). French world news verified live on production 2026-12-25
(all four feeds fresh); hex HTML entities in headlines are decoded.

## Course design (research-based, implemented 2026-12-24)

Taught through **English**. Flow: the landing page is **pre-login only** —
after login the learner goes straight to their own dashboard (first time:
a one-time choice of the **one main language** — German or French; no
"Both", no side-by-side, no background language, no top-corner switcher).
To learn another language, switch in **Menu → Settings → Learning**; that
becomes the main language. Progress (lessons, resume point, XP, streak,
daily goal, cards, mistakes, can-do) is saved separately per language, so
switching back resumes exactly. Every login continues the main language
where it was left (prominent **Continue** button to the exact next lesson).
Future languages join via `AVAILABLE_LANGUAGES` in `src/lib/choice.ts` and
appear in Settings → Learning automatically. Legacy "both" accounts migrate
to their most recently active language. Serial path, nothing tested before it is taught:

- **Pre-A1 on-ramp** (6 micro-lessons per language): sounds/trap letters,
  gender as part of the noun, du/Sie · tu/vous, typing umlauts/accents,
  plain-English grammar primer, how to study and speak aloud.
- **A1 complete** (8 units × 6 lesson roles L1–L6 = 48 lessons per language):
  identity → family → home/routine → food/shopping → city/transport →
  leisure/weather/time → health → A1 review/mock. Continuing story cast,
  can-do goal per unit, real-life mission, 12-step lesson structure.
- **A2 complete** (units 9–16 × 6 roles = 48 more lessons per language,
  102 lessons/language total): German Perfekt → past modals → dative →
  two-way prepositions → adjective endings/comparative → weil/dass/wenn →
  reflexive verbs → Goethe-A2-style mock; French passé composé →
  imparfait → futur → object pronouns → y/en + imperative →
  comparative/qui-que → reflexive + connectors → DELF-A2-style mock.
- **B1 complete** (units 17–24 × 6 roles = 48 more lessons per language,
  150 lessons/language total; Dev, 2026-12-25): German past narration
  (Perfekt/Präteritum, als/wenn) → Nebensätze + indirect questions →
  Relativsätze + Genitiv → Passiv + prepositions/da-words → Konjunktiv II
  + zu-Infinitiv → adjective endings (full) + comparison → Futur/plans +
  connectors → B1 review/Goethe-B1-style mock (modular 60/100 per module);
  French passé composé/imparfait/plus-que-parfait → futur simple →
  conditionnel → subjonctif → qui/que/dont/où → double pronouns →
  passive/reported speech/gérondif → comparatif/superlatif + DELF-B1-style
  mock (4×25, 50/100, min 5/25). Topics: work, health, housing, travel
  problems, opinions/media, environment, services/complaints, money,
  education/future. Cliff bridges for DE cases/adjective endings/verb-final
  and FR past tenses/pronouns/subjunctive. Designed toward CEFR B1 can-dos;
  no exam-pass or native-fluency guarantee is claimed.
- **Dual-track native layer**: book/exam form + how natives really talk,
  with register label (formal/neutral/casual/slang) and exam-safe flag.
  900 real-life chunks per language (132 A1 + 168 A2 + 150 each B1–C2; particles/
  fillers, café, shopping, transport, phone, texting, opinions, complaints
  — slang is recognise-first).
- **FSRS-style scheduling** (90% target retention) replacing SM-2, daily
  new-card load caps (A1 ≤8, A2 ≤10, B1 ≤12, B2 ≤15), review backlog cap,
  mistake-repair loop, serial daily flow (revision → mistake repair → new
  lesson → input → speaking → wrap-up), can-do portfolio, 5/15/30/60-minute
  sessions, streak freezes (a missed day never resets progress).
- **B2 + C1 + C2 complete** (units 25–48 × 6 roles = 144 more lessons
  per language, 294 lessons/language total; Dev, 2026-12-25): German B2
  Passiv all tenses, Konjunktiv II past, Konjunktiv I intro, Nominalstil,
  Partizipialattribute, connectors, Wortbildung → C1 Konjunktiv I full,
  Nominalisierung, Partizipialkonstruktionen, Funktionsverbgefüge,
  Modalpartikeln, register, cohesion, idioms → C2 style, irony/humour,
  dialect recognition, Fachsprache (work/law/science), literary language,
  negotiation/debate. French B2 subjonctif passé, conditionnel passé,
  si+plus-que-parfait, discours indirect passé, nominalisation, logical
  connectors, le/y/en nuance → C1 literary subjunctive + passé simple
  recognition, style soutenu, argumentation, implicite, registers, idioms
  → C2 stylistic nuance, humour/irony, argot/verlan recognition, legal/
  academic language, literature, fine debate/negotiation. Timed mocks
  A1–C2 both languages (Goethe modular 60/100 per module from B1; DELF B2
  and DALF C1/C2 4×25, 50/100, min 5/25), labelled non-official. Designed
  toward CEFR B2/C1/C2 can-dos; no exam-pass or native guarantee claimed.
  Guided time honestly: B2 cumulative ≈450–650 h, C1 ≈700–1,000 h,
  C2 ≈1,000–1,400 h including daily revision/input/output.
- **Honest content counts** (2026-12-25, full path): German 7,920 cards
  (7,020 words: A1 662, A2 640, B1 1,185, B2 1,475, C1 1,530, C2 1,528 —
  incl. original receptive words — + 900 chunks) and French 7,736 cards
  (6,836 words: A1 660, A2 652, B1 1,100, B2 1,408, C1 1,515, C2 1,501 +
  900 chunks); 637 circles per language (582 lessons: Pre-A1 6 + 96 per level A1–C2, + 55 boss tests),
  98 bonus activities/language, reading 95/language, timed A1–C2 mocks
  both languages. **Pre-A1 to C2 complete for both languages.** Caveat:
  B2–C2 vocabulary examples are varied frame-generated (unique strings,
  ~90 context frames), and C1/C2 lists include compound academic/
  professional collocations, not only single lemmas.
- **Menu after login**: Dashboard (with Today's flow) · What you learned (can-do portfolio) · Reading (level-wise jokes, stories, fun
  facts with English help) · **World news** (the world's trending/top
  stories — not Germany/France domestic news — presented in the learning
  language: tagesschau "Ausland" + DW top stories for German, France 24 /
  RFI / Le Monde / franceinfo "Monde" sections for French; merged,
  de-duplicated, newest first, hourly cache, English glosses; if feeds are
  unreachable, clearly-labelled seeded starter headlines, never fake-live) ·
  **Speaking practice = a voice call with Pip** (not a chat): Pip sits large
  in the centre (listening ears/waveform, thinking, speaking with animated
  mouth), one big mic button below — press-and-hold to talk, release to send,
  slide up or tap the lock for hands-free listening. Pip speaks replies aloud
  in a German/French voice with a subtitle line; corrections are spoken gently
  + a small card; suggested replies are tappable chips that speak; transcript
  history is collapsible and typing is only a fallback toggle. Advanced AI
  tutor — free conversation + role-play at the learner's AUTO course level
  (no manual A1–C2 picker, Dev 2026-12-25: speaking follows lesson
  progress, A1 lessons = A1 speaking, shifting up automatically;
  server derives the level, guests start Pre-A1/A1), a human-like native friend:
  short turns, one
  question at a time, react first then gently correct, particles/fillers and
  everyday chunks scaled to level, fluency/accuracy/shadowing focus,
  pronunciation tips, new-chunk notes, suggested replies, end-of-session
  summary saved per language. Speech recognition always listens in the
  target language (`de-DE`/`fr-FR`, never English), the learner sees what
  was heard and what the tutor understood, and garbled transcripts are read
  as the intended German/French — never mocked, never a forced repeat.
  Fixed language rule: same language in, understood and answered in that
  same language — no English translation/explanation layer in speaking
  practice; corrections and summary are in the target language, simply.
  Teaching happens inside the conversation like a live human: when the
  learner is stuck or asks "how do I say…?" in any language, the tutor
  gives the German/French sentence, lets them say it, and continues the
  conversation in that language.
  Honest note: the model is **prompt-configured, not weight-trained** — the
  persona/pedagogy lives in `src/lib/speaking.ts`. It runs via any
  OpenAI-compatible API configured with `AI_API_KEY`/`AI_API_BASE_URL`/
  `AI_MODEL` server-side env vars, e.g. Groq free tier (default model
  chain in `src/lib/ai.ts`, shared with the AI translator:
  `openai/gpt-oss-120b` → `openai/gpt-oss-20b` → `qwen/qwen3.8-27b`;
  reasoning output is stripped, never shown), and goes live the
  moment the key is set; until then the rule-based course tutor runs as
  fallback and the page labels which is active — no fake AI).
- Content is served from versioned data files (`src/data/`); MongoDB stores
  users and slug-keyed progress, so production content always matches code.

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
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/deufra?retryWrites=true&w=majority`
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
| `ADMIN_EMAIL` | Optional | The one account allowed into `/admin`. Defaults to Dev's account email (`src/lib/admin-email.ts`); set it in Vercel to change admin without a code change. |
| `TRANSLATE_API_KEY` / `TRANSLATE_API_URL` | Optional | Plug in DeepL/Google Translate later (see `src/lib/translate.ts`). |

## Pages

| Route | What it is |
|---|---|
| `/` | Landing page, **pre-login only** (logged-in → dashboard / language choice) |
| `/choose-language` | One-time choice of the one main language after first login |
| `/settings` | Account + Learning — the only place to switch the main language |
| `/register`, `/login` | Auth |
| `/dashboard` | Own ID: main-language Continue, XP, streak, daily goal, Today's step-by-step flow |
| `/learn/progress` | What you learned: can-do portfolio only (no duplicate stats) |
| `/learn/reading` | Jokes / stories / fun facts by level + live world trending news |
| `/learn/speaking` | Speaking voice call with Pip at auto course level (no level picker): hold-to-talk mic + lock, Pip speaks aloud (TTS de/fr), human-like AI tutor (with `AI_API_KEY`) + course-tutor fallback, fluency/accuracy/shadowing, session summary |
| `/api/activities` | GET | — | 34 fun activities/language for the path (2/unit + 2 Pre-A1), completion flags; +10 XP via `/api/lessons` POST |
| `/translate` | German ↔ French ↔ English dictionary translator |
| `/learn/flashcards?lang=de\|fr` | Spaced-repetition flashcards + pronunciation |
| `/learn/lessons` | Unit-wise path: level sections (Pre-A1–C2) → unit sections (1–48) → S-curve circles; sticky level chips + ▶ My unit; tapping a circle opens the lesson page |
| `/learn/lesson/[slug]` | One lesson on its own page + 24-question game; pass gate unlocks next |
| `/learn/activity/[id]` | One bonus fun activity on its own page (same pass gate) |
| `/learn/today` | Redirects to `/dashboard` (Today's flow lives there) |
| `/learn/quiz` | Multiple-choice quiz, server-graded |
| `/admin` | **Admin only** — users, signups, DE/FR split, level distribution, per-user level/unit/lessons/XP/streak/last active. Guest → login, non-admin → access denied |

## API routes (backend)

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/api/auth/register` | POST | – | Create account (scrypt-hashed password), set session cookie |
| `/api/auth/login` | POST | – | Log in |
| `/api/auth/logout` | POST | – | Log out |
| `/api/auth/me` | GET | cookie | Current user |
| `/api/translate` | POST | – | `{text, from, to}` dictionary translation |
| `/api/flashcards/due?lang=&limit=` | GET | ✅ | Due reviews + new cards from reached lessons only (locked until first lesson) |
| `/api/flashcards/review` | POST | ✅ | Grade a card (0–3), reschedule, +XP |
| `/api/lessons?lang=` | GET | optional | Lessons + completion flags |
| `/api/lessons` | POST | ✅ | Clear lesson/activity (+20/+10 XP once); pass gate: serial order + game cleared + score === total |
| `/api/quiz?lang=&count=` | GET | ✅ | Questions from reached lessons only (locked until first lesson); formative, answers included for instant feedback, re-graded on POST |
| `/api/quiz` | POST | ✅ | Grade answers, save result, +XP |
| `/api/dashboard` | GET | ✅ | Main language + its progress/Continue (per-language data kept separate) |
| `/api/profile/language-choice` | POST | ✅ | Set the one main language (de/fr) — used by choose-language + Settings → Learning |
| `/api/reading?lang=&type=&level=` | GET | ✅ | Jokes/stories/facts |
| `/api/news?lang=` | GET | ✅ | Live WORLD trending news in de/fr (world-section RSS, hourly cache, seeded fallback labelled) |
| `/api/speaking/complete` | POST | ✅ | Speaking completion +15 XP (that language), saves session summary |
| `/api/speaking/chat` | GET/POST | ✅ | AI tutor status / AI conversation at auto course level + summary (503 until `AI_API_KEY` set) |
| `/api/admin/users` | GET | 🔐 admin | All-users overview (same data as `/admin`); 403 for guest + normal user; never returns password hashes/session data |

## Database schema (MongoDB collections)

`users` (name, email unique, passwordHash, languageChoice de/fr/both,
perLang {de,fr} xp/streak/lastActiveDay/streakFreezes, account xp/streak) ·
`vocabularies` (language, slug, word, english, example, level, theme) ·
`lessons` (language, slug, level, module=unit, title, body, examples, rules) ·
`cardprogresses` (userId, vocabId, intervalDays, ease, reps, lapses, dueAt) ·
`lessonprogresses` (userId, slug, language, completedAt) ·
`quizresults` (userId, language, score, total) ·
`activities` (userId, day, language, xp) — daily goal per language. Schemas: `src/lib/db.ts`.

## Deployment (Vercel + Atlas)

1. Push to GitHub, import the repo in Vercel.
2. Set env vars `MONGODB_URI` (Atlas; allow `0.0.0.0/0` in Network Access)
   and `SESSION_SECRET`.
3. Deploy. Run `npm run seed` once against Atlas (or let first request
   auto-seed).

## Scripts

`npm run dev` · `npm run build` · `npm run start` · `npm run seed`

**Nine weak items + mistake review (2026-12-25):** translator now shows
📖 Dictionary and 🤖 AI translation (full sentences, server-side Groq via
`AI_API_KEY`, honest fallback, no XP) side by side; reading expanded to
39 items/language (Pre-A1/A1/A2 jokes/stories/facts, glosses + listen);
full timed non-official A1/A2 mock papers (`/learn/mock`, listening TTS /
reading / writing / speaking, Goethe-style 60/100, DELF-style 50/100 with
min 5/25 per section, result + review); every lesson role has its own
distinct task card (dialogue / grammar detective / rotated listening /
type-it / mission writing / review clinic); B1/B2 structure ready and
labelled "coming next" (no B1 data yet, estimate capped at A2); speaking
turns show friendly pronunciation stars (shadowing word-match, free-talk
gentle stars — a guess, not an exam mark); TTS picks the most natural
de-DE/fr-FR browser voice with a Slow/Normal toggle (still computer voice,
not native human audio); menu simplified for children (Learn / More /
Account). Mistake-review rule: a mistake repeats in that lesson (pass
gate), then returns as up to 3 ⭐ Review rounds in later lessons in a
varied form (choice/order/type/listen/speak rotation, total stays 24);
two correct reviews in later lessons retire it; repeating the mistake
re-queues the same form once; correct-first-time items are never drilled
again — teaching keeps moving forward.

**Small-weakness fixes (2026-12-25):** audio is still computer
text-to-speech, not native human recordings — but every sentence now has a
🐢 slow-replay button next to 🔊 (lesson lines/dialogue/examples, activity
listening + feedback, flashcards, quiz answers, reading, translator; mock
exams keep exam conditions), and the menu offers a computer-voice picker
when the browser provides more than one de/fr voice (saved choice overrides
the automatic most-natural ranking; labelled "not a real person").
Frame-generated B1–C2 vocabulary examples (both languages) were diversified
with `scripts/improve-vocab-examples.py`: ~8,900 examples regenerated from
large per-word-class frame pools with correct article/case/gender forms,
hand-written unique examples kept, ids/words/English glosses unchanged,
0 duplicate example strings per file, most-repeated sentence skeleton down
from 25–57× to ≤8× per file (German B1 was already hand-varied, untouched).
Stale "A1–B1" landing/menu labels corrected to A1–C2; internal-link audit
clean.

**Admin page (2026-12-25):** `/admin` is only for the admin account
(`ADMIN_EMAIL` env, fallback Dev's email in `src/lib/admin-email.ts`).
Enforcement is server-side in `src/lib/admin.ts` (`requireAdmin()`):
the page redirects guests to `/login` and shows access-denied to
logged-in non-admins before reading any data; `GET /api/admin/users`
returns 403 for both. The menu shows an Admin link only when
`/api/auth/me` reports `isAdmin` (cosmetic — the server re-checks).
Shows stat tiles (total users, new today/7 days, active 7 days,
🇩🇪/🇫🇷 split, total lessons completed), signups per day for the last
14 days (IST), users by current level (Pre-A1–C2), and a searchable,
sortable user table (name, email, joined, main language, level + unit
reached via `serialLessons` unitNumber/level, lessons done x/637 with boss/mastery/review stats,
DE/FR split, XP, streak, last active). Password hashes and session
data are never selected or returned. To open it: log in with the admin
account, then Menu → Admin (or go to `/admin`).

**Human-like voice, safely (2026-12-25):** Dev's rule — voice source must
be totally safe and legal: no scraped/unofficial TTS endpoints (the
unofficial Edge read-aloud endpoint and Google Translate TTS endpoint were
checked and REJECTED as ToS-violating scraping), no stolen keys, no voice
clones. Groq's official TTS (Canopy Orpheus, on Dev's own Groq account)
was also checked: English + Arabic voices only, no German/French, so it
cannot voice this app. Chosen official provider: **Microsoft Azure AI
Speech** neural voices (de-DE-KatjaNeural, fr-FR-DeniseNeural) via
`/api/tts`, using Dev's own Azure key in Vercel env vars
(`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` — see `.env.example`; never put
the key in chat or code). Licence/terms: official Azure API under
Microsoft's terms on Dev's own subscription; free F0 tier = 0.5M neural
characters/month, then Neural $15/1M characters (Microsoft pricing page,
checked 2026-12-25). Generated audio is cached in MongoDB
(hash of lang+voice+rate+text) + immutable HTTP cache, so the same
sentence is never generated/billed twice; per-IP generation rate limit.
**Until Dev creates the free Azure Speech resource and adds the two env
vars, `/api/tts` returns 501 and every 🔊 uses the browser's most natural
neural voice** (ranked Natural/Neural > Google > Microsoft > known native
names) with humanised sentence-by-sentence delivery and natural pauses —
no breakage, online or offline. Menu voice picker defaults to
"✨ Human-like neural voice (online)"; device voices remain selectable.
Honest label everywhere: AI voice, not a recording of a real person.
Other official options priced for Dev's decision (2026-12-25):
Google Cloud TTS — WaveNet free 4M chars/month then $4/1M, Neural2 free
1M then $16/1M (billing account required); ElevenLabs — free 10k
credits/month but NO commercial licence on free, Starter $6/month;
Azure F0 above is the recommended free + commercial-safe route.
