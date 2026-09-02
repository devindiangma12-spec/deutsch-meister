import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const sourcePath = path.join(__dirname, 'src/data/vocabulary/complete-teaching-vocabulary-5k.json')
const outputPath = path.join(__dirname, 'src/data/vocabulary/complete-teaching-vocabulary-8k.json')
const targetCardsPerWord = 24

const sentenceTemplates = [
  (word, example) => example,
  (word) => `Ich lerne heute das Wort „${word}“.`,
  (word) => `Kannst du einen Satz mit „${word}“ bilden?`,
  (word) => `Bitte sprich das Wort „${word}“ deutlich aus.`,
  (word) => `Wir wiederholen „${word}“ im Unterricht.`,
  (word) => `Ich schreibe „${word}“ in mein Vokabelheft.`,
  (word) => `Heute übe ich die Bedeutung von „${word}“.`,
  (word) => `Hör gut zu, wenn jemand „${word}“ sagt.`,
  (word) => `Wie benutzt man „${word}“ im Alltag?`,
  (word) => `Ich erkenne „${word}“ jetzt in einem deutschen Text.`,
  (word) => `Wir sprechen gemeinsam über das Wort „${word}“.`,
  (word) => `Schreibe bitte eine Frage mit „${word}“.`,
  (word) => `Lies den Ausdruck „${word}“ noch einmal laut.`,
  (word) => `Ich verbinde „${word}“ mit einem Bild.`,
  (word) => `Am Abend wiederhole ich „${word}“ noch einmal.`,
  (word) => `Im Gespräch möchte ich „${word}“ richtig verwenden.`,
  (word) => `Meine Lernkarte zeigt das Wort „${word}“.`,
  (word) => `Ich frage meine Lernpartnerin nach „${word}“.`,
  (word) => `Wir markieren „${word}“ als neues Lernwort.`,
  (word) => `Heute teste ich mich selbst mit „${word}“.`,
  (word) => `Ich höre einen Beispielsatz mit „${word}“.`,
  (word) => `Notiere die deutsche Schreibweise von „${word}“.`,
  (word) => `Morgen möchte ich „${word}“ sicher erinnern.`,
  (word) => `Am Ende der Übung kann ich „${word}“ erklären.`,
]

const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'))
const sourceWords = source.vocabulary.flatMap((group) =>
  group.words.map((word) => ({
    ...word,
    level: group.level === 'B2+' ? 'B2' : group.level,
    theme: group.theme,
  }))
)

const vocabulary = sourceWords.flatMap((word, wordIndex) =>
  sentenceTemplates.map((template, sentenceIndex) => ({
    level: word.level,
    theme: word.theme,
    wordId: `${word.level}-${wordIndex + 1}`,
    sentenceId: `${word.level}-${wordIndex + 1}-${sentenceIndex + 1}`,
    german: word.german,
    english: word.english,
    hinglish: word.hinglish,
    example: template(word.german, word.example),
    sourceExample: word.example,
    wordType: word.wordType || 'other',
    difficulty: word.difficulty || 1,
  }))
)

const groupedVocabulary = Object.values(vocabulary.reduce((groups, card) => {
  const key = `${card.level}-${card.theme}`
  if (!groups[key]) {
    groups[key] = {
      level: card.level,
      theme: card.theme,
      wordCount: 0,
      words: [],
    }
  }
  groups[key].words.push(card)
  groups[key].wordCount += 1
  return groups
}, {}))

const output = {
  metadata: {
    title: 'Deutsch Meister 8,000+ German Word and Sentence Practice Cards',
    description: 'Every source vocabulary word is paired with 24 sentence-focused practice cards across CEFR levels A1-C2.',
    version: '4.0.0',
    generatedDate: new Date().toISOString(),
    totalCards: vocabulary.length,
    uniqueWords: sourceWords.length,
    sentencesPerWord: targetCardsPerWord,
    cefrLevels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  },
  statistics: {
    totalCards: vocabulary.length,
    uniqueWords: sourceWords.length,
    cardsByLevel: vocabulary.reduce((counts, card) => {
      counts[card.level] = (counts[card.level] || 0) + 1
      return counts
    }, {}),
  },
  vocabulary: groupedVocabulary,
}

fs.writeFileSync(outputPath, JSON.stringify(output, null, 2))
console.log(`Generated ${vocabulary.length} learning cards from ${sourceWords.length} words.`)
console.log(`Saved to ${path.relative(__dirname, outputPath)}`)
