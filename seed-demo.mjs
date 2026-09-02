import fs from 'fs'
import path from 'path'
import bcrypt from 'bcrypt'

const DATA_DIR = './data'
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json')

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

// Demo account details
const demoEmail = 'demo@deutschmeister.com'
const demoPassword = 'demo123456'
const demoName = 'Demo Learner'

async function seedDatabase() {
  try {
    console.log('🌱 Seeding Deutsch Meister database...\n')

    // Read or initialize users file
    let users = {}
    if (fs.existsSync(USERS_FILE)) {
      const content = fs.readFileSync(USERS_FILE, 'utf8')
      users = JSON.parse(content || '{}')
    }

    // Create demo account if it doesn't exist
    if (!users[demoEmail]) {
      const hashedPassword = await bcrypt.hash(demoPassword, 10)
      users[demoEmail] = {
        email: demoEmail,
        name: demoName,
        password: hashedPassword,
        createdAt: new Date().toISOString(),
      }
      fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2))
      console.log(`✅ Created demo account:`)
      console.log(`   Email: ${demoEmail}`)
      console.log(`   Password: ${demoPassword}`)
      console.log(`   Name: ${demoName}\n`)
    } else {
      console.log(`✅ Demo account already exists\n`)
    }

    // Initialize progress file
    let progress = {}
    if (fs.existsSync(PROGRESS_FILE)) {
      const content = fs.readFileSync(PROGRESS_FILE, 'utf8')
      progress = JSON.parse(content || '{}')
    }

    // Initialize demo progress if not exists
    if (!progress[demoEmail]) {
      progress[demoEmail] = {
        currentLevel: 'A1',
        hasCompletedPlacement: true,
        unlockedLevels: ['A1', 'A2', 'B1'],
        userProgress: {
          'a1-greetings': {
            completed: true,
            score: 95,
            lastAttempted: new Date().toISOString(),
          },
          'a1-pronouns': {
            completed: true,
            score: 85,
            lastAttempted: new Date().toISOString(),
          },
        },
        cardStats: {
          'hello': { interval: 3, ease: 2.5, nextReview: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() },
          'goodbye': { interval: 1, ease: 2.0, nextReview: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() },
        },
        streak: 5,
        lastVisit: new Date().toISOString(),
      }
      fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2))
      console.log(`✅ Initialized demo user progress\n`)
    } else {
      console.log(`✅ Demo user progress already initialized\n`)
    }

    console.log('🎉 Database seeding complete!')
    console.log(`\nData files:`)
    console.log(`  - ${USERS_FILE}`)
    console.log(`  - ${PROGRESS_FILE}`)
  } catch (err) {
    console.error('❌ Seeding failed:', err)
    process.exit(1)
  }
}

seedDatabase()
