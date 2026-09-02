import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'src/data');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// ===================== A2 LESSONS - COMPREHENSIVE =====================
const a2Lessons = {
  "level": "A2",
  "modules": [
    {
      "id": "a2-past-tense",
      "title": "Past Tense (Präteritum & Perfekt)",
      "type": "grammar",
      "lessons": [
        {
          "id": "a2-perfekt-haben",
          "title": "Perfekt with Haben (Helper verb)",
          "explanation": "Perfekt is used for recent past events. Structure: haben + past participle",
          "rules": [
            "Use HABEN for most verbs",
            "Past participle: ge + verb stem + t/en",
            "Word order: Subject + haben + object + past participle"
          ],
          "examples": [
            { "german": "Ich habe das Buch gelesen.", "english": "I have read the book.", "hinglish": "Maine kitaab padh li." },
            { "german": "Du hast Kaffee getrunken.", "english": "You have drunk coffee.", "hinglish": "Tune chai pi li." },
            { "german": "Er hat die Arbeit gemacht.", "english": "He has done the work.", "hinglish": "Us ne kaam kar diya." },
            { "german": "Sie haben Hausaufgaben getan.", "english": "They have done homework.", "hinglish": "Un hone homework kar di." }
          ],
          "commonVerbs": ["spielen (played)", "machen (made)", "kaufen (bought)", "trinken (drunk)", "essen (eaten)"],
          "practice": "Translate to German: I have written a letter, We have watched TV, She has cooked dinner"
        },
        {
          "id": "a2-perfekt-sein",
          "title": "Perfekt with Sein (Movement/Change)",
          "explanation": "Use SEIN for movement verbs and verbs of change. Structure: sein + past participle",
          "rules": [
            "Use SEIN for movement (gehen, fahren, fliegen)",
            "Use SEIN for change of state (werden, aufwachen)",
            "Common: gehen→gegangen, fahren→gefahren, fliegen→geflogen"
          ],
          "examples": [
            { "german": "Ich bin nach Berlin gefahren.", "english": "I have gone/driven to Berlin.", "hinglish": "Main Berlin gaya." },
            { "german": "Sie ist aufgestanden.", "english": "She has gotten up.", "hinglish": "Wo uthi." },
            { "german": "Wir sind spazieren gegangen.", "english": "We have gone for a walk.", "hinglish": "Ham walk ke liye gaye." },
            { "german": "Er ist schnell gelaufen.", "english": "He has run quickly.", "hinglish": "Wo jaldi daud gaya." }
          ],
          "commonVerbs": ["gehen (went)", "fahren (drove)", "fliegen (flew)", "laufen (ran)", "aufstehen (got up)"],
          "practice": "Translate: I have traveled, They have run, She has flown to Munich"
        },
        {
          "id": "a2-präteritum-regular",
          "title": "Präteritum - Regular Verbs (Simple Past)",
          "explanation": "Präteritum for storytelling and written narratives. Regular verbs: stem + te + ending",
          "rules": [
            "Add -te + ending to verb stem",
            "Regular: mach + te + n = machten",
            "Used in stories, reports, formal writing"
          ],
          "examples": [
            { "german": "Ich machte Hausaufgaben.", "english": "I did homework.", "hinglish": "Maine homework kiya." },
            { "german": "Sie kaufte ein Kleid.", "english": "She bought a dress.", "hinglish": "Us ne ek frock kharid li." },
            { "german": "Wir spielten Fußball.", "english": "We played football.", "hinglish": "Ham football khele." }
          ],
          "conjugation": "ich machte, du machtest, er/sie/es machte, wir machten, ihr machtet, sie machten",
          "practice": "Conjugate: spielen, trinken, arbeiten in Präteritum"
        }
      ]
    },
    {
      "id": "a2-comparatives",
      "title": "Comparatives & Superlatives (Vergleiche)",
      "type": "grammar",
      "lessons": [
        {
          "id": "a2-comparative-form",
          "title": "Comparative Adjectives",
          "explanation": "Compare two things: adjective + -er + als",
          "rules": [
            "Add -er to adjective: groß → größer",
            "Use 'als' (than) in comparison",
            "Adjective ending changes with noun gender"
          ],
          "examples": [
            { "german": "Dieser Film ist besser als jener.", "english": "This film is better than that one.", "hinglish": "Yeh film uss se behtar hai." },
            { "german": "München ist größer als Bamberg.", "english": "Munich is bigger than Bamberg.", "hinglish": "Munich Bamberg se bada hai." },
            { "german": "Tee ist billiger als Kaffee.", "english": "Tea is cheaper than coffee.", "hinglish": "Chai coffee se sasta hai." },
            { "german": "Dein Auto ist schneller als meins.", "english": "Your car is faster than mine.", "hinglish": "Teri car meri se tez hai." }
          ],
          "commonAdjectives": [
            "groß (big) → größer",
            "klein (small) → kleiner",
            "schnell (fast) → schneller",
            "langsam (slow) → langsamer",
            "schön (beautiful) → schöner",
            "hässlich (ugly) → hässlicher"
          ]
        },
        {
          "id": "a2-superlative-form",
          "title": "Superlative Adjectives",
          "explanation": "Describe the highest degree: am + adjective + -sten",
          "rules": [
            "Use 'am' + adjective + -sten (in phrase)",
            "Or 'der/die/das' + -ste + noun",
            "Superlative is the highest form"
          ],
          "examples": [
            { "german": "Der Everest ist der höchste Berg.", "english": "Mount Everest is the highest mountain.", "hinglish": "Everest sabse uncha parbat hai." },
            { "german": "Das ist die beste Lösung.", "english": "That is the best solution.", "hinglish": "Yeh sabse acha hal hai." },
            { "german": "Im Sommer ist das Wetter am schönsten.", "english": "In summer the weather is the most beautiful.", "hinglish": "Garmi me mausam sabse accha hota hai." }
          ]
        }
      ]
    },
    {
      "id": "a2-dative-case",
      "title": "Dative Case (Wem? / To Whom?)",
      "type": "grammar",
      "lessons": [
        {
          "id": "a2-dative-basics",
          "title": "Dative Case Introduction",
          "explanation": "Dative answers 'Wem?' (To whom?). Indirect object case.",
          "rules": [
            "Der → dem, Die → der, Das → dem",
            "Ein → einem, Eine → einer, Ein → einem",
            "Used with: geben, zeigen, helfen, danken, gefallen"
          ],
          "examples": [
            { "german": "Ich gebe dem Kind ein Buch.", "english": "I give the child a book.", "hinglish": "Main bacche ko kitaab deta hoon." },
            { "german": "Sie hilft der Mutter.", "english": "She helps the mother.", "hinglish": "Wo maa ko madad karti hai." },
            { "german": "Danke dem Lehrer!", "english": "Thank the teacher!", "hinglish": "Shikshak ko shukriya!" }
          ]
        }
      ]
    },
    {
      "id": "a2-modal-verbs",
      "title": "Modal Verbs (können, müssen, wollen, sollen, mögen, dürfen)",
      "type": "grammar",
      "lessons": [
        {
          "id": "a2-können-müssen",
          "title": "Können & Müssen",
          "explanation": "können = can, müssen = must. Structure: modal + infinitive",
          "rules": [
            "Conjugate modal verb + infinitive at end",
            "Können = ability/permission",
            "Müssen = obligation/necessity"
          ],
          "examples": [
            { "german": "Ich kann Deutsch sprechen.", "english": "I can speak German.", "hinglish": "Main German bol sakta hoon." },
            { "german": "Ich muss arbeiten.", "english": "I must work.", "hinglish": "Mujhe kaam karna padta hai." },
            { "german": "Kannst du mir helfen?", "english": "Can you help me?", "hinglish": "Kya tu meri madad kar sakta hai?" },
            { "german": "Du musst pünktlich sein.", "english": "You must be on time.", "hinglish": "Tujhe time par hona padta hai." }
          ]
        }
      ]
    }
  ]
};

// ===================== B1 LESSONS - COMPREHENSIVE =====================
const b1Lessons = {
  "level": "B1",
  "modules": [
    {
      "id": "b1-subjunctive-mood",
      "title": "Subjunctive Mood (Konjunktiv)",
      "type": "grammar",
      "lessons": [
        {
          "id": "b1-konjunktiv-i-indirect",
          "title": "Konjunktiv I - Indirect Speech",
          "explanation": "Report what someone said without direct quotes. Shows distance/opinion.",
          "rules": [
            "Use for reported speech/indirect discourse",
            "Form: stem + -e, -est, -e, -en, -et, -en",
            "Shows that this is reported, not direct quote"
          ],
          "examples": [
            { "german": "Er sagte, er sei krank.", "english": "He said (that) he is/was ill.", "hinglish": "Usne kaha ki woh bimar hai." },
            { "german": "Sie behauptete, sie habe das Geld nicht gestohlen.", "english": "She claimed she hadn't stolen the money.", "hinglish": "Us ne kaaha ki usne paisa nahi chura." },
            { "german": "Der Arzt meinte, die Patientin müsse sich ausruhen.", "english": "The doctor said the patient must rest.", "hinglish": "Daktar ne kaha ki patient ko aaram karna chahiye." }
          ]
        },
        {
          "id": "b1-konjunktiv-ii-wishes",
          "title": "Konjunktiv II - Wishes & Hypotheticals",
          "explanation": "Express wishes, dreams, polite requests, and hypothetical situations.",
          "rules": [
            "Form: past stem + -e, -est, -e, -en, -et, -en",
            "würde + infinitive is common alternative",
            "Shows distance from reality"
          ],
          "examples": [
            { "german": "Wenn ich Geld hätte, würde ich reisen.", "english": "If I had money, I would travel.", "hinglish": "Agar mere paas paise hote, to main ghoomta." },
            { "german": "Ich wünschte, ich könnte fliegen.", "english": "I wish I could fly.", "hinglish": "Main chahta hoon ki main ud sakta." },
            { "german": "Würde dich bitte helfen?", "english": "Would you please help me?", "hinglish": "Kya tum meri madad kar sakte ho?" }
          ]
        }
      ]
    },
    {
      "id": "b1-passive-voice",
      "title": "Passive Voice (Passiv)",
      "type": "grammar",
      "lessons": [
        {
          "id": "b1-passive-formation",
          "title": "Passive Voice Formation",
          "explanation": "Focus on action, not the doer. Structure: werden + past participle",
          "rules": [
            "werden + past participle",
            "Agent introduced with 'von' (by)",
            "Tense changes: werden conjugates, participle stays same"
          ],
          "examples": [
            { "german": "Das Haus wird renoviert.", "english": "The house is being renovated.", "hinglish": "Ghar renovate ho raha hai." },
            { "german": "Der Brief wurde geschrieben.", "english": "The letter was written.", "hinglish": "Letter likha gaya tha." },
            { "german": "Das Projekt wird von unserem Team durchgeführt.", "english": "The project is being carried out by our team.", "hinglish": "Project hamare team se kiya ja raha hai." }
          ]
        }
      ]
    },
    {
      "id": "b1-relative-clauses",
      "title": "Relative Clauses (Relativsätze)",
      "type": "grammar",
      "lessons": [
        {
          "id": "b1-relative-pronouns",
          "title": "Relative Pronouns",
          "explanation": "Connect sentences using der, die, das, welcher, etc.",
          "rules": [
            "Relative pronoun matches antecedent gender/number",
            "Case depends on function in subordinate clause",
            "Subordinate clause has verb at end"
          ],
          "examples": [
            { "german": "Der Mann, der hier wohnt, ist mein Freund.", "english": "The man who lives here is my friend.", "hinglish": "Jo aadmi yahan rehta hai wo mera dost hai." },
            { "german": "Das Buch, das ich las, war interessant.", "english": "The book that I read was interesting.", "hinglish": "Jo kitaab maine padhi wo dilchasp thi." },
            { "german": "Die Frau, der ich half, dankte mir.", "english": "The woman whom I helped thanked me.", "hinglish": "Jis aurhat ko maine madad di, usne shukranya kaha." }
          ]
        }
      ]
    }
  ]
};

// ===================== B2 LESSONS - COMPREHENSIVE =====================
const b2Lessons = {
  "level": "B2",
  "modules": [
    {
      "id": "b2-subjunctive-i-advanced",
      "title": "Advanced Subjunctive I (Konjunktiv I Erweitert)",
      "type": "grammar",
      "lessons": [
        {
          "id": "b2-indirect-discourse-advanced",
          "title": "Indirect Discourse (Advanced)",
          "explanation": "Complex reported speech in journalistic and academic contexts.",
          "rules": [
            "Used extensively in newspapers, academic writing",
            "Maintains Konjunktiv I even in subordinate clauses",
            "Shows author maintains distance from claim"
          ],
          "examples": [
            { "german": "Der Politiker behauptete, dass er sich für den Klimawandel einsetze.", "english": "The politician claimed that he is committed to fighting climate change.", "hinglish": "Neta ne kaaha ki woh climate change ke liye kaam kar rahe hain." },
            { "german": "Nach Angaben der Zeitung seien die Zahlen falsch.", "english": "According to the newspaper, the figures are allegedly wrong.", "hinglish": "Akhbar ke anusar, ank galat hain." }
          ]
        }
      ]
    },
    {
      "id": "b2-complex-sentences",
      "title": "Complex Sentence Structures (Komplexe Sätze)",
      "type": "grammar",
      "lessons": [
        {
          "id": "b2-multiple-clauses",
          "title": "Multiple Subordinate Clauses",
          "explanation": "Combine multiple clauses for sophisticated expression.",
          "rules": [
            "Main clause + multiple subordinate clauses possible",
            "Each subordinate clause has own verb at end",
            "Maintain clause order and case agreement"
          ],
          "examples": [
            { "german": "Obwohl er wusste, dass es regnen würde, fuhr er los, um seinen Freund zu besuchen.", "english": "Although he knew it would rain, he left to visit his friend.", "hinglish": "Barish hone ke bawjud bhi wo apne dost se milne nikal gaya." },
            { "german": "Der Student, dessen Vater Ingenieur ist und der gerade die Schule absolviert hat, hat eine Stelle bekommen.", "english": "The student whose father is an engineer and who just graduated got a position.", "hinglish": "Woh student jo engineering padhai karte the, ko naukri mil gayi." }
          ]
        }
      ]
    }
  ]
};

// ===================== C1 LESSONS =====================
const c1Lessons = {
  "level": "C1",
  "modules": [
    {
      "id": "c1-formal-writing",
      "title": "Formal Writing & Academic German (Formales Schreiben)",
      "type": "grammar",
      "lessons": [
        {
          "id": "c1-academic-register",
          "title": "Academic Register & Professional Discourse",
          "explanation": "Use sophisticated structures for academic and professional writing.",
          "rules": [
            "Passive voice common for objectivity",
            "Nominalization of verbs (das Schreiben = writing)",
            "Advanced clause subordination"
          ],
          "examples": [
            { "german": "Die Durchführung des Projekts ist unter Berücksichtigung aller relevanten Faktoren zu erfolgen.", "english": "The implementation of the project is to be conducted taking into account all relevant factors.", "hinglish": "Project ko sab important batein sooch kar kiya jana chahiye." },
            { "german": "Es ist unbestritten, dass die Globalisierung einen enormen Einfluss auf die Wirtschaft ausgeübt hat.", "english": "It is undisputed that globalization has had an enormous impact on the economy.", "hinglish": "Ye sabit hai ki globalization ne economy par bahut asar dala hai." }
          ]
        }
      ]
    },
    {
      "id": "c1-nuances",
      "title": "Nuanced Expression & Subtlety (Feinheiten der Sprache)",
      "type": "grammar",
      "lessons": [
        {
          "id": "c1-distinctions",
          "title": "Fine Distinctions and Connotations",
          "explanation": "Understand subtle differences in meaning and usage.",
          "rules": [
            "Distinguish between similar words (z.B. bereits vs. schon)",
            "Understand connotations and emotional undertones",
            "Use modal particles for precise meaning (doch, mal, eben, gar)"
          ],
          "examples": [
            { "german": "Er ist nicht ganz untalentiert. (He is not entirely without talent - subtle understatement)", "english": "He is not entirely without talent.", "hinglish": "Wo bilkul nikamma nahi hai." },
            { "german": "Das ist ja doch interessant! (That IS interesting - emphasizing surprise)", "english": "That is indeed interesting!", "hinglish": "Woh to dil-chasps hai!" }
          ]
        }
      ]
    }
  ]
};

// ===================== C2 LESSONS =====================
const c2Lessons = {
  "level": "C2",
  "modules": [
    {
      "id": "c2-literature",
      "title": "Literary German & Cultural Mastery (Literarisches Deutsch)",
      "type": "grammar",
      "lessons": [
        {
          "id": "c2-literary-styles",
          "title": "Literary Styles and Devices",
          "explanation": "Master various literary techniques and stylistic approaches.",
          "rules": [
            "Understand metaphor, symbolism, allegory in German literature",
            "Recognize archaic and poetic language",
            "Appreciate subtlety in German authors' writing"
          ],
          "examples": [
            { "german": "\"Der Abend sendet goldne Glut\" (The evening sends golden glow - Hölderlin)", "english": "Poetic personification of evening", "hinglish": "Sham ko alag se samjh se likhna" },
            { "german": "Kafkas surreale Beschreibungen in 'Die Verwandlung'", "english": "Kafka's surreal descriptions in 'The Metamorphosis'", "hinglish": "Kafka ka ajeeb andaaz likne ka" }
          ]
        }
      ]
    },
    {
      "id": "c2-idioms",
      "title": "Advanced Idioms & Expressions (Idiomatisches Deutsch)",
      "type": "grammar",
      "lessons": [
        {
          "id": "c2-advanced-idioms",
          "title": "Mastery of Complex Idioms",
          "explanation": "Native-level command of idiomatic expressions and proverbs.",
          "rules": [
            "Understand cultural context of idioms",
            "Know when and how to use idioms appropriately",
            "Recognize regional variations"
          ],
          "examples": [
            { "german": "Das ist mir Schnee von gestern. (That's old news - literally 'snow from yesterday')", "english": "That's old news for me.", "hinglish": "Woh mujhe puraani baat lag rahi hai." },
            { "german": "Den Nagel auf den Kopf treffen. (To hit the nail on the head)", "english": "To hit the nail on the head.", "hinglish": "Bilkul sahi baat kahna." }
          ]
        }
      ]
    }
  ]
};

// Write all lesson files
fs.writeFileSync(path.join(dataDir, 'lessons/a2-lessons.json'), JSON.stringify(a2Lessons, null, 2));
fs.writeFileSync(path.join(dataDir, 'lessons/b1-lessons.json'), JSON.stringify(b1Lessons, null, 2));
fs.writeFileSync(path.join(dataDir, 'lessons/b2-lessons.json'), JSON.stringify(b2Lessons, null, 2));
fs.writeFileSync(path.join(dataDir, 'lessons/c1-lessons.json'), JSON.stringify(c1Lessons, null, 2));
fs.writeFileSync(path.join(dataDir, 'lessons/c2-lessons.json'), JSON.stringify(c2Lessons, null, 2));

console.log('✅ A2-C2 Lessons expanded comprehensively');
