const path = require('path');
const { loadEnv } = require('./utils/loadEnv');
// MUST load env before requiring any routes or services
loadEnv(path.join(__dirname, '..', '.env'));

const http = require('http');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');

const { getPool } = require('./db/pool');

const authRoutes = require('./routes/auth');
const skillsRoutes = require('./routes/skills');
const mentorsRoutes = require('./routes/mentors');
const timeslotsRoutes = require('./routes/timeslots');
const bookingsRoutes = require('./routes/bookings');
const sessionsRoutes = require('./routes/sessions');
const reviewsRoutes = require('./routes/reviews');
const chatRoutes = require('./routes/chat');

const { registerSocketHandlers, socketAuthMiddleware } = require('./socket');
const { seedDemoData } = require('./seed-demo-data');

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
  })
);

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/mentors', mentorsRoutes);
app.use('/api/timeslots', timeslotsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/chat', chatRoutes);

// Ensure DB connection can be made at startup and seed demo mentors if needed.
async function ensureDemoData() {
  const pool = getPool();
  try {
    const [mentorRows] = await pool.query(`SELECT 1 FROM user_skills WHERE type = 'offer' LIMIT 1`);
    const [sessionRows] = await pool.query(`SELECT 1 FROM sessions LIMIT 1`);

    if (!mentorRows[0] || !sessionRows[0]) {
      console.log('[backend] demo data missing, seeding demo data...');
      await seedDemoData(pool);
      console.log('[backend] demo data seeded');
    }
  } catch (err) {
    console.error('[backend] demo seed failed:', err.message || err);
  }
}

getPool()
  .getConnection()
  .then(async (c) => {
    c.release();
    console.log('[backend] MySQL connected');
    await ensureDemoData();
  })
  .catch((err) => {
    console.error('[backend] MySQL connection failed:', err.message);
  });

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: FRONTEND_ORIGIN,
    credentials: true,
  },
});

// Attach io to app for access in routes
app.set('io', io);

io.use(socketAuthMiddleware);
registerSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`[backend] running on http://localhost:${PORT}`);
});

