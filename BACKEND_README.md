# CampusConnect — Backend API

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Create .env file
cp .env.example .env
# Edit .env with your PostgreSQL password and Groq API key

# 3. Setup database
npx prisma db push

# 4. Seed sample data
node prisma/seed.js

# 5. Start server
npm run dev
```

## API runs at: http://localhost:4000

## All API Routes
- GET    /                          → Health check
- POST   /api/auth/register         → Create account
- POST   /api/auth/login            → Login
- GET    /api/auth/me               → Get current user
- GET    /api/opportunities         → List all opportunities
- GET    /api/opportunities/:id     → Single opportunity
- POST   /api/saved/toggle          → Save/unsave
- GET    /api/saved                 → Get saved items
- GET    /api/tracker               → Get kanban board
- POST   /api/tracker               → Add to tracker
- PATCH  /api/tracker/:id           → Move card stage
- GET    /api/profile               → Get profile
- PATCH  /api/profile               → Update profile
- GET    /api/messages/:contactId   → Get messages
- POST   /api/messages              → Send message
- GET    /api/notifications         → Get notifications
- GET    /api/leaderboard           → Leaderboard
- POST   /api/ai/linkedin           → Generate LinkedIn post
- POST   /api/ai/coverletter        → Generate cover letter
- POST   /api/ai/interview          → Interview prep guide
- POST   /api/ai/resume             → Resume analyzer
