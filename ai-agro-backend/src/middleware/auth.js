const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'satyam-agro-dev-secret-key';
const JWT_EXPIRES_IN = '4h';
const REFRESH_EXPIRES_IN_DAYS = 30;

/**
 * Generate a JWT access token
 */
function generateAccessToken(user) {
  return jwt.sign(
    { userId: user.id, phone: user.phone, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Generate a random refresh token string
 */
function generateRefreshTokenString() {
  const crypto = require('crypto');
  return crypto.randomBytes(40).toString('hex');
}

/**
 * Middleware: Verify JWT and attach user to req
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { userId, phone, role }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(403).json({ error: 'Invalid token' });
  }
}

/**
 * Middleware: Check for admin role
 */
function adminMiddleware(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  generateAccessToken,
  generateRefreshTokenString,
  authMiddleware,
  adminMiddleware,
  JWT_SECRET,
  REFRESH_EXPIRES_IN_DAYS,
};
