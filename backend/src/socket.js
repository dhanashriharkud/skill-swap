const jwt = require('jsonwebtoken');
const { getPool } = require('./db/pool');
const { getCookieName } = require('./middleware/auth');

function parseCookieHeader(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  // Example: "token=...; other=..."
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function roomName(sessionId) {
  return `session:${sessionId}`;
}

async function assertSessionMember(pool, sessionId, userId) {
  const [rows] = await pool.query(
    `
    SELECT id, mentor_id, learner_id
    FROM sessions
    WHERE id = ?
    `,
    [sessionId]
  );

  const s = rows[0];
  if (!s) return null;
  if (Number(s.mentor_id) !== userId && Number(s.learner_id) !== userId) return null;
  return s;
}

async function insertMessage(pool, { sessionId, senderId, receiverId, message }) {
  const [result] = await pool.query(
    `
    INSERT INTO chat_messages (session_id, sender_id, receiver_id, message)
    VALUES (?, ?, ?, ?)
    `,
    [sessionId, senderId, receiverId, message]
  );
  const messageId = result.insertId;
  const [rows] = await pool.query(
    `
    SELECT id, session_id, sender_id, receiver_id, message, created_at
    FROM chat_messages
    WHERE id = ?
    `,
    [messageId]
  );
  return rows[0];
}

function socketAuthMiddleware(socket, next) {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return next(new Error('JWT_SECRET not configured'));

    const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
    const token = cookies[getCookieName()];
    if (!token) return next(new Error('unauthorized'));

    const payload = jwt.verify(token, secret);
    const userId = Number(payload.sub);
    if (!userId) return next(new Error('unauthorized'));

    socket.userId = userId;
    return next();
  } catch (e) {
    return next(new Error('unauthorized'));
  }
}

function registerSocketHandlers(io) {
  const pool = getPool();

  io.on('connection', (socket) => {
    // User joins their personal room for receiving broadcasts
    socket.join(`user:${socket.userId}`);

    socket.on('session:join', async ({ sessionId }) => {
      try {
        const sid = Number(sessionId);
        if (!Number.isFinite(sid)) return;

        const session = await assertSessionMember(pool, sid, socket.userId);
        if (!session) return;

        socket.join(roomName(sid));
        socket.activeSessionId = sid;

        // Optional: confirm join (frontend can ignore)
        socket.emit('session:joined', { sessionId: sid });
      } catch (e) {
        // ignore
      }
    });

    socket.on('message:send', async ({ sessionId, message }) => {
      try {
        const sid = Number(sessionId);
        if (!Number.isFinite(sid)) return;
        if (typeof message !== 'string') return;
        const trimmed = message.trim();
        if (!trimmed) return;
        if (trimmed.length > 2000) return;

        const session = await assertSessionMember(pool, sid, socket.userId);
        if (!session) return;

        const senderId = socket.userId;
        const receiverId = Number(session.mentor_id) === senderId ? Number(session.learner_id) : Number(session.mentor_id);

        const saved = await insertMessage(pool, {
          sessionId: sid,
          senderId,
          receiverId,
          message: trimmed,
        });

        io.to(roomName(sid)).emit('message:new', {
          id: saved.id,
          sessionId: saved.session_id,
          senderId: saved.sender_id,
          receiverId: saved.receiver_id,
          message: saved.message,
          createdAt: saved.created_at,
        });
      } catch (e) {
        // ignore to keep socket stable
      }
    });
  });
}

module.exports = { registerSocketHandlers, socketAuthMiddleware };

