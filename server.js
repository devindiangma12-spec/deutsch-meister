import express from 'express'
import cors from 'cors'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(cors())
app.use(express.json())

// Simple JSON file-based database
const DATA_DIR = path.join(__dirname, 'data')
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json')

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR)
}

// Initialize empty files if they don't exist
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify({}))
}
if (!fs.existsSync(PROGRESS_FILE)) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({}))
}

const JWT_SECRET = process.env.JWT_SECRET || 'deutsch-meister-secret-key-change-in-production'

// Helper functions to read/write JSON files
const readUsers = () => JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'))
const writeUsers = (data) => fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2))

const readProgress = () => JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8'))
const writeProgress = (data) => fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2))

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    return res.status(401).json({ error: 'No token provided' })
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.userId = decoded.userId
    req.email = decoded.email
    next()
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' })
  }
}

// ============= AUTH ENDPOINTS =============

// Sign up
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' })
    }

    const users = readUsers()
    if (users[email]) {
      return res.status(400).json({ error: 'User already exists' })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    users[email] = {
      email,
      name,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    }

    writeUsers(users)

    // Initialize empty progress for new user
    const progress = readProgress()
    progress[email] = {
      currentLevel: null,
      hasCompletedPlacement: false,
      unlockedLevels: [],
      userProgress: {},
      cardStats: {},
      streak: 0,
      lastVisit: new Date().toISOString(),
    }
    writeProgress(progress)

    // Generate token
    const token = jwt.sign({ userId: email, email }, JWT_SECRET, { expiresIn: '30d' })

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { email, name },
    })
  } catch (err) {
    console.error('Signup error:', err)
    res.status(500).json({ error: 'Signup failed' })
  }
})

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const users = readUsers()
    const user = users[email]

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Compare passwords
    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Generate token
    const token = jwt.sign({ userId: email, email }, JWT_SECRET, { expiresIn: '30d' })

    res.json({
      message: 'Login successful',
      token,
      user: { email: user.email, name: user.name },
    })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ error: 'Login failed' })
  }
})

// ============= PROGRESS ENDPOINTS =============

// Get user progress
app.get('/api/progress', verifyToken, (req, res) => {
  try {
    const progress = readProgress()
    const userProgress = progress[req.email] || {}

    res.json(userProgress)
  } catch (err) {
    console.error('Get progress error:', err)
    res.status(500).json({ error: 'Failed to get progress' })
  }
})

// Save user progress
app.post('/api/progress', verifyToken, (req, res) => {
  try {
    const { currentLevel, hasCompletedPlacement, unlockedLevels, userProgress, cardStats, streak } = req.body

    const progress = readProgress()
    progress[req.email] = {
      currentLevel: currentLevel || progress[req.email]?.currentLevel,
      hasCompletedPlacement: hasCompletedPlacement !== undefined ? hasCompletedPlacement : progress[req.email]?.hasCompletedPlacement,
      unlockedLevels: unlockedLevels || progress[req.email]?.unlockedLevels || [],
      userProgress: userProgress || progress[req.email]?.userProgress || {},
      cardStats: cardStats || progress[req.email]?.cardStats || {},
      streak: streak !== undefined ? streak : progress[req.email]?.streak || 0,
      lastVisit: new Date().toISOString(),
    }

    writeProgress(progress)

    res.json({
      message: 'Progress saved successfully',
      progress: progress[req.email],
    })
  } catch (err) {
    console.error('Save progress error:', err)
    res.status(500).json({ error: 'Failed to save progress' })
  }
})

// ============= HEALTH CHECK =============

app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running' })
})

// Start server
const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`🎓 Deutsch Meister Server running on http://localhost:${PORT}`)
})
