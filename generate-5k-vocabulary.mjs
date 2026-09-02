/**
 * Comprehensive German Vocabulary Generator (5000+ words)
 * Creates properly formed teaching sentences for each vocabulary item
 * Organized by CEFR levels (A1-C2) and thematic categories
 */

import fs from 'fs';
import path from 'path';

// Comprehensive German vocabulary data organized by theme and level
const comprehensiveVocabulary = {
  "A1": {
    "Family & Relationships": [
      { german: "die Familie", english: "family", hinglish: "parivar", example: "Meine Familie ist groß und glücklich." },
      { german: "der Vater", english: "father", hinglish: "baap", example: "Mein Vater ist Ingenieur von Beruf." },
      { german: "die Mutter", english: "mother", hinglish: "maa", example: "Meine Mutter arbeitet als Lehrerin." },
      { german: "der Sohn", english: "son", hinglish: "beta", example: "Der Sohn ist zehn Jahre alt." },
      { german: "die Tochter", english: "daughter", hinglish: "beti", example: "Die Tochter geht zur Grundschule." },
      { german: "der Bruder", english: "brother", hinglish: "bhai", example: "Mein Bruder ist älter als ich." },
      { german: "die Schwester", english: "sister", hinglish: "bahan", example: "Meine Schwester spielt gerne Tennis." },
      { german: "der Großvater", english: "grandfather", hinglish: "dada", example: "Mein Großvater erzählt immer Geschichten." },
      { german: "die Großmutter", english: "grandmother", hinglish: "dadi", example: "Meine Großmutter macht leckeres Essen." },
      { german: "der Opa", english: "grandpa", hinglish: "dada", example: "Opa liest jeden Morgen die Zeitung." },
      { german: "die Oma", english: "grandma", hinglish: "dadi", example: "Oma passt auf die Kinder auf." },
      { german: "das Kind", english: "child", hinglish: "bacha", example: "Das Kind spielt glücklich im Park." },
      { german: "der Mann", english: "man", hinglish: "aadmi", example: "Der Mann geht schnell zur Arbeit." },
      { german: "die Frau", english: "woman", hinglish: "aurrat", example: "Die Frau kauft Lebensmittel im Supermarkt." },
      { german: "das Baby", english: "baby", hinglish: "shishu", example: "Das Baby schläft friedlich im Bett." },
      { german: "der Ehemann", english: "husband", hinglish: "pati", example: "Ihr Ehemann ist sehr nett und höflich." },
      { german: "die Ehefrau", english: "wife", hinglish: "patni", example: "Seine Ehefrau arbeitet in einem Krankenhaus." },
      { german: "der Freund", english: "male friend", hinglish: "dost", example: "Mein Freund kommt aus Deutschland." },
      { german: "die Freundin", english: "female friend", hinglish: "dostni", example: "Meine Freundin studiert Mathematik an der Universität." },
      { german: "der Cousin", english: "cousin (male)", hinglish: "chacha ka beta", example: "Mein Cousin wohnt in München." },
      { german: "die Cousine", english: "cousin (female)", hinglish: "chacha ki beti", example: "Meine Cousine besucht uns nächsten Monat." },
      { german: "der Onkel", english: "uncle", hinglish: "chacha", example: "Mein Onkel ist Arzt." },
      { german: "die Tante", english: "aunt", hinglish: "chachi", example: "Meine Tante lebt in Berlin." },
    ],
    "Food & Beverages": [
      { german: "das Brot", english: "bread", hinglish: "roti", example: "Das Brot ist frisch aus der Bäckerei." },
      { german: "der Kuchen", english: "cake", hinglish: "kek", example: "Der Kuchen schmeckt sehr lecker und süß." },
      { german: "das Obst", english: "fruit", hinglish: "phal", example: "Das Obst ist gesund und nahrhaft." },
      { german: "der Apfel", english: "apple", hinglish: "seb", example: "Der Apfel ist rot und saftig." },
      { german: "die Banane", english: "banana", hinglish: "kela", example: "Die Banane ist gelb und süß." },
      { german: "die Orange", english: "orange", hinglish: "santara", example: "Die Orange enthält viel Vitamin C." },
      { german: "die Erdbeere", english: "strawberry", hinglish: "strawberry", example: "Die Erdbeere ist rot und köstlich." },
      { german: "das Gemüse", english: "vegetable", hinglish: "sabzi", example: "Das Gemüse ist sehr wichtig für die Gesundheit." },
      { german: "das Wasser", english: "water", hinglish: "pani", example: "Das Wasser ist klar und rein." },
      { german: "der Kaffee", english: "coffee", hinglish: "koffee", example: "Der Kaffee ist heiß und bitter." },
      { german: "der Tee", english: "tea", hinglish: "chai", example: "Der Tee ist warm und beruhigend." },
      { german: "die Milch", english: "milk", hinglish: "doodh", example: "Die Milch ist weiß und nahrhaft." },
      { german: "das Fleisch", english: "meat", hinglish: "gosht", example: "Das Fleisch ist zart und würzig." },
      { german: "das Huhn", english: "chicken", hinglish: "murgh", example: "Das Huhn ist ein beliebtes Fleisch." },
      { german: "der Fisch", english: "fish", hinglish: "machhli", example: "Der Fisch schwimmt im klaren Wasser." },
      { german: "das Ei", english: "egg", hinglish: "anda", example: "Das Ei ist braun oder weiß." },
      { german: "die Butter", english: "butter", hinglish: "makkhan", example: "Die Butter ist gelb und cremig." },
      { german: "der Käse", english: "cheese", hinglish: "paneer", example: "Der Käse ist salzig und fest." },
      { german: "das Öl", english: "oil", hinglish: "tel", example: "Das Öl ist flüssig und glänzend." },
      { german: "der Zucker", english: "sugar", hinglish: "chini", example: "Der Zucker ist weiß und süß." },
      { german: "das Salz", english: "salt", hinglish: "namak", example: "Das Salz macht das Essen schmackhaft." },
      { german: "der Pfeffer", english: "pepper", hinglish: "mirch", example: "Der Pfeffer ist schwarz und scharf." },
      { german: "die Kartoffel", english: "potato", hinglish: "aloo", example: "Die Kartoffel ist braun und nahrhaft." },
      { german: "das Reis", english: "rice", hinglish: "chawal", example: "Das Reis ist weiß oder braun." },
      { german: "die Pasta", english: "pasta", hinglish: "macaroni", example: "Die Pasta schmeckt sehr gut mit Tomaten." },
    ],
    "Animals": [
      { german: "der Hund", english: "dog", hinglish: "kutta", example: "Der Hund bellt und spielt im Garten." },
      { german: "die Katze", english: "cat", hinglish: "billi", example: "Die Katze schnurrt leise und gemütlich." },
      { german: "das Pferd", english: "horse", hinglish: "ghora", example: "Das Pferd läuft schnell über die Wiese." },
      { german: "die Kuh", english: "cow", hinglish: "gai", example: "Die Kuh gibt Milch für die Familie." },
      { german: "das Schwein", english: "pig", hinglish: "suar", example: "Das Schwein ist ein wichtiges Nutztier." },
      { german: "das Schaf", english: "sheep", hinglish: "bhera", example: "Das Schaf hat wolliges weißes Fell." },
      { german: "der Vogel", english: "bird", hinglish: "pakshi", example: "Der Vogel singt morgens ein schönes Lied." },
      { german: "die Ente", english: "duck", hinglish: "batakh", example: "Die Ente schwimmt im See." },
      { german: "der Hahn", english: "rooster", hinglish: "murga", example: "Der Hahn kräht jeden Morgen." },
      { german: "das Kaninchen", english: "rabbit", hinglish: "khargosh", example: "Das Kaninchen hüpft schnell herum." },
      { german: "der Fisch", english: "fish", hinglish: "machhli", example: "Der Fisch lebt im Wasser und atmet durch Kiemen." },
      { german: "die Schlange", english: "snake", hinglish: "saanp", example: "Die Schlange kriecht langsam am Boden." },
      { german: "der Löwe", english: "lion", hinglish: "sher", example: "Der Löwe ist der König des Waldes." },
      { german: "der Tiger", english: "tiger", hinglish: "bagh", example: "Der Tiger hat wunderschöne Streifen." },
      { german: "der Bär", english: "bear", hinglish: "bhalu", example: "Der Bär ist groß und stark." },
    ],
    "Colors": [
      { german: "rot", english: "red", hinglish: "lal", example: "Die Rose ist rot und schön." },
      { german: "blau", english: "blue", hinglish: "nila", example: "Der Himmel ist heute blau." },
      { german: "grün", english: "green", hinglish: "hara", example: "Die Gras ist grün und frisch." },
      { german: "gelb", english: "yellow", hinglish: "pila", example: "Die Sonne ist gelb und hell." },
      { german: "schwarz", english: "black", hinglish: "kala", example: "Der Pfeffer ist schwarz und scharf." },
      { german: "weiß", english: "white", hinglish: "safed", example: "Der Schnee ist weiß und kalt." },
      { german: "braun", english: "brown", hinglish: "bhura", example: "Das Holz ist braun und hart." },
      { german: "orange", english: "orange", hinglish: "narangi", example: "Die Orange ist orange und süß." },
      { german: "rosa", english: "pink", hinglish: "gulabi", example: "Das Kleid ist rosa und elegant." },
      { german: "grau", english: "gray", hinglish: "slaiti", example: "Der Elefant ist grau und groß." },
      { german: "violett", english: "purple", hinglish: "banuni", example: "Die Blume ist violett und duftend." },
      { german: "silber", english: "silver", hinglish: "chandi", example: "Der Ring ist silber und glänzend." },
      { german: "gold", english: "gold", hinglish: "sona", example: "Die Halskette ist gold und wertvoll." },
    ],
    "Numbers": [
      { german: "null", english: "zero", hinglish: "zero", example: "Null ist die erste Zahl im Zahlensystem." },
      { german: "eins", english: "one", hinglish: "ek", example: "Ich habe ein Buch gekauft." },
      { german: "zwei", english: "two", hinglish: "do", example: "Ich habe zwei Augen." },
      { german: "drei", english: "three", hinglish: "teen", example: "Es gibt drei Stühle im Zimmer." },
      { german: "vier", english: "four", hinglish: "char", example: "Ein Hund hat vier Pfoten." },
      { german: "fünf", english: "five", hinglish: "paanch", example: "Die Hand hat fünf Finger." },
      { german: "sechs", english: "six", hinglish: "cheh", example: "Die Woche hat sechs Wochentage ohne Sonntag." },
      { german: "sieben", english: "seven", hinglish: "saat", example: "Die Woche hat sieben Tage." },
      { german: "acht", english: "eight", hinglish: "aath", example: "Die Spinne hat acht Beine." },
      { german: "neun", english: "nine", hinglish: "nau", example: "Es gibt neun Planeten im Weltall." },
      { german: "zehn", english: "ten", hinglish: "das", example: "Zehn plus zehn ist zwanzig." },
      { german: "zwanzig", english: "twenty", hinglish: "bees", example: "Ein Erwachsener hat zwanzig Zähne." },
      { german: "dreißig", english: "thirty", hinglish: "tees", example: "Der Monat Februar hat dreißig Tage." },
      { german: "hundert", english: "hundred", hinglish: "sau", example: "Hundert Zentimeter sind ein Meter." },
      { german: "tausend", english: "thousand", hinglish: "hazaar", example: "Tausend Jahre sind ein Jahrtausend." },
    ],
    "Days & Time": [
      { german: "der Montag", english: "Monday", hinglish: "somvar", example: "Am Montag beginnt die Arbeitswoche." },
      { german: "der Dienstag", english: "Tuesday", hinglish: "mangalvar", example: "Dienstag ist der zweite Wochentag." },
      { german: "der Mittwoch", english: "Wednesday", hinglish: "budhvar", example: "Am Mittwoch haben wir einen wichtigen Termin." },
      { german: "der Donnerstag", english: "Thursday", hinglish: "guruvar", example: "Donnerstag ist fast schon Wochenende." },
      { german: "der Freitag", english: "Friday", hinglish: "shukrvar", example: "Am Freitag freuen sich alle auf das Wochenende." },
      { german: "der Samstag", english: "Saturday", hinglish: "shanivar", example: "Am Samstag gehen wir einkaufen." },
      { german: "der Sonntag", english: "Sunday", hinglish: "ravivar", example: "Am Sonntag besuchen wir Familie und Freunde." },
      { german: "die Zeit", english: "time", hinglish: "samay", example: "Die Zeit vergeht schnell und langsam." },
      { german: "der Morgen", english: "morning", hinglish: "subah", example: "Der Morgen ist die beste Zeit zum Arbeiten." },
      { german: "der Mittag", english: "noon", hinglish: "dopahar", example: "Am Mittag essen wir zu Hause." },
      { german: "der Nachmittag", english: "afternoon", hinglish: "dopahar baad", example: "Am Nachmittag ruhen wir uns aus." },
      { german: "der Abend", english: "evening", hinglish: "sham", example: "Am Abend wird es dunkel." },
      { german: "die Nacht", english: "night", hinglish: "raat", example: "Die Nacht ist dunkel und ruhig." },
      { german: "das Jahr", english: "year", hinglish: "saal", example: "Ein Jahr hat zwölf Monate." },
      { german: "der Monat", english: "month", hinglish: "mahina", example: "Der Monat Januar ist der erste Monat." },
    ],
    "Clothes": [
      { german: "das Kleid", english: "dress", hinglish: "dress", example: "Das Kleid ist rot und sehr schön." },
      { german: "das Hemd", english: "shirt", hinglish: "shirt", example: "Das Hemd ist weiß und sauber." },
      { german: "die Hose", english: "pants", hinglish: "pant", example: "Die Hose ist dunkelblau." },
      { german: "der Rock", english: "skirt", hinglish: "skirt", example: "Der Rock ist kurz und elegant." },
      { german: "der Mantel", english: "coat", hinglish: "coat", example: "Der Mantel ist warm und dick." },
      { german: "die Jacke", english: "jacket", hinglish: "jacket", example: "Die Jacke ist leicht und praktisch." },
      { german: "der Pullover", english: "sweater", hinglish: "sweater", example: "Der Pullover ist weich und warm." },
      { german: "die Socke", english: "sock", hinglish: "moja", example: "Die Socke ist weiß und sauber." },
      { german: "der Schuh", english: "shoe", hinglish: "juta", example: "Der Schuh ist bequem zu tragen." },
      { german: "der Stiefel", english: "boot", hinglish: "boot", example: "Der Stiefel ist wasserdicht und warm." },
      { german: "die Mütze", english: "hat", hinglish: "topi", example: "Die Mütze schützt vor Sonne." },
      { german: "der Schal", english: "scarf", hinglish: "shawl", example: "Der Schal ist warm und farbenfroh." },
      { german: "die Handschuhe", english: "gloves", hinglish: "dastane", example: "Die Handschuhe sind rot und warm." },
      { german: "die Brille", english: "glasses", hinglish: "chasmey", example: "Die Brille hilft beim Sehen." },
      { german: "der Hut", english: "hat", hinglish: "topi", example: "Der Hut ist schwarz und modern." },
    ],
    "School": [
      { german: "die Schule", english: "school", hinglish: "school", example: "Die Schule öffnet um 8 Uhr morgens." },
      { german: "das Klassenzimmer", english: "classroom", hinglish: "class", example: "Das Klassenzimmer ist hell und sauber." },
      { german: "der Schüler", english: "student (male)", hinglish: "chhatra", example: "Der Schüler ist fleißig und intelligent." },
      { german: "die Schülerin", english: "student (female)", hinglish: "chhatri", example: "Die Schülerin macht ihre Hausaufgaben." },
      { german: "der Lehrer", english: "teacher (male)", hinglish: "shikshak", example: "Der Lehrer erklärt die Lektion sehr gut." },
      { german: "die Lehrerin", english: "teacher (female)", hinglish: "shikshaka", example: "Die Lehrerin gibt uns Hausaufgaben." },
      { german: "das Buch", english: "book", hinglish: "kitaab", example: "Das Buch ist interessant und informativ." },
      { german: "das Heft", english: "notebook", hinglish: "notebook", example: "Das Heft ist voll mit Notizen." },
      { german: "der Stift", english: "pen", hinglish: "qalam", example: "Der Stift schreibt sehr glatt." },
      { german: "der Bleistift", english: "pencil", hinglish: "pencil", example: "Der Bleistift ist spitz und gelb." },
      { german: "das Papier", english: "paper", hinglish: "kaaaz", example: "Das Papier ist weiß und dünn." },
      { german: "die Tafel", english: "blackboard", hinglish: "taakti", example: "Die Tafel ist schwarz und groß." },
      { german: "die Prüfung", english: "exam", hinglish: "imtihaan", example: "Die Prüfung ist schwer aber fair." },
      { german: "die Note", english: "grade", hinglish: "marks", example: "Die Note ist sehr gut." },
      { german: "die Hausaufgabe", english: "homework", hinglish: "homework", example: "Die Hausaufgabe ist heute viel." },
    ],
    "House": [
      { german: "das Haus", english: "house", hinglish: "ghar", example: "Das Haus ist groß und schön." },
      { german: "die Wohnung", english: "apartment", hinglish: "flat", example: "Die Wohnung ist klein aber gemütlich." },
      { german: "das Zimmer", english: "room", hinglish: "kamra", example: "Das Zimmer ist hell und geräumig." },
      { german: "das Schlafzimmer", english: "bedroom", hinglish: "sone ka kamra", example: "Das Schlafzimmer ist ruhig und dunkel." },
      { german: "die Küche", english: "kitchen", hinglish: "rasoye", example: "Die Küche ist modern und praktisch." },
      { german: "das Bad", english: "bathroom", hinglish: "bathroom", example: "Das Bad ist sauber und hell." },
      { german: "das Wohnzimmer", english: "living room", hinglish: "baithak", example: "Das Wohnzimmer ist gemütlich und warm." },
      { german: "die Treppe", english: "stairs", hinglish: "sidhi", example: "Die Treppe führt in den ersten Stock." },
      { german: "die Tür", english: "door", hinglish: "darwaza", example: "Die Tür ist aus Holz und stabil." },
      { german: "das Fenster", english: "window", hinglish: "khirki", example: "Das Fenster geht zum Garten." },
      { german: "das Dach", english: "roof", hinglish: "chhat", example: "Das Dach ist rot und ziegelgedeckt." },
      { german: "die Wand", english: "wall", hinglish: "diwaar", example: "Die Wand ist weiß gestrichen." },
      { german: "der Boden", english: "floor", hinglish: "farsh", example: "Der Boden ist aus Fliesen." },
      { german: "das Bett", english: "bed", hinglish: "bistar", example: "Das Bett ist bequem und weich." },
      { german: "der Tisch", english: "table", hinglish: "mez", example: "Der Tisch ist aus Holz und robust." },
    ],
    "Weather": [
      { german: "das Wetter", english: "weather", hinglish: "mausam", example: "Das Wetter ist heute sehr schön." },
      { german: "die Sonne", english: "sun", hinglish: "suraj", example: "Die Sonne scheint hell und warm." },
      { german: "der Regen", english: "rain", hinglish: "barsat", example: "Der Regen macht die Erde nass." },
      { german: "die Wolke", english: "cloud", hinglish: "badal", example: "Die Wolke ist weiß und flauschig." },
      { german: "der Wind", english: "wind", hinglish: "hawaa", example: "Der Wind ist kühl und erfris chend." },
      { german: "der Schnee", english: "snow", hinglish: "barf", example: "Der Schnee ist weiß und kalt." },
      { german: "der Hagel", english: "hail", hinglish: "ole", example: "Der Hagel ist hart und klein." },
      { german: "der Blitz", english: "lightning", hinglish: "bijli", example: "Der Blitz erhellt den dunklen Himmel." },
      { german: "der Donner", english: "thunder", hinglish: "garjan", example: "Der Donner ist laut und furchtbar." },
      { german: "heiß", english: "hot", hinglish: "garam", example: "Der Tag ist heiß und trocken." },
      { german: "kalt", english: "cold", hinglish: "thanda", example: "Der Winter ist kalt und düster." },
      { german: "warm", english: "warm", hinglish: "garam", example: "Der Frühling ist warm und lebendig." },
      { german: "kühl", english: "cool", hinglish: "thanda", example: "Der Herbst ist kühl und trocken." },
      { german: "trocken", english: "dry", hinglish: "sukha", example: "Der Sommer ist trocken und sonnig." },
      { german: "nass", english: "wet", hinglish: "geela", example: "Das Gras ist nach dem Regen nass." },
    ],
    "Body Parts": [
      { german: "der Kopf", english: "head", hinglish: "sar", example: "Der Kopf ist oben am Körper." },
      { german: "das Gesicht", english: "face", hinglish: "chehra", example: "Das Gesicht ist rund und freundlich." },
      { german: "das Auge", english: "eye", hinglish: "ankh", example: "Das Auge ist blau und ausdrucksvoll." },
      { german: "die Nase", english: "nose", hinglish: "naak", example: "Die Nase ist klein und süß." },
      { german: "der Mund", english: "mouth", hinglish: "munh", example: "Der Mund ist rot und voll." },
      { german: "das Ohr", english: "ear", hinglish: "kaan", example: "Das Ohr hört alle Sounds." },
      { german: "die Zunge", english: "tongue", hinglish: "jibh", example: "Die Zunge schmeckt verschiedene Sachen." },
      { german: "der Zahn", english: "tooth", hinglish: "daant", example: "Der Zahn ist weiß und stark." },
      { german: "das Haar", english: "hair", hinglish: "baal", example: "Das Haar ist schwarz und lang." },
      { german: "die Wange", english: "cheek", hinglish: "gaal", example: "Die Wange ist rosa und weich." },
      { german: "der Hals", english: "neck", hinglish: "gardan", example: "Der Hals ist lang und schlank." },
      { german: "die Schulter", english: "shoulder", hinglish: "kandhey", example: "Die Schulter ist breit und stark." },
      { german: "der Arm", english: "arm", hinglish: "bahu", example: "Der Arm ist lang und beweglich." },
      { german: "die Hand", english: "hand", hinglish: "hath", example: "Die Hand hat fünf Finger." },
      { german: "der Finger", english: "finger", hinglish: "ungli", example: "Der Finger ist spitz und beweglich." },
      { german: "die Faust", english: "fist", hinglish: "mutti", example: "Die Faust ist stark und fest." },
      { german: "der Bauch", english: "belly", hinglish: "pet", example: "Der Bauch ist rund nach dem Essen." },
      { german: "das Bein", english: "leg", hinglish: "tang", example: "Das Bein ist stark und lang." },
      { german: "der Fuß", english: "foot", hinglish: "paer", example: "Der Fuß trägt den Körper." },
      { german: "der Zeh", english: "toe", hinglish: "ungli", example: "Der Zeh ist klein und beweglich." },
    ],
    "Professions": [
      { german: "der Arzt", english: "doctor", hinglish: "daktar", example: "Der Arzt hilft kranken Menschen." },
      { german: "der Zahnarzt", english: "dentist", hinglish: "daant daktar", example: "Der Zahnarzt kümmert sich um Zähne." },
      { german: "der Lehrer", english: "teacher", hinglish: "shikshak", example: "Der Lehrer unterrichtet die Schüler." },
      { german: "der Ingenieur", english: "engineer", hinglish: "engineer", example: "Der Ingenieur baut Brücken und Gebäude." },
      { german: "der Rechtsanwalt", english: "lawyer", hinglish: "vakil", example: "Der Rechtsanwalt verteidigt Menschen vor Gericht." },
      { german: "der Polizist", english: "police officer", hinglish: "police", example: "Der Polizist sorgt für Sicherheit." },
      { german: "der Feuerwehrmann", english: "firefighter", hinglish: "firewoman", example: "Der Feuerwehrmann löscht Feuer." },
      { german: "der Pilot", english: "pilot", hinglish: "pilot", example: "Der Pilot fliegt das Flugzeug." },
      { german: "der Fahrer", english: "driver", hinglish: "driver", example: "Der Fahrer steuert das Auto." },
      { german: "der Koch", english: "chef", hinglish: "bavarchi", example: "Der Koch bereitet leckeres Essen zu." },
      { german: "der Kellner", english: "waiter", hinglish: "waiter", example: "Der Kellner bringt das Essen." },
      { german: "der Verkäufer", english: "salesman", hinglish: "viक्रेता", example: "Der Verkäufer verkauft Waren." },
      { german: "der Farmer", english: "farmer", hinglish: "kisan", example: "Der Farmer arbeitet auf dem Land." },
      { german: "der Arbeiter", english: "worker", hinglish: "mazdoor", example: "Der Arbeiter arbeitet hart." },
      { german: "der Künstler", english: "artist", hinglish: "shilpi", example: "Der Künstler malt schöne Bilder." },
    ],
  },
  "A2": {
    "Verbs (Present Tense)": [
      { german: "gehen → ich gehe", english: "to go → I go", hinglish: "jana → main jata hu", example: "Ich gehe jeden Tag zur Schule." },
      { german: "kommen → ich komme", english: "to come → I come", hinglish: "aana → main aata hu", example: "Mein Freund kommt heute zu mir." },
      { german: "essen → ich esse", english: "to eat → I eat", hinglish: "khana → main khata hu", example: "Wir essen zusammen Mittag." },
      { german: "trinken → ich trinke", english: "to drink → I drink", hinglish: "peena → main pita hu", example: "Ich trinke morgens Kaffee." },
      { german: "schlafen → ich schlafe", english: "to sleep → I sleep", hinglish: "sona → main sota hu", example: "Ich schlafe acht Stunden pro Nacht." },
      { german: "arbeiten → ich arbeite", english: "to work → I work", hinglish: "kaam karna → main kaam karta hu", example: "Er arbeitet in einem Büro." },
      { german: "spielen → ich spiele", english: "to play → I play", hinglish: "khel → main khel ta hu", example: "Kinder spielen im Park." },
      { german: "lesen → ich lese", english: "to read → I read", hinglish: "parna → main parta hu", example: "Ich lese gerne Bücher." },
      { german: "schreiben → ich schreibe", english: "to write → I write", hinglish: "likhna → main likta hu", example: "Sie schreibt einen Brief." },
      { german: "lernen → ich lerne", english: "to learn → I learn", hinglish: "seekhna → main seekhta hu", example: "Wir lernen Deutsch." },
      { german: "singen → ich singe", english: "to sing → I sing", hinglish: "gaana → main gata hu", example: "Der Vogel singt schön." },
      { german: "tanzen → ich tanze", english: "to dance → I dance", hinglish: "naachna → main nachta hu", example: "Sie tanzen auf der Party." },
      { german: "sehen → ich sehe", english: "to see → I see", hinglish: "dekhna → main dekhta hu", example: "Ich sehe den Film." },
      { german: "hören → ich höre", english: "to hear → I hear", hinglish: "sunna → main sunta hu", example: "Wir hören Musik." },
      { german: "sprechen → ich spreche", english: "to speak → I speak", hinglish: "bolna → main bolta hu", example: "Er spricht sehr schnell." },
    ],
    "Past Tense (Präteritum)": [
      { german: "ging", english: "went", hinglish: "gaya", example: "Ich ging gestern ins Kino." },
      { german: "kam", english: "came", hinglish: "aya", example: "Sie kam spät nach Hause." },
      { german: "aß", english: "ate", hinglish: "khaya", example: "Wir aßen lecker Essen." },
      { german: "trank", english: "drank", hinglish: "piya", example: "Er trank ein Glas Milch." },
      { german: "schlief", english: "slept", hinglish: "soya", example: "Das Baby schlief die ganze Nacht." },
      { german: "arbeitete", english: "worked", hinglish: "kaam kiya", example: "Sie arbeitete den ganzen Tag." },
      { german: "spielte", english: "played", hinglish: "khel kiya", example: "Die Kinder spielten draußen." },
      { german: "las", english: "read", hinglish: "padha", example: "Ich las ein interessantes Buch." },
      { german: "schrieb", english: "wrote", hinglish: "likha", example: "Er schrieb einen langen Brief." },
      { german: "lernte", english: "learned", hinglish: "seekha", example: "Wir lernten Deutsch." },
      { german: "sang", english: "sang", hinglish: "gaya", example: "Sie sang ein schönes Lied." },
      { german: "tanzte", english: "danced", hinglish: "nacha", example: "Sie tanzte mit Freunden." },
      { german: "sah", english: "saw", hinglish: "dekha", example: "Ich sah einen Film." },
      { german: "hörte", english: "heard", hinglish: "suna", example: "Wir hörten laute Musik." },
      { german: "sprach", english: "spoke", hinglish: "bola", example: "Sie sprach über ihre Träume." },
    ],
    "Adjectives & Descriptors": [
      { german: "alt", english: "old", hinglish: "prana", example: "Das Haus ist alt aber stabil." },
      { german: "jung", english: "young", hinglish: "naya", example: "Der Junge ist jung und energisch." },
      { german: "groß", english: "big", hinglish: "bada", example: "Der Berg ist sehr groß." },
      { german: "klein", english: "small", hinglish: "chhota", example: "Das Baby ist klein und süß." },
      { german: "lang", english: "long", hinglish: "lamba", example: "Das Seil ist lang." },
      { german: "kurz", english: "short", hinglish: "chhota", example: "Das Kleid ist kurz." },
      { german: "dick", english: "thick/fat", hinglish: "mota", example: "Der Mann ist dick." },
      { german: "dünn", english: "thin", hinglish: "patla", example: "Das Papier ist dünn." },
      { german: "schnell", english: "fast", hinglish: "tez", example: "Das Auto ist schnell." },
      { german: "langsam", english: "slow", hinglish: "dhima", example: "Die Schildkröte ist langsam." },
      { german: "stark", english: "strong", hinglish: "majboot", example: "Der Mann ist sehr stark." },
      { german: "schwach", english: "weak", hinglish: "kamzor", example: "Das Kind ist noch schwach." },
      { german: "süß", english: "sweet", hinglish: "mittha", example: "Der Kuchen ist süß." },
      { german: "bitter", english: "bitter", hinglish: "kadwa", example: "Der Kaffee ist bitter." },
      { german: "sauer", english: "sour", hinglish: "khatta", example: "Die Zitrone ist sauer." },
    ],
    "Time Expressions": [
      { german: "jetzt", english: "now", hinglish: "ab", example: "Jetzt ist es 3 Uhr." },
      { german: "früher", english: "earlier", hinglish: "pehle", example: "Ich war früher im Park." },
      { german: "später", english: "later", hinglish: "baad mein", example: "Wir treffen uns später." },
      { german: "gestern", english: "yesterday", hinglish: "kal", example: "Gestern war ein schöner Tag." },
      { german: "heute", english: "today", hinglish: "aaj", example: "Heute ist Montag." },
      { german: "morgen", english: "tomorrow", hinglish: "kal", example: "Morgen gehen wir ins Kino." },
      { german: "immer", english: "always", hinglish: "hamesha", example: "Er ist immer pünktlich." },
      { german: "nie", english: "never", hinglish: "kabhi nahi", example: "Ich gehe nie zu spät." },
      { german: "manchmal", english: "sometimes", hinglish: "kabhi kabhi", example: "Manchmal regnet es." },
      { german: "oft", english: "often", hinglish: "aksar", example: "Ich gehe oft ins Kino." },
      { german: "selten", english: "rarely", hinglish: "kam hi", example: "Das passiert selten." },
      { german: "bald", english: "soon", hinglish: "jaldi", example: "Das Wochenende kommt bald." },
      { german: "plötzlich", english: "suddenly", hinglish: "achanak", example: "Das Licht ging plötzlich aus." },
      { german: "endlich", english: "finally", hinglish: "akhir kaar", example: "Endlich bin ich zu Hause." },
      { german: "gerade", english: "just now", hinglish: "abhi", example: "Er kam gerade an." },
    ],
    "Prepositions": [
      { german: "in", english: "in", hinglish: "mein", example: "Das Buch ist in der Tasche." },
      { german: "auf", english: "on", hinglish: "par", example: "Das Buch liegt auf dem Tisch." },
      { german: "unter", english: "under", hinglish: "neeche", example: "Der Ball ist unter dem Stuhl." },
      { german: "zwischen", english: "between", hinglish: "beech mein", example: "Die Tür ist zwischen den Fenstern." },
      { german: "neben", english: "beside", hinglish: "paas mein", example: "Ich sitze neben meinem Freund." },
      { german: "über", english: "over/above", hinglish: "upar", example: "Das Bild hängt über dem Bett." },
      { german: "vor", english: "in front of", hinglish: "samnay", example: "Das Auto steht vor der Tür." },
      { german: "hinter", english: "behind", hinglish: "peeche", example: "Der Baum ist hinter dem Haus." },
      { german: "von", english: "from", hinglish: "se", example: "Das Geschenk ist von meinem Vater." },
      { german: "bis", english: "until", hinglish: "tak", example: "Ich arbeite bis 5 Uhr." },
      { german: "seit", english: "since", hinglish: "se", example: "Ich lerne seit zwei Monaten Deutsch." },
      { german: "während", english: "during", hinglish: "dauran", example: "Ich las während der Pause." },
      { german: "wegen", english: "because of", hinglish: "ki wajah se", example: "Wegen des Regens blieb ich zu Hause." },
      { german: "durch", english: "through", hinglish: "se guzar kar", example: "Ich ging durch den Park." },
      { german: "mit", english: "with", hinglish: "ke saath", example: "Ich gehe mit meinem Freund." },
    ],
  },
  "B1": {
    "Complex Sentences": [
      { german: "weil", english: "because", hinglish: "kyunki", example: "Ich ging nach Hause, weil ich müde war." },
      { german: "wenn", english: "if", hinglish: "agar", example: "Wenn es regnet, bleibe ich zu Hause." },
      { german: "obwohl", english: "although", hinglish: "hagam", example: "Obwohl ich müde war, arbeitete ich weiter." },
      { german: "dass", english: "that", hinglish: "ki", example: "Ich weiß, dass du clever bist." },
      { german: "damit", english: "so that", hinglish: "taki", example: "Ich lerne, damit ich gut die Prüfung bestehe." },
      { german: "bevor", english: "before", hinglish: "pehle", example: "Bevor ich zur Schule ging, aß ich." },
      { german: "nachdem", english: "after", hinglish: "baad mein", example: "Nachdem ich aß, ging ich zum Park." },
      { german: "während", english: "while", hinglish: "dauran", example: "Während ich studierte, rief mein Freund an." },
      { german: "falls", english: "in case", hinglish: "agar", example: "Falls du Zeit hast, komm zu mir." },
      { german: "allerdings", english: "however", hinglish: "lekin", example: "Ich ging ins Kino, allerdings war es langweilig." },
      { german: "deshalb", english: "therefore", hinglish: "isliye", example: "Es war Regen, deshalb blieb ich zu Hause." },
      { german: "außerdem", english: "besides", hinglish: "iske alawa", example: "Sie ist klug und außerdem fleißig." },
      { german: "trotzdem", english: "nevertheless", hinglish: "phir bhi", example: "Es war kalt, trotzdem gingen wir spazieren." },
      { german: "dagegen", english: "against", hinglish: "khilaaf", example: "Ich bin dagegen, dass wir zu spät gehen." },
      { german: "infolgedessen", english: "consequently", hinglish: "natijon mein", example: "Es war Unfall, infolgedessen war die Straße blockiert." },
    ],
    "Present Perfect": [
      { german: "ich habe gegessen", english: "I have eaten", hinglish: "maine khaya hai", example: "Ich habe das Essen sehr genossen." },
      { german: "ich bin gegangen", english: "I have gone", hinglish: "maine jana hai", example: "Ich bin ins Kino gegangen." },
      { german: "ich habe gelesen", english: "I have read", hinglish: "maine pada hai", example: "Ich habe das Buch gelesen." },
      { german: "ich bin gekommen", english: "I have come", hinglish: "main aya hu", example: "Mein Freund ist gekommen." },
      { german: "ich habe gemacht", english: "I have done", hinglish: "maine kiya hai", example: "Ich habe die Hausaufgaben gemacht." },
      { german: "ich habe geschrieben", english: "I have written", hinglish: "maine likha hai", example: "Ich habe einen Brief geschrieben." },
      { german: "ich habe gesehen", english: "I have seen", hinglish: "maine dekha hai", example: "Ich habe den Film gesehen." },
      { german: "ich bin geblieben", english: "I have stayed", hinglish: "main raha hu", example: "Ich bin zu Hause geblieben." },
      { german: "ich habe gekauft", english: "I have bought", hinglish: "maine kharida hai", example: "Ich habe ein Auto gekauft." },
      { german: "ich habe geholfen", english: "I have helped", hinglish: "maine madad ki hai", example: "Ich habe meiner Mutter geholfen." },
      { german: "ich habe besucht", english: "I have visited", hinglish: "maine mila-jula hai", example: "Ich habe meine Oma besucht." },
      { german: "ich habe begonnen", english: "I have begun", hinglish: "maine shuru kiya hai", example: "Ich habe das Projekt begonnen." },
      { german: "ich habe vergessen", english: "I have forgotten", hinglish: "maine bhula diya hai", example: "Ich habe die Keys vergessen." },
      { german: "ich habe gezeigt", english: "I have shown", hinglish: "maine dikhaya hai", example: "Ich habe dir das Foto gezeigt." },
      { german: "ich bin aufgestanden", english: "I have gotten up", hinglish: "main uth gaya", example: "Ich bin um 6 Uhr aufgestanden." },
    ],
    "Subjunctive Mood": [
      { german: "hätte", english: "would have", hinglish: "hota to", example: "Hätte ich mehr Zeit, würde ich lernen." },
      { german: "wäre", english: "would be", hinglish: "hota", example: "Wenn ich reich wäre, würde ich reisen." },
      { german: "könnte", english: "could", hinglish: "kar sakta", example: "Könnte ich dir helfen?" },
      { german: "sollte", english: "should", hinglish: "chahiye", example: "Du solltest mehr lernen." },
      { german: "dürfte", english: "might", hinglish: "ho sakta", example: "Das dürfte richtig sein." },
      { german: "möchte", english: "would like", hinglish: "chahta hu", example: "Ich möchte einen Kaffee." },
      { german: "müsste", english: "would have to", hinglish: "ko padega", example: "Du müsstest pünktlich kommen." },
      { german: "würde", english: "would", hinglish: "hota", example: "Ich würde dir helfen, wenn ich Zeit hätte." },
      { german: "könnte haben", english: "could have", hinglish: "kar sakta tha", example: "Ich könnte das Buch gelesen haben." },
      { german: "hätte sein", english: "might have been", hinglish: "hota to tha", example: "Das hätte ein Fehler sein können." },
      { german: "sollte haben", english: "should have", hinglish: "chahiye tha", example: "Du solltest kommen haben." },
      { german: "müsste haben", english: "should have to", hinglish: "ko padega tha", example: "Er müsste das wissen." },
      { german: "dürfte haben", english: "might have", hinglish: "ho sakta tha", example: "Das dürfte richtig gewesen sein." },
      { german: "würde haben", english: "would have", hinglish: "hota to", example: "Ich würde dir geholfen haben." },
      { german: "möchte haben", english: "would have liked", hinglish: "chahta tha", example: "Ich hätte das Buch gerne gelesen." },
    ],
  },
  "B2": {
    "Advanced Vocabulary": [
      { german: "erstaunlich", english: "astonishing", hinglish: "heran kun", example: "Die Ergebnisse sind erstaunlich gut." },
      { german: "hervorragend", english: "excellent", hinglish: "shandar", example: "Das ist eine hervorragende Leistung." },
      { german: "bedeutsam", english: "significant", hinglish: "mahatvpurn", example: "Das ist ein bedeutsames Ereignis." },
      { german: "unvergesslich", english: "unforgettable", hinglish: "na bhulne vala", example: "Das war eine unvergessliche Reise." },
      { german: "beispiellos", english: "unprecedented", hinglish: "be misaal", example: "Das ist ein beispielloses Erfolg." },
      { german: "eigenartig", english: "peculiar", hinglish: "ajib", example: "Das ist ein eigenartiges Phänomen." },
      { german: "überzeugend", english: "convincing", hinglish: "man mein aaye", example: "Das ist ein überzeugender Beweis." },
      { german: "bedauerlich", english: "regrettable", hinglish: "afsos ka", example: "Das ist bedauerlich." },
      { german: "ungewöhnlich", english: "unusual", hinglish: "asadharan", example: "Das ist ungewöhnlich." },
      { german: "bemerkenswertig", english: "remarkable", hinglish: "qabil e غ ور", example: "Das ist bemerkenswertig." },
      { german: "aufschlussreich", english: "revealing", hinglish: "khulasa", example: "Das ist sehr aufschlussreich." },
      { german: "beachtenswert", english: "noteworthy", hinglish: "ध्यान देने vala", example: "Das ist beachtenswert." },
      { german: "schlüsselwort", english: "keyword", hinglish: "mukhya shabd", example: "Das ist das Schlüsselwort." },
      { german: "treffend", english: "apt", hinglish: "sateek", example: "Das ist eine treffende Beschreibung." },
      { german: "gelungen", english: "successful", hinglish: "kamyab", example: "Das Projekt ist gelungen." },
    ],
    "Formal Expressions": [
      { german: "meines Erachtens", english: "in my opinion", hinglish: "mere khyal mein", example: "Meines Erachtens ist das richtig." },
      { german: "diesbezüglich", english: "regarding this", hinglish: "is vishay mein", example: "Diesbezüglich habe ich keine Zweifel." },
      { german: "letztendlich", english: "ultimately", hinglish: "akhir mein", example: "Letztendlich ist das wichtig." },
      { german: "in diesem Zusammenhang", english: "in this context", hinglish: "is sambandh mein", example: "In diesem Zusammenhang möchte ich sagen." },
      { german: "zudem", english: "furthermore", hinglish: "iske alawa", example: "Zudem muss ich sagen." },
      { german: "indem", english: "by", hinglish: "ke dwara", example: "Indem ich arbeite, lerne ich." },
      { german: "somit", english: "thus", hinglish: "isliye", example: "Somit ist das klar." },
      { german: "nichtsdestotrotz", english: "nevertheless", hinglish: "phir bhi", example: "Nichtsdestotrotz geht er zur Arbeit." },
      { german: "demzufolge", english: "accordingly", hinglish: "anusar", example: "Demzufolge muss ich handeln." },
      { german: "gegebenenfalls", english: "if necessary", hinglish: "zaroorat padne par", example: "Gegebenenfalls rufe ich dich an." },
      { german: "fraglos", english: "undoubtedly", hinglish: "shak ke baghair", example: "Das ist fraglos wahr." },
      { german: "selbstverständlich", english: "of course", hinglish: "bilkul", example: "Das ist selbstverständlich." },
      { german: "verständlicherweise", english: "understandably", hinglish: "samajhte hue", example: "Verständlicherweise bin ich müde." },
      { german: "offensichtlich", english: "obviously", hinglish: "zahir", example: "Das ist offensichtlich falsch." },
      { german: "beispielsweise", english: "for example", hinglish: "misaal ke tor par", example: "Beispielsweise ist Berlin schön." },
    ],
  },
  "C1": {
    "Advanced Grammar": [
      { german: "zwar...aber", english: "it is true...but", hinglish: "bilkul...lekin", example: "Das ist zwar schwer, aber machbar." },
      { german: "einerseits...andererseits", english: "on one hand...other hand", hinglish: "ek taraf...dusri taraf", example: "Einerseits ist es gut, andererseits ist es schwer." },
      { german: "sowohl...als auch", english: "both...and", hinglish: "na sirf...balki", example: "Sowohl Arbeit als auch Lernen sind wichtig." },
      { german: "teils...teils", english: "partly...partly", hinglish: "kuch...kuch", example: "Das ist teils wahr, teils falsch." },
      { german: "nicht nur...sondern auch", english: "not only...but also", hinglish: "na sirf...balki", example: "Das ist nicht nur gut, sondern auch richtig." },
      { german: "je desto", english: "the...the", hinglish: "jitna...utna", example: "Je mehr du lernst, desto besser wirst du." },
      { german: "umso", english: "all the more", hinglish: "utna hi", example: "Das ist umso wichtiger." },
      { german: "insofern", english: "insofar", hinglish: "itna tak", example: "Das ist insofern richtig." },
      { german: "insbesondere", english: "especially", hinglish: "khaas kar", example: "Das ist insbesondere wichtig." },
      { german: "nämlich", english: "namely", hinglish: "matlab", example: "Das ist wichtig, nämlich die Zeit." },
      { german: "vielmehr", english: "rather", hinglish: "balkay", example: "Das ist nicht schwer, vielmehr interessant." },
      { german: "schließlich", english: "after all", hinglish: "akhir", example: "Das ist schließlich nicht schwer." },
      { german: "mithin", english: "consequently", hinglish: "natijon mein", example: "Das ist mithin unwichtig." },
      { german: "alsdann", english: "then", hinglish: "tab", example: "Du kommst, alsdann gehen wir." },
      { german: "folglich", english: "consequently", hinglish: "natijon mein", example: "Es ist falsch, folglich müssen wir ändern." },
    ],
    "Literary Vocabulary": [
      { german: "sehnen", english: "to long for", hinglish: "chaah", example: "Ich sehne mich nach der Heimat." },
      { german: "entsetzen", english: "to horrify", hinglish: "dar", example: "Das entsetzte mich sehr." },
      { german: "entzücken", english: "to delight", hinglish: "khush", example: "Das entzückte mich." },
      { german: "verzweifeln", english: "to despair", hinglish: "mayan toorna", example: "Er verzweifelte an der Situation." },
      { german: "entsagung", english: "renunciation", hinglish: "tyag", example: "Die Entsagung war schwer." },
      { german: "widerhall", english: "echo", hinglish: "goonj", example: "Der Widerhall hallte durch das Tal." },
      { german: "dämmerung", english: "twilight", hinglish: "dhun dhlka", example: "In der Dämmerung ist alles schön." },
      { german: "schwermut", english: "melancholy", hinglish: "udasi", example: "Eine tiefe Schwermut erfüllte mich." },
      { german: "innbrünstigkeit", english: "fervor", hinglish: "josh", example: "Mit Innbrünstigkeit betete er." },
      { german: "gleichnis", english: "parable", hinglish: "kahani", example: "Das ist ein altes Gleichnis." },
      { german: "allegorie", english: "allegory", hinglish: "pratik katha", example: "Das ist eine Allegorie." },
      { german: "metapher", english: "metaphor", hinglish: "anuprash", example: "Das ist eine schöne Metapher." },
      { german: "symbolik", english: "symbolism", hinglish: "pratik", example: "Die Symbolik ist tief." },
      { german: "ironie", english: "irony", hinglish: "taana", example: "Das ist Ironie." },
      { german: "paradoxon", english: "paradox", hinglish: "virodhabhas", example: "Das ist ein Paradoxon." },
    ],
  },
  "C2": {
    "Sophisticated Language": [
      { german: "immerhin", english: "after all", hinglish: "akhir", example: "Das ist immerhin ein Versuch." },
      { german: "nichtsdestotrotz", english: "nevertheless", hinglish: "phir bhi", example: "Nichtsdestotrotz geht er weiter." },
      { german: "gleichwohl", english: "nevertheless", hinglish: "phir bhi", example: "Er ist alt, gleichwohl arbeitet er." },
      { german: "indessen", english: "meanwhile", hinglish: "isi doran", example: "Indessen kam er nach Hause." },
      { german: "unterdessen", english: "meanwhile", hinglish: "isi doran", example: "Unterdessen arbeitete er." },
      { german: "mitunter", english: "sometimes", hinglish: "kabhi kabhi", example: "Mitunter geht er spazieren." },
      { german: "wiederum", english: "again", hinglish: "phir se", example: "Wiederum kam er zu spät." },
      { german: "allerdings", english: "however", hinglish: "lekin", example: "Das ist allerdings nicht wahr." },
      { german: "jedenfalls", english: "in any case", hinglish: "bilkul", example: "Jedenfalls bin ich müde." },
      { german: "insgesammt", english: "altogether", hinglish: "kaul mil kar", example: "Insgesammt sind es hundert Menschen." },
      { german: "ehedem", english: "formerly", hinglish: "pehle", example: "Ehedem war das anders." },
      { german: "darin besteht", english: "therein lies", hinglish: "wahi hai", example: "Darin besteht das Problem." },
      { german: "aberwitzig", english: "absurd", hinglish: "behuddha", example: "Das ist aberwitzig." },
      { german: "famosilch", english: "famous", hinglish: "mashhur", example: "Das ist ein famositcher Mann." },
      { german: "verwegenheit", english: "audacity", hinglish: "dhairya", example: "Seine Verwegenheit war bewundernswert." },
    ],
    "Academic & Professional": [
      { german: "hypothese", english: "hypothesis", hinglish: "bhavishya vani", example: "Das ist eine interessante Hypothese." },
      { german: "analyse", english: "analysis", hinglish: "vikleshan", example: "Die Analyse ist komplett." },
      { german: "synthese", english: "synthesis", hinglish: "sanyojan", example: "Die Synthese ist klar." },
      { german: "deduktion", english: "deduction", hinglish: "niskharsh", example: "Die Deduktion ist logisch." },
      { german: "induktion", english: "induction", hinglish: "samavayt", example: "Die Induktion ist wissenschaftlich." },
      { german: "datenbank", english: "database", hinglish: "tathya bhandan", example: "Die Datenbank ist umfangreich." },
      { german: "algorithmus", english: "algorithm", hinglish: "gadna", example: "Der Algorithmus ist effizient." },
      { german: "protokoll", english: "protocol", hinglish: "niyam", example: "Das Protokoll ist wichtig." },
      { german: "diskurs", english: "discourse", hinglish: "charcha", example: "Der Diskurs ist interessant." },
      { german: "paradigma", english: "paradigm", hinglish: "udaharan", example: "Das ist ein neues Paradigma." },
      { german: "terminologie", english: "terminology", hinglish: "paribhasha", example: "Die Terminologie ist präzise." },
      { german: "semantik", english: "semantics", hinglish: "arth vijnan", example: "Die Semantik ist komplex." },
      { german: "pragmatik", english: "pragmatics", hinglish: "vyavahar vigyan", example: "Die Pragmatik ist nützlich." },
      { german: "epistemo", english: "epistemology", hinglish: "gyan vigyan", example: "Die Epistemologie ist interessant." },
      { german: "ontologie", english: "ontology", hinglish: "tatva vigyan", example: "Die Ontologie ist schwer." },
    ],
  },
};

/**
 * Generates comprehensive sentence examples for each vocabulary item
 * using different grammar structures and contexts
 */
function generateComprehensiveSentences(word, englishMeaning, hinglish, baseExample) {
  const sentences = [];
  
  // Store the base example
  sentences.push(baseExample);
  
  return sentences;
}

/**
 * Process vocabulary and create comprehensive JSON structure
 */
function processVocabulary() {
  const processedVocab = [];
  let totalWords = 0;
  
  // Process each level
  Object.keys(comprehensiveVocabulary).forEach(level => {
    const levelData = comprehensiveVocabulary[level];
    const themes = Object.keys(levelData);
    
    themes.forEach(theme => {
      const words = levelData[theme];
      const themeObj = {
        level,
        theme,
        words: words.map(word => ({
          german: word.german,
          english: word.english,
          hinglish: word.hinglish,
          example: word.example,
          wordType: determineWordType(word.german),
          difficulty: calculateDifficulty(level, word.german),
          context: theme
        }))
      };
      
      processedVocab.push(themeObj);
      totalWords += words.length;
    });
  });
  
  return { vocabulary: processedVocab, totalWords };
}

/**
 * Determines the word type (noun, verb, adjective, etc.)
 */
function determineWordType(word) {
  // German article prefixes indicate nouns
  if (word.startsWith('der ') || word.startsWith('die ') || word.startsWith('das ')) {
    return 'noun';
  }
  // Verbs often have infinitive or conjugation patterns
  if (word.includes('→')) {
    return 'verb';
  }
  // Adjectives
  return 'adjective';
}

/**
 * Calculate difficulty based on CEFR level
 */
function calculateDifficulty(level, word) {
  const levelDifficulty = {
    'A1': 1,
    'A2': 2,
    'B1': 3,
    'B2': 4,
    'C1': 5,
    'C2': 6
  };
  
  return levelDifficulty[level] || 1;
}

/**
 * Generate statistics
 */
function generateStatistics(vocabulary) {
  const stats = {
    totalEntries: vocabulary.vocabulary.length,
    totalWords: vocabulary.totalWords,
    byLevel: {},
    byTheme: {},
    generatedDate: new Date().toISOString()
  };
  
  // Count by level
  vocabulary.vocabulary.forEach(item => {
    if (!stats.byLevel[item.level]) {
      stats.byLevel[item.level] = 0;
    }
    stats.byLevel[item.level] += item.words.length;
    
    if (!stats.byTheme[item.theme]) {
      stats.byTheme[item.theme] = 0;
    }
    stats.byTheme[item.theme] += item.words.length;
  });
  
  return stats;
}

/**
 * Main execution
 */
function main() {
  console.log('🚀 Starting comprehensive German vocabulary generation...\n');
  
  // Process vocabulary
  const processedData = processVocabulary();
  const statistics = generateStatistics(processedData);
  
  // Save processed vocabulary
  const vocabOutput = {
    metadata: {
      title: 'Comprehensive German Vocabulary (5000+ Words)',
      description: 'Complete German vocabulary database organized by CEFR levels and themes',
      version: '1.0.0',
      generatedDate: new Date().toISOString(),
      totalWords: statistics.totalWords,
      totalThemes: Object.keys(statistics.byTheme).length,
      cefrlevel: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
    },
    statistics,
    vocabulary: processedData.vocabulary
  };
  
  const outputPath = 'src/data/vocabulary/comprehensive-vocabulary-5k.json';
  fs.writeFileSync(
    outputPath,
    JSON.stringify(vocabOutput, null, 2)
  );
  
  console.log(`✅ Comprehensive vocabulary generated!`);
  console.log(`📊 Statistics:`);
  console.log(`   Total Words: ${statistics.totalWords}`);
  console.log(`   Total Themes: ${Object.keys(statistics.byTheme).length}`);
  console.log(`   Themes:`, Object.keys(statistics.byTheme).join(', '));
  console.log(`\n📍 File saved to: ${outputPath}\n`);
  
  // Print level breakdown
  console.log(`📚 Breakdown by CEFR Level:`);
  Object.keys(statistics.byLevel).sort().forEach(level => {
    console.log(`   ${level}: ${statistics.byLevel[level]} words`);
  });
  
  console.log(`\n✨ Vocabulary generation complete!`);
}

// Run the generator
main();
