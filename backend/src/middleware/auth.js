const jwt = require('jsonwebtoken');

function getCookieName() {
  return process.env.COOKIE_NAME || 'token';
}

function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[getCookieName()];
    if (!token) return res.status(401).json({ message: 'Not authenticated' });

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ message: 'JWT_SECRET not configured' });

    const payload = jwt.verify(token, secret);
    // We store user id under `sub`.
    req.user = { id: Number(payload.sub) };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

module.exports = { requireAuth, getCookieName };

