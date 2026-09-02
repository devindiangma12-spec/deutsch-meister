import fs from 'fs'
import path from 'path'

const vocabFile = './src/data/vocabulary/all-vocabulary.json'
const lessonsDir = './src/data/lessons'
const quizzesFile = './src/data/quizzes/all-quizzes.json'

// Expanded vocabulary for A2-C2
const expandedVocabulary = {
  A2: [
    {
      theme: 'Present Perfect',
      words: [
        { german: 'fahren → bin gefahren', english: 'to drive → have driven', hinglish: 'chalna → chala hoon' },
        { german: 'essen → habe gegessen', english: 'to eat → have eaten', hinglish: 'khana → khaya hoon' },
        { german: 'trinken → habe getrunken', english: 'to drink → have drunk', hinglish: 'peena → piya hoon' },
        { german: 'schreiben → habe geschrieben', english: 'to write → have written', hinglish: 'likhna → likha hoon' },
        { german: 'singen → habe gesungen', english: 'to sing → have sung', hinglish: 'gana → gaya hoon' },
      ]
    },
    {
      theme: 'Comparisons',
      words: [
        { german: 'gut → besser → der beste', english: 'good → better → the best', hinglish: 'achha → behtar → sabse achha' },
        { german: 'schön → schöner → der schönste', english: 'beautiful → more beautiful → most beautiful', hinglish: 'sundar → zyada sundar → sabse sundar' },
        { german: 'schnell → schneller → der schnellste', english: 'fast → faster → fastest', hinglish: 'tez → zyada tez → sabse tez' },
      ]
    }
  ],
  B1: [
    {
      theme: 'Subjunctive Mood (Konjunktiv II)',
      words: [
        { german: 'hätte', english: 'would have', hinglish: 'hota to' },
        { german: 'wäre', english: 'would be', hinglish: 'hota' },
        { german: 'könnte', english: 'could', hinglish: 'kar sakta' },
        { german: 'sollte', english: 'should', hinglish: 'chahiye' },
      ]
    },
    {
      theme: 'Abstract Concepts',
      words: [
        { german: 'die Hoffnung', english: 'hope', hinglish: 'asha' },
        { german: 'der Traum', english: 'dream', hinglish: 'sapna' },
        { german: 'die Angst', english: 'fear', hinglish: 'dar' },
        { german: 'die Liebe', english: 'love', hinglish: 'pyaar' },
      ]
    }
  ],
  B2: [
    {
      theme: 'Formal Expression',
      words: [
        { german: 'meines Erachtens', english: 'in my opinion', hinglish: 'mere khyal mein' },
        { german: 'diesbezüglich', english: 'regarding this', hinglish: 'is baat mein' },
        { german: 'letztendlich', english: 'ultimately', hinglish: 'akhir mein' },
      ]
    },
    {
      theme: 'Complex Structures',
      words: [
        { german: 'zwar...aber', english: 'it is true that...but', hinglish: 'bilkul... par' },
        { german: 'einerseits...andererseits', english: 'on one hand...on the other hand', hinglish: 'ek taraf... dusri taraf' },
      ]
    }
  ],
  C1: [
    {
      theme: 'Nuanced Expression',
      words: [
        { german: 'gegebenenfalls', english: 'if necessary', hinglish: 'zaroorat padne par' },
        { german: 'fraglos', english: 'undoubtedly', hinglish: 'shak ke baghair' },
      ]
    }
  ],
  C2: [
    {
      theme: 'Literary & Academic',
      words: [
        { german: 'immerhin', english: 'after all', hinglish: 'akhir' },
        { german: 'nichtsdestotrotz', english: 'nevertheless', hinglish: 'phir bhi' },
      ]
    }
  ]
}

// Comprehensive lesson modules for each level
const lessonModules = {
  A2: {
    level: 'A2',
    modules: [
      {
        id: 'a2-past-tense',
        title: 'Past Tense (Präteritum & Perfekt)',
        type: 'grammar',
        lessons: [
          {
            id: 'a2-perfekt-haben',
            title: 'Perfekt with Haben',
            german: 'Ich habe das Buch gelesen.',
            english: 'I have read the book.',
            hinglish: 'Maine kitaab padh li.'
          },
          {
            id: 'a2-perfekt-sein',
            title: 'Perfekt with Sein',
            german: 'Ich bin nach Berlin gefahren.',
            english: 'I went to Berlin.',
            hinglish: 'Main Berlin gaya.'
          }
        ]
      },
      {
        id: 'a2-comparatives',
        title: 'Comparatives and Superlatives',
        type: 'grammar',
        lessons: [
          {
            id: 'a2-comparative-adj',
            title: 'Comparative Adjectives',
            german: 'Dieser Film ist besser als jener.',
            english: 'This film is better than that one.',
            hinglish: 'Yeh film uss se behtar hai.'
          }
        ]
      }
    ]
  },
  B1: {
    level: 'B1',
    modules: [
      {
        id: 'b1-subjunctive',
        title: 'Subjunctive Mood (Konjunktiv II)',
        type: 'grammar'
      },
      {
        id: 'b1-passive-voice',
        title: 'Passive Voice',
        type: 'grammar'
      }
    ]
  },
  B2: {
    level: 'B2',
    modules: [
      {
        id: 'b2-subjunctive-i',
        title: 'Subjunctive I (Konjunktiv I) - Reported Speech',
        type: 'grammar'
      },
      {
        id: 'b2-complex-sentences',
        title: 'Complex Sentence Structures',
        type: 'grammar'
      }
    ]
  },
  C1: {
    level: 'C1',
    modules: [
      {
        id: 'c1-formal-style',
        title: 'Formal Written German',
        type: 'writing'
      },
      {
        id: 'c1-nuances',
        title: 'Subtle Nuances of Meaning',
        type: 'vocabulary'
      }
    ]
  },
  C2: {
    level: 'C2',
    modules: [
      {
        id: 'c2-literature',
        title: 'German Literature and Culture',
        type: 'culture'
      },
      {
        id: 'c2-idioms',
        title: 'Idioms and Expressions',
        type: 'vocabulary'
      }
    ]
  }
}

// Quiz questions for each level
const quizQuestions = {
  A2: [
    { german: 'Was _____ du gestern gemacht?', english: 'What did you do yesterday?', options: ['hast', 'bin', 'hattest', 'wirst'], correct: 0 },
    { german: 'Berlin ist _____ als München.', english: 'Berlin is bigger than Munich.', options: ['großer', 'größer', 'am größten', 'groß'], correct: 1 },
  ],
  B1: [
    { german: 'Wenn ich Zeit _____, würde ich reisen.', english: 'If I had time, I would travel.', options: ['hätte', 'habe', 'hatte', 'hatt'], correct: 0 },
  ],
  B2: [
    { german: 'Der Bericht _____ , dass die Zahlen gestiegen sind.', english: 'The report states that the numbers have increased.', options: ['sagt', 'besagt', 'berichtet', 'behauptet'], correct: 1 },
  ],
  C1: [
    { german: 'Die _____ seiner Aussage war bemerkenswert.', english: 'The nuance of his statement was remarkable.', options: ['Aussage', 'Nuance', 'Feinheit', 'Bedeutung'], correct: 2 },
  ],
  C2: [
    { german: 'Der Autor _____ auf das Thema mit großer Subtilität ein.', english: 'The author approaches the topic with great subtlety.', options: ['tritt', 'geht', 'betritt', 'nähert'], correct: 3 },
  ]
}

function generateContent() {
  console.log('📚 Generating comprehensive A2-C2 content...\n')

  // Create lesson files for each level
  Object.entries(lessonModules).forEach(([level, data]) => {
    const filePath = path.join(lessonsDir, `${level.toLowerCase()}-lessons.json`)
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
    console.log(`✅ Created ${level} lessons: ${filePath}`)
  })

  // Expand vocabulary file
  const existingVocab = JSON.parse(fs.readFileSync(vocabFile, 'utf8'))
  
  // Add vocabulary for each level
  Object.entries(expandedVocabulary).forEach(([level, themes]) => {
    themes.forEach(theme => {
      existingVocab.vocabulary.push({
        level,
        theme: theme.theme,
        words: theme.words
      })
    })
  })

  fs.writeFileSync(vocabFile, JSON.stringify(existingVocab, null, 2))
  console.log(`✅ Expanded vocabulary file with A2-C2 content`)

  // Expand quizzes
  const existingQuizzes = JSON.parse(fs.readFileSync(quizzesFile, 'utf8'))
  Object.entries(quizQuestions).forEach(([level, questions]) => {
    if (!existingQuizzes.quizzes) existingQuizzes.quizzes = {}
    existingQuizzes.quizzes[level] = questions
  })

  fs.writeFileSync(quizzesFile, JSON.stringify(existingQuizzes, null, 2))
  console.log(`✅ Expanded quizzes with A2-C2 questions`)

  console.log('\n🎉 Content generation complete!')
  console.log('   - A2 lessons: Grammar focus (past tense, comparatives)')
  console.log('   - B1 lessons: Complex structures (subjunctive, passive)')
  console.log('   - B2 lessons: Advanced grammar and formal style')
  console.log('   - C1 lessons: Nuanced expression and writing')
  console.log('   - C2 lessons: Literature and advanced idioms')
}

generateContent()
