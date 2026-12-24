import mongoose, { Schema, type Model } from "mongoose";
import germanVocab from "@/data/german-vocabulary.json";
import frenchVocab from "@/data/french-vocabulary.json";
import germanLessons from "@/data/german-lessons.json";
import frenchLessons from "@/data/french-lessons.json";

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
      await mongoose.connect(uri);
      await seedIfEmpty();
      return mongoose;
    })();
  }
  return global.__dmMongo;
}

/* ------------------------------- Schemas ------------------------------- */

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true }, // scrypt salt:hash
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDay: { type: String, default: null }, // YYYY-MM-DD (UTC)
    targetLang: { type: String, enum: ["de", "fr"], default: "de" },
    sessionMinutes: { type: Number, default: 15 }, // 5/15/30/60 anti-boredom sessions
    streakFreezes: { type: Number, default: 2 }, // no streak punishment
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
  lessonId: { type: Schema.Types.ObjectId, ref: "Lesson" },
  slug: { type: String, index: true },
  completedAt: { type: Date, default: Date.now },
});
lessonProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

const quizResultSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    language: String,
    score: Number,
    total: Number,
  },
  { timestamps: true },
);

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

const mistakeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  slug: String, language: String, prompt: String, expected: String, given: String,
  repaired: { type: Boolean, default: false },
}, { timestamps: true });

const activitySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  day: String, // YYYY-MM-DD (UTC)
  xp: { type: Number, default: 0 },
});
activitySchema.index({ userId: 1, day: 1 }, { unique: true });

export const User: Model<any> = mongoose.models.User || mongoose.model("User", userSchema);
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

/* ------------------------------- Seeding ------------------------------- */

async function seedIfEmpty() {
  if ((await Vocabulary.estimatedDocumentCount()) > 0) return;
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

/** Award XP, update streak + daily activity. */
export async function awardXp(userId: string, amount: number) {
  await connectDb();
  const today = new Date().toISOString().slice(0, 10);
  const user = await User.findById(userId);
  if (!user) return;
  if (user.lastActiveDay !== today) {
    const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    if (user.lastActiveDay === yesterday) user.streak += 1;
    else if (user.lastActiveDay && (user.streakFreezes ?? 0) > 0 && user.streak > 0) {
      user.streakFreezes -= 1; user.streak += 1; // freeze: a missed day never resets progress
    } else user.streak = 1;
    user.lastActiveDay = today;
  }
  user.xp += amount;
  await user.save();
  await Activity.updateOne(
    { userId, day: today },
    { $inc: { xp: amount } },
    { upsert: true },
  );
}
