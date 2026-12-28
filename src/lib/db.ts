import mongoose, { Schema, type Model } from "mongoose";
// Seed JSON is imported lazily inside seedIfEmpty() only — normal request
// paths must not parse curriculum files just to open a DB connection
// (cold-start cost, 2026-12-27 dashboard speed fix).

/**
 * Database: MongoDB via Mongoose.
 *
 * - Production / shared dev: set MONGODB_URI to a MongoDB Atlas connection
 *   string (free M0 cluster is enough to start). User data persists there.
 * - Local zero-setup dev: if MONGODB_URI is not set, an in-memory MongoDB
 *   (mongodb-memory-server) is started automatically and seeded with the
 *   German + French content. Data resets when the server restarts — that is
 *   only for trying the app locally; use Atlas for real users.
 */

declare global {
  // eslint-disable-next-line no-var
  var __dmMongo: Promise<typeof mongoose> | undefined;
  // eslint-disable-next-line no-var
  var __dmDbInit: Promise<void> | undefined;
}

export async function connectDb(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!global.__dmMongo) {
    global.__dmMongo = (async () => {
      let uri = process.env.MONGODB_URI;
      if (!uri) {
        const { MongoMemoryServer } = await import("mongodb-memory-server");
        const mem = await MongoMemoryServer.create();
        uri = mem.getUri("deutsch-meister");
        console.log("[db] MONGODB_URI not set — using in-memory MongoDB (dev only, data resets on restart)");
      }
      // autoIndex off: Mongoose must not build/wait on indexes in the
      // request path. Indexes are built once per process in the
      // background below (existing production indexes already exist;
      // new ones appear shortly after the first cold start).
      await mongoose.connect(uri, {
        autoIndex: false,
        maxPoolSize: 5,
        minPoolSize: 1, // keep one socket warm between requests
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 10000,
        // Atlas SRV + IPv6-first DNS can stall cold connects for many
        // seconds on serverless; IPv4-only avoids that stall.
        family: 4,
      });
      if (!global.__dmDbInit) {
        // Index migration + fresh-DB seeding run ONCE per process in the
        // background — normal requests never wait for them (they added
        // seconds to every cold start). Seeding still happens for a
        // fresh DB; content itself is served from data files, so no
        // page depends on the seed having finished.
        global.__dmDbInit = (async () => {
          await migrateIndexes();
          await seedIfEmpty();
        })().catch((e) => {
          console.error("[db] background init failed", e);
          global.__dmDbInit = undefined; // retry on a later cold start
        });
      }
      return mongoose;
    })().catch((e) => {
      global.__dmMongo = undefined; // allow retry after a failed connect
      throw e;
    });
  }
  return global.__dmMongo;
}

/* ------------------------------- Schemas ------------------------------- */

/** Per-language stats: German and French progress never mix. */
const langStatsSchema = new Schema(
  {
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDay: { type: String, default: null }, // YYYY-MM-DD (UTC)
    streakFreezes: { type: Number, default: 2 }, // no streak punishment
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true }, // scrypt salt:hash
    // Account totals (both languages combined) — per-language truth is perLang.
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDay: { type: String, default: null }, // YYYY-MM-DD (UTC)
    streakFreezes: { type: Number, default: 2 },
    // The ONE main language, chosen after login: "de" | "fr". Switch only
    // via Settings → Learning. ("both" is legacy pre-2026-12-25, migrated
    // on read.) null = not chosen yet → asked once.
    languageChoice: { type: String, enum: ["de", "fr", "both", null], default: null },
    perLang: {
      de: { type: langStatsSchema, default: () => ({}) },
      fr: { type: langStatsSchema, default: () => ({}) },
    },
    targetLang: { type: String, enum: ["de", "fr"], default: "de" }, // legacy, kept in sync
    sessionMinutes: { type: Number, default: 15 }, // 5/15/30/60 anti-boredom sessions
    sessionVersion: { type: Number, default: 0 }, // bumped on password reset: old tokens die
    // Email verification: new accounts start false and cannot log in until
    // the emailed link is opened. No default on purpose — accounts created
    // before verification existed have no field and stay grandfathered.
    emailVerified: { type: Boolean },
  },
  { timestamps: true },
);

const vocabSchema = new Schema({
  language: { type: String, enum: ["de", "fr"], index: true },
  slug: String,
  word: String, // with article: "der Hund" / "le chien"
  english: String,
  example: String,
  level: { type: String, default: "A1" },
  theme: String,
});
vocabSchema.index({ language: 1, slug: 1 }, { unique: true });

const lessonSchema = new Schema({
  language: { type: String, enum: ["de", "fr"], index: true },
  slug: String,
  level: String,
  module: String,
  title: String,
  body: String,
  examples: { type: [Schema.Types.Mixed], default: [] },
  rules: { type: [String], default: [] },
});
lessonSchema.index({ language: 1, slug: 1 }, { unique: true });

const cardProgressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  vocabId: { type: Schema.Types.ObjectId, ref: "Vocabulary" },
  intervalDays: { type: Number, default: 0 },
  ease: { type: Number, default: 2.5 },
  reps: { type: Number, default: 0 },
  lapses: { type: Number, default: 0 },
  dueAt: { type: Date, default: Date.now },
  lastReviewedAt: Date,
});
cardProgressSchema.index({ userId: 1, vocabId: 1 }, { unique: true });

const lessonProgressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  lessonId: { type: Schema.Types.ObjectId, ref: "Lesson" }, // legacy seed lessons
  slug: { type: String, index: true }, // serial slug, e.g. de:u1:l3 — language-prefixed
  language: { type: String, enum: ["de", "fr"] },
  completedAt: { type: Date, default: Date.now },
});
// One completion per user per lesson slug. (The old {userId, lessonId} unique
// index broke slug-based progress: lessonId was absent, so only one lesson
// per user could ever be stored. migrateIndexes drops it in production.)
lessonProgressSchema.index({ userId: 1, slug: 1 }, { unique: true });

const quizResultSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    language: String,
    score: Number,
    total: Number,
  },
  { timestamps: true },
);
quizResultSchema.index({ userId: 1, language: 1, _id: -1 });

const itemProgressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  slug: { type: String, index: true }, // content slug, e.g. de:das-kaninchen
  language: String, level: String,
  stability: { type: Number, default: 0 }, difficulty: { type: Number, default: 5 },
  intervalDays: { type: Number, default: 0 },
  reps: { type: Number, default: 0 }, lapses: { type: Number, default: 0 },
  dueAt: { type: Date, default: Date.now }, lastReviewedAt: Date,
  firstSeenDay: String, // for daily new-card caps
});
itemProgressSchema.index({ userId: 1, slug: 1 }, { unique: true });
itemProgressSchema.index({ userId: 1, language: 1 });

const mistakeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  slug: String, language: String, prompt: String, expected: String, given: String,
  repaired: { type: Boolean, default: false },
  // Mistake-review rule (Dev, 2026-12-25): one tracked item per
  // user+language+itemKey. Legacy quiz/flashcard mistakes have no
  // itemKey and stay simple repair records. Logic: lib/mistake-review.ts.
  itemKey: String, // normalized targetText
  targetText: String, english: String,
  formUsed: String, // choice | order | type | listen | speak
  correctCount: { type: Number, default: 0 }, // correct reviews in later lessons
  mistakeCount: { type: Number, default: 0 },
  reviewDueLessonOrder: { type: Number, default: null }, // serial lesson index
  lastMistakeLessonOrder: Number,
  lastCorrectLessonOrder: Number,
  repeatSameForm: { type: Boolean, default: false }, // repeated mistake → same form once
  retired: { type: Boolean, default: false }, // 2 correct reviews → never again
  lessonSlug: String,
}, { timestamps: true });
// Partial: legacy mistakes without itemKey must not collide on null.
mistakeSchema.index({ userId: 1, language: 1, itemKey: 1 },
  { unique: true, partialFilterExpression: { itemKey: { $type: "string" } } });
mistakeSchema.index({ userId: 1, language: 1, repaired: 1 });

const activitySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  day: String, // YYYY-MM-DD (UTC)
  language: { type: String, enum: ["de", "fr", null], default: null }, // daily goal is per language
  xp: { type: Number, default: 0 },
});
activitySchema.index({ userId: 1, day: 1, language: 1 }, { unique: true });

export const User: Model<any> = mongoose.models.User || mongoose.model("User", userSchema);

const passwordResetSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  tokenHash: { type: String, required: true, unique: true, index: true }, // sha256 of raw token; raw only in email
  expiresAt: { type: Date, required: true },
  usedAt: { type: Date, default: null },
}, { timestamps: true });
export const PasswordReset: Model<any> =
  mongoose.models.PasswordReset || mongoose.model("PasswordReset", passwordResetSchema);
const emailVerificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  tokenHash: { type: String, required: true, unique: true, index: true }, // sha256; raw only in email
  expiresAt: { type: Date, required: true },
  usedAt: { type: Date, default: null },
}, { timestamps: true });
export const EmailVerification: Model<any> =
  mongoose.models.EmailVerification || mongoose.model("EmailVerification", emailVerificationSchema);
export const Vocabulary: Model<any> =
  mongoose.models.Vocabulary || mongoose.model("Vocabulary", vocabSchema);
export const Lesson: Model<any> = mongoose.models.Lesson || mongoose.model("Lesson", lessonSchema);
export const CardProgress: Model<any> =
  mongoose.models.CardProgress || mongoose.model("CardProgress", cardProgressSchema);
export const LessonProgress: Model<any> =
  mongoose.models.LessonProgress || mongoose.model("LessonProgress", lessonProgressSchema);
export const QuizResult: Model<any> =
  mongoose.models.QuizResult || mongoose.model("QuizResult", quizResultSchema);
export const ItemProgress: Model<any> =
  mongoose.models.ItemProgress || mongoose.model("ItemProgress", itemProgressSchema);
export const Mistake: Model<any> =
  mongoose.models.Mistake || mongoose.model("Mistake", mistakeSchema);
export const Activity: Model<any> =
  mongoose.models.Activity || mongoose.model("Activity", activitySchema);

/** In-progress lesson game (Dev, 2026-12-28): closing the app/site
 *  mid-lesson must resume at the exact question, never restart.
 *  One live session per user per activity slug, saved server-side so
 *  website and app resume the same place. Cleared on completion;
 *  a completed lesson itself can never be repeated. */
const lessonSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  slug: { type: String, index: true }, // activity slug, e.g. de:u1:l3:act:lesson
  language: String,
  roundIdx: { type: Number, default: 0 },
  score: { type: Number, default: 0 },
  skipped: { type: Number, default: 0 },
  scoredRounds: { type: [Number], default: [] },
  firstTry: { type: [Schema.Types.Mixed], default: [] }, // [[roundIdx, ok], ...] boss
}, { timestamps: true });
lessonSessionSchema.index({ userId: 1, slug: 1 }, { unique: true });
export const LessonSession: Model<any> =
  mongoose.models.LessonSession || mongoose.model("LessonSession", lessonSessionSchema);

/** One speaking-practice session + its end-of-session summary, saved to that
 *  language's own progress (German and French sessions never mix). */
const speakingSessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    language: { type: String, enum: ["de", "fr"] },
    level: String, // CEFR A1..C2 practised at
    mode: String, // free | scenario id | course-tutor scenario
    focus: String, // fluency | accuracy | shadowing
    turns: { type: Number, default: 0 },
    mistakes: { type: [String], default: [] },
    chunks: { type: [String], default: [] },
    canDo: String,
    nextStep: String,
    sessionKey: { type: String, index: true }, // client session id: XP dedupe
    xpAwarded: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const SpeakingSession: Model<any> =
  mongoose.models.SpeakingSession || mongoose.model("SpeakingSession", speakingSessionSchema);

/** Cached human-like neural TTS audio (official provider only, see
 *  /api/tts). Same sentence is never generated twice — saves free-tier
 *  quota. Keyed by sha256(lang + voice + rate + text). */
const ttsCacheSchema = new Schema(
  {
    hash: { type: String, required: true, unique: true, index: true },
    lang: String,
    voice: String,
    text: String,
    audio: Buffer, // mp3
    hits: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const TtsCache: Model<any> =
  mongoose.models.TtsCache || mongoose.model("TtsCache", ttsCacheSchema);

/** Spaced retention queue (deep course, Dev 2026-12-25): items from
 *  cleared lessons + mistakes come back after 1/3/7/14/30 days in a
 *  varied form. "Learned/mastered" only after the 30-day review passes.
 *  Quick 2-minute daily review — never a grind, never punishment. */
const spacedReviewSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    language: { type: String, enum: ["de", "fr"] },
    itemKey: String, targetText: String, english: String,
    unitNumber: { type: Number, default: 0 }, level: String,
    source: String, // lesson slug | mistake
    stage: { type: Number, default: 0 }, // index into [1,3,7,14,30] days
    dueAt: { type: Date, default: Date.now, index: true },
    formUsed: String,
    correctCount: { type: Number, default: 0 },
    mistakeCount: { type: Number, default: 0 },
    mastered: { type: Boolean, default: false },
    lastReviewedAt: Date,
  },
  { timestamps: true },
);
spacedReviewSchema.index({ userId: 1, language: 1, itemKey: 1 }, { unique: true });
spacedReviewSchema.index({ userId: 1, language: 1, mastered: 1, dueAt: 1 });
export const SpacedReview: Model<any> =
  mongoose.models.SpacedReview || mongoose.model("SpacedReview", spacedReviewSchema);

/* ------------------------------ Migration ------------------------------ */

/** Drop legacy unique indexes that mixed/blocked per-language progress, then
 *  build the current ones for every model (autoIndex is off, so this is the
 *  only index builder). Safe to run on every boot; missing indexes are
 *  ignored. Runs once per process, in the background, via connectDb. */
async function migrateIndexes() {
  const drops: [any, string][] = [
    [LessonProgress, "userId_1_lessonId_1"],
    [Activity, "userId_1_day_1"],
  ];
  await Promise.all(drops.map(async ([model, name]) => {
    try { await model.collection.dropIndex(name); console.log(`[db] dropped legacy index ${name}`); }
    catch { /* index absent — fine */ }
  }));
  const models = [User, Vocabulary, Lesson, CardProgress, LessonProgress,
    QuizResult, ItemProgress, Mistake, Activity, SpeakingSession, TtsCache, SpacedReview];
  const results = await Promise.allSettled(models.map((m) => m.createIndexes()));
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`[db] index build failed for ${models[i].modelName}`, r.reason);
  });
}

/* ------------------------------- Seeding ------------------------------- */

async function seedIfEmpty() {
  if ((await Vocabulary.estimatedDocumentCount()) > 0) return;
  const [{ default: germanVocab }, { default: frenchVocab },
    { default: germanLessons }, { default: frenchLessons }] = await Promise.all([
    import("@/data/german-vocabulary.json"),
    import("@/data/french-vocabulary.json"),
    import("@/data/german-lessons.json"),
    import("@/data/french-lessons.json"),
  ]);
  await Vocabulary.insertMany([
    ...(germanVocab as any[]).map((v) => ({
      language: "de", slug: v.id, word: v.german, english: v.english,
      example: v.example, level: v.level ?? "A1", theme: v.theme,
    })),
    ...(frenchVocab as any[]).map((v) => ({
      language: "fr", slug: v.id, word: v.french, english: v.english,
      example: v.example, level: v.level ?? "A1", theme: v.theme,
    })),
  ]);
  await Lesson.insertMany(
    [...(germanLessons as any[]), ...(frenchLessons as any[])].map((l) => ({
      language: l.language, slug: l.slug, level: l.level, module: l.module,
      title: l.title, body: l.body, examples: l.examples ?? [], rules: l.rules ?? [],
    })),
  );
  console.log("[db] Seeded German + French content");
}

/** Streak update on a stats object (account or one language). */
function applyStreak(stats: any, today: string) {
  if (stats.lastActiveDay === today) return;
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  if (stats.lastActiveDay === yesterday) stats.streak = (stats.streak ?? 0) + 1;
  else if (stats.lastActiveDay && (stats.streakFreezes ?? 0) > 0 && (stats.streak ?? 0) > 0) {
    stats.streakFreezes -= 1; stats.streak += 1; // freeze: a missed day never resets progress
  } else stats.streak = 1;
  stats.lastActiveDay = today;
}

/**
 * Award XP for studying `lang`: updates that language's own XP/streak/daily
 * activity AND the account totals. The other language is never touched, so
 * German and French run side by side without disturbing each other.
 */
export async function awardXp(userId: string, amount: number, lang?: "de" | "fr") {
  await connectDb();
  const today = new Date().toISOString().slice(0, 10);
  const user = await User.findById(userId);
  if (!user) return;
  applyStreak(user, today);
  user.xp = (user.xp ?? 0) + amount;
  if (lang) {
    if (!user.perLang) user.perLang = {};
    if (!user.perLang[lang]) user.perLang[lang] = {};
    const stats = user.perLang[lang];
    applyStreak(stats, today);
    stats.xp = (stats.xp ?? 0) + amount;
    user.markModified("perLang");
  }
  await user.save();
  await Activity.updateOne(
    { userId, day: today, language: lang ?? null },
    { $inc: { xp: amount } },
    { upsert: true },
  );
}
