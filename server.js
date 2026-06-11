/**
 * ╔══════════════════════════════════════════════════════╗
 * ║   CampusConnect — Backend API Server                 ║
 * ║   Final Year Project — Sharda University 2026        ║
 * ║   Team: Tejas Kumar · Ayush Singh · Himanshu Singh   ║
 * ╚══════════════════════════════════════════════════════╝
 * 
 * Run: npm run dev
 * API: http://localhost:4000
 */

require("dotenv").config();
const express    = require("express");
const http       = require("http");
const { Server } = require("socket.io");
const cors       = require("cors");
const bcrypt     = require("bcryptjs");
const jwt        = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

// ── App Setup ──────────────────────────────────────────
const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});
const prisma = new PrismaClient();
const PORT   = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "campusconnect-dev-secret";

// ── Middleware ─────────────────────────────────────────
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Auth Middleware ────────────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token provided" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

// ══════════════════════════════════════════════════════
//  ROOT — Health Check
// ══════════════════════════════════════════════════════
app.get("/", (req, res) => {
  res.json({
    status:  "✅ CampusConnect API is running!",
    version: "1.0.0",
    project: "CampusConnect — Student Career Hub",
    team:    "Sharda University FYP 2026",
    routes: {
      auth:          "/api/auth/register  /api/auth/login",
      opportunities: "/api/opportunities",
      saved:         "/api/saved",
      tracker:       "/api/tracker",
      messages:      "/api/messages/:contactId",
      profile:       "/api/profile",
      ai:            "/api/ai/linkedin  /api/ai/coverletter  /api/ai/interview",
      leaderboard:   "/api/leaderboard",
    }
  });
});

// ══════════════════════════════════════════════════════
//  AUTH ROUTES
// ══════════════════════════════════════════════════════

// POST /api/auth/register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, college, branch, year } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: "Name, email and password are required" });

    if (password.length < 8)
      return res.status(400).json({ error: "Password must be at least 8 characters" });

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing)
      return res.status(409).json({ error: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, college, branch, year }
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: "30d" }
    );

    res.status(201).json({
      message: "Account created successfully!",
      token,
      user: { id: user.id, name: user.name, email: user.email, college: user.college }
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: "Email and password required" });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(401).json({ error: "No account found with this email" });

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid)
      return res.status(401).json({ error: "Wrong password" });

    const token = jwt.sign(
      { userId: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: "30d" }
    );

    res.json({
      message: "Login successful!",
      token,
      user: {
        id: user.id, name: user.name, email: user.email,
        college: user.college, branch: user.branch, year: user.year
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

// GET /api/auth/me
app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true, name: true, email: true, college: true,
        branch: true, year: true, cgpa: true, bio: true,
        linkedin: true, github: true, avatar: true, enrollNo: true
      }
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  OPPORTUNITIES ROUTES
// ══════════════════════════════════════════════════════

// GET /api/opportunities
app.get("/api/opportunities", async (req, res) => {
  try {
    const { category, domain, mode, search, page = 1, limit = 20 } = req.query;

    const where = {
      deadline: { gte: new Date() },
      ...(category && category !== "All" && { category }),
      ...(domain   && domain   !== "All" && { domain }),
      ...(mode     && mode     !== "All" && { mode }),
      ...(search && {
        OR: [
          { title:       { contains: search, mode: "insensitive" } },
          { company:     { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ]
      })
    };

    const [total, opportunities] = await Promise.all([
      prisma.opportunity.count({ where }),
      prisma.opportunity.findMany({
        where,
        orderBy: [{ featured: "desc" }, { deadline: "asc" }],
        skip:  (Number(page) - 1) * Number(limit),
        take:  Number(limit)
      })
    ]);

    res.json({
      data:  opportunities,
      total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit))
    });
  } catch (err) {
    console.error("Opportunities error:", err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/opportunities/:id
app.get("/api/opportunities/:id", async (req, res) => {
  try {
    const opp = await prisma.opportunity.findUnique({ where: { id: req.params.id } });
    if (!opp) return res.status(404).json({ error: "Opportunity not found" });
    res.json(opp);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  SAVED ITEMS ROUTES
// ══════════════════════════════════════════════════════

// POST /api/saved/toggle
app.post("/api/saved/toggle", authMiddleware, async (req, res) => {
  try {
    const { opportunityId } = req.body;
    const userId = req.user.userId;

    const existing = await prisma.savedItem.findFirst({
      where: { userId, opportunityId }
    });

    if (existing) {
      await prisma.savedItem.delete({ where: { id: existing.id } });
      res.json({ saved: false, message: "Removed from saved" });
    } else {
      await prisma.savedItem.create({ data: { userId, opportunityId } });
      res.json({ saved: true, message: "Saved successfully!" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/saved
app.get("/api/saved", authMiddleware, async (req, res) => {
  try {
    const items = await prisma.savedItem.findMany({
      where:   { userId: req.user.userId },
      include: { opportunity: true },
      orderBy: { savedAt: "desc" }
    });
    res.json(items.map(i => i.opportunity));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  APPLICATION TRACKER ROUTES
// ══════════════════════════════════════════════════════

// GET /api/tracker
app.get("/api/tracker", authMiddleware, async (req, res) => {
  try {
    const apps = await prisma.application.findMany({
      where:   { userId: req.user.userId },
      include: { opportunity: true },
      orderBy: { updatedAt: "desc" }
    });

    // Group by stage
    const grouped = { interested: [], applied: [], review: [], selected: [] };
    apps.forEach(a => {
      if (grouped[a.stage]) grouped[a.stage].push(a);
    });

    res.json(grouped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tracker
app.post("/api/tracker", authMiddleware, async (req, res) => {
  try {
    const { opportunityId, stage = "interested", notes } = req.body;
    const userId = req.user.userId;

    const app = await prisma.application.upsert({
      where:  { userId_opportunityId: { userId, opportunityId } },
      create: { userId, opportunityId, stage, notes },
      update: { stage, notes, updatedAt: new Date() },
      include: { opportunity: true }
    });

    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/tracker/:id
app.patch("/api/tracker/:id", authMiddleware, async (req, res) => {
  try {
    const { stage, notes } = req.body;
    const validStages = ["interested", "applied", "review", "selected"];

    if (!validStages.includes(stage))
      return res.status(400).json({ error: "Invalid stage. Use: interested, applied, review, selected" });

    const app = await prisma.application.update({
      where: { id: req.params.id },
      data:  { stage, notes, updatedAt: new Date() }
    });

    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  PROFILE ROUTES
// ══════════════════════════════════════════════════════

// GET /api/profile
app.get("/api/profile", authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where:  { id: req.user.userId },
      select: {
        id: true, name: true, email: true, college: true, branch: true,
        year: true, cgpa: true, bio: true, linkedin: true, github: true,
        avatar: true, enrollNo: true, phone: true, createdAt: true
      }
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/profile
app.patch("/api/profile", authMiddleware, async (req, res) => {
  try {
    const { name, college, branch, year, cgpa, bio, linkedin, github, phone, enrollNo } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data:  { name, college, branch, year, cgpa, bio, linkedin, github, phone, enrollNo }
    });

    res.json({ message: "Profile updated!", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  MESSAGES ROUTES
// ══════════════════════════════════════════════════════

// GET /api/messages/:contactId
app.get("/api/messages/:contactId", authMiddleware, async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: req.user.userId, receiverId: req.params.contactId },
          { senderId: req.params.contactId, receiverId: req.user.userId }
        ]
      },
      orderBy: { createdAt: "asc" }
    });

    // Mark as read
    await prisma.message.updateMany({
      where: { receiverId: req.user.userId, senderId: req.params.contactId, read: false },
      data:  { read: true }
    });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages
app.post("/api/messages", authMiddleware, async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    if (!receiverId || !content)
      return res.status(400).json({ error: "receiverId and content required" });

    const msg = await prisma.message.create({
      data: { senderId: req.user.userId, receiverId, content }
    });

    // Emit via WebSocket to receiver
    io.to(receiverId).emit("new_message", msg);

    res.json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  NOTIFICATIONS ROUTES
// ══════════════════════════════════════════════════════

// GET /api/notifications
app.get("/api/notifications", authMiddleware, async (req, res) => {
  try {
    const notifs = await prisma.notification.findMany({
      where:   { userId: req.user.userId },
      orderBy: { createdAt: "desc" },
      take:    20
    });
    res.json(notifs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/notifications/read-all
app.patch("/api/notifications/read-all", authMiddleware, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.userId },
      data:  { read: true }
    });
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  LEADERBOARD ROUTE
// ══════════════════════════════════════════════════════

// GET /api/leaderboard
app.get("/api/leaderboard", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, name: true, college: true, avatar: true,
        _count: { select: { applications: true, savedItems: true } }
      },
      take: 20
    });

    const ranked = users
      .map((u, i) => ({
        rank:    i + 1,
        name:    u.name,
        college: u.college || "Unknown College",
        avatar:  u.avatar || u.name.slice(0, 2).toUpperCase(),
        apps:    u._count.applications,
        saves:   u._count.savedItems,
        points:  u._count.applications * 100 + u._count.savedItems * 10
      }))
      .sort((a, b) => b.points - a.points)
      .map((u, i) => ({ ...u, rank: i + 1 }));

    res.json(ranked);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  AI TOOLS ROUTES (Groq API - Free)
// ══════════════════════════════════════════════════════

async function callGroq(prompt) {
  const key = process.env.GROQ_API_KEY;
  if (!key || key === "gsk_your_groq_key_here")
    throw new Error("GROQ_API_KEY not set in .env file");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${key}`
    },
    body: JSON.stringify({
      model:      "llama-3.3-70b-versatile",
      messages:   [{ role: "user", content: prompt }],
      max_tokens: 1200,
      temperature: 0.85
    })
  });

  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices[0].message.content;
}

// POST /api/ai/linkedin
app.post("/api/ai/linkedin", authMiddleware, async (req, res) => {
  try {
    const { achievement, tone = "Professional", name } = req.body;
    if (!achievement) return res.status(400).json({ error: "achievement is required" });

    const result = await callGroq(
      `Write a LinkedIn post for a college student.\nAchievement: ${achievement}\nStudent: ${name || "Engineering student"}\nTone: ${tone}\n150-220 words, 2-3 emojis, 4-6 hashtags at end. Genuine first-person voice. Write ONLY the post.`
    );
    res.json({ post: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/coverletter
app.post("/api/ai/coverletter", authMiddleware, async (req, res) => {
  try {
    const { job, background, why } = req.body;
    if (!job || !background) return res.status(400).json({ error: "job and background required" });

    const result = await callGroq(
      `Write an ATS-optimized cover letter.\nJob: ${job}\nCandidate: ${background}\nWhy: ${why || ""}\nStart with "Dear Hiring Manager,". 3 paragraphs, 200-280 words. Professional. Write ONLY the letter.`
    );
    res.json({ letter: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/interview
app.post("/api/ai/interview", authMiddleware, async (req, res) => {
  try {
    const { company, role, focus = "All Rounds" } = req.body;
    if (!company || !role) return res.status(400).json({ error: "company and role required" });

    const result = await callGroq(
      `Interview prep guide for ${company} - ${role} - Focus: ${focus}\n1. 5-7 likely questions\n2. STAR method answers for 2 questions\n3. ${company} culture tips\n4. Technical topics to study\n5. 3 questions to ask interviewer\nUse emojis for sections. Be specific to ${company}.`
    );
    res.json({ guide: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/resume
app.post("/api/ai/resume", authMiddleware, async (req, res) => {
  try {
    const { resumeText, targetRole = "Software Engineer" } = req.body;
    if (!resumeText) return res.status(400).json({ error: "resumeText is required" });

    const result = await callGroq(
      `Analyze this resume for ${targetRole} role:\n${resumeText}\nProvide:\n📊 ATS Score /100 with reasoning\n✅ Top 5 strengths\n⚠️ Top 5 improvements\n🔑 Missing keywords\nBe specific and actionable.`
    );
    res.json({ analysis: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════
//  WEBSOCKET - Real-time Messaging
// ══════════════════════════════════════════════════════
io.on("connection", (socket) => {
  console.log("🔌 User connected:", socket.id);

  socket.on("join", (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their room`);
  });

  socket.on("send_message", ({ to, message }) => {
    io.to(to).emit("new_message", message);
  });

  socket.on("typing", ({ to, from }) => {
    io.to(to).emit("user_typing", { from });
  });

  socket.on("disconnect", () => {
    console.log("🔌 User disconnected:", socket.id);
  });
});

// ══════════════════════════════════════════════════════
//  404 Handler
// ══════════════════════════════════════════════════════
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
    available: "GET / for all available routes"
  });
});

// ══════════════════════════════════════════════════════
//  START SERVER
// ══════════════════════════════════════════════════════
server.listen(PORT, async () => {
  console.log(`\n╔════════════════════════════════════════╗`);
  console.log(`║  🎓 CampusConnect API Server           ║`);
  console.log(`║  ✅ Running at http://localhost:${PORT}   ║`);
  console.log(`║  📚 Sharda University FYP 2026         ║`);
  console.log(`╚════════════════════════════════════════╝\n`);

  try {
    await prisma.$connect();
    console.log("✅ Database connected successfully!");
  } catch (err) {
    console.log("⚠️  Database not connected. Run: npx prisma db push");
    console.log("   Error:", err.message);
  }
});
