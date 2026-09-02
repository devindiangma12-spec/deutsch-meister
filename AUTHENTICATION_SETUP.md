# Deutsch Meister - Authentication & User Progress Setup

## Backend Installation

The app now requires a Node.js backend server to handle user authentication and store progress.

### Prerequisites
- Node.js 14+ installed
- npm installed

### Installation Steps

1. **Install Server Dependencies**:
```bash
cd deutsch-meister
npm install express cors bcrypt jsonwebtoken
```

Or install all dependencies:
```bash
npm install
```

2. **Create .env file** (optional):
```bash
cp .env.example .env
```

3. **Start Both Services**:

**Option A: Run in Separate Terminals**

Terminal 1 - Start Backend Server:
```bash
npm run server
```
Server will run on `http://localhost:5000`

Terminal 2 - Start Frontend Dev Server:
```bash
npm run dev
```
Frontend will run on `http://localhost:5173`

**Option B: Run Both Together**:
```bash
npm install -D concurrently
npm run dev:full
```

## Features

### User Authentication
- 🔐 Secure login/signup with bcrypt password hashing
- 🔑 JWT token-based authentication (30-day expiration)
- 📧 Email-based user accounts

### Progress Persistence
- ☁️ All progress automatically synced to server
- 📱 Seamless sync between browser and cloud
- 🔄 Real-time progress updates
- 📊 Access progress from any device

### Data Stored on Server
- `currentLevel` - User's current CEFR level
- `hasCompletedPlacement` - Placement test status
- `unlockedLevels` - Array of accessible levels
- `userProgress` - Detailed lesson progress
- `cardStats` - Spaced repetition algorithm state
- `streak` - Daily learning streak
- `lastVisit` - Last activity timestamp

## API Endpoints

### Authentication

**POST /api/auth/signup**
- Create new account
- Payload: `{ email, password, name }`
- Returns: `{ token, user }`

**POST /api/auth/login**
- Login to account
- Payload: `{ email, password }`
- Returns: `{ token, user }`

### Progress

**GET /api/progress**
- Get user's progress
- Headers: `Authorization: Bearer {token}`
- Returns: User progress object

**POST /api/progress**
- Save/update user's progress
- Headers: `Authorization: Bearer {token}`
- Payload: Progress data
- Returns: Updated progress object

## Database

The server uses JSON files for simplicity:
- `data/users.json` - User accounts with hashed passwords
- `data/progress.json` - User progress by email

For production, consider upgrading to:
- MongoDB
- PostgreSQL
- Firebase Firestore

## Demo Account

**Email**: `test@example.com`  
**Password**: `password123`

Create this account by signing up, or it will be created on first login attempt if you modify the server code.

## Environment Variables

Create a `.env` file in the project root:

```
VITE_API_URL=http://localhost:5000
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
```

## Troubleshooting

**Error: "Connection error. Make sure the server is running."**
- Make sure the backend server is running on port 5000
- Run: `npm run server`

**Error: "User already exists"**
- Clear `data/users.json` and restart, or use a different email

**CORS Error**
- Backend is not running or using wrong port
- Check that both frontend (5173) and backend (5000) are accessible

**Progress not syncing**
- Check browser console for errors (F12)
- Verify token is being saved to localStorage
- Ensure backend is running

## Next Steps

1. Replace JSON file storage with real database
2. Add email verification
3. Add password reset functionality
4. Add user profile editing
5. Add export/backup of progress
6. Add leaderboards or study groups
