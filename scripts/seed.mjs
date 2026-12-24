/**
 * Seed MongoDB Atlas (or any MongoDB) with German + French content.
 * Usage:  MONGODB_URI="mongodb+srv://..." npm run seed
 * Safe to re-run: upserts by (language, slug).
 * Note: local dev without MONGODB_URI auto-seeds an in-memory DB on start,
 * so this script is mainly for Atlas/production.
 */
import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Set MONGODB_URI first (Atlas connection string). Local dev auto-seeds in-memory MongoDB without it.");
  process.exit(1);
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "src", "data", f), "utf8"));

await mongoose.connect(uri);
const vocab = mongoose.connection.collection("vocabularies");
const lessons = mongoose.connection.collection("lessons");
await vocab.createIndex({ language: 1, slug: 1 }, { unique: true });
await lessons.createIndex({ language: 1, slug: 1 }, { unique: true });

const vocabDocs = [
  ...read("german-vocabulary.json").map((v) => ({
    language: "de", slug: v.id, word: v.german, english: v.english,
    example: v.example, level: v.level ?? "A1", theme: v.theme,
  })),
  ...read("french-vocabulary.json").map((v) => ({
    language: "fr", slug: v.id, word: v.french, english: v.english,
    example: v.example, level: v.level ?? "A1", theme: v.theme,
  })),
];
for (const d of vocabDocs) {
  await vocab.updateOne({ language: d.language, slug: d.slug }, { $set: d }, { upsert: true });
}
const lessonDocs = [...read("german-lessons.json"), ...read("french-lessons.json")];
for (const l of lessonDocs) {
  await lessons.updateOne(
    { language: l.language, slug: l.slug },
    { $set: { ...l, examples: l.examples ?? [], rules: l.rules ?? [] } },
    { upsert: true },
  );
}
console.log(`Seeded ${vocabDocs.length} vocabulary cards and ${lessonDocs.length} lessons into MongoDB.`);
await mongoose.disconnect();
