const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { getConfig } = require('../config/env');
const { isAdminRole, normalizeRole, requirePermission, requireAdminAccess } = require('../lib/rbac');

const ACCESS_COOKIE = 'agro_access_token';
const REFRESH_COOKIE = 'agro_refresh_token';

function generateAccessToken(user) {
  const config = getConfig();
  return jwt.sign(
    {
      userId: user.id,
      phone: user.phone || null,
      email: user.email || null,
      role: normalizeRole(user.role || 'farmer'),
      language: user.language || 'en',
      tokenType: 'access',
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

/**
 * Short-lived signed challenge token used between password verification and email OTP
 * (or during unverified signup email verification). Rejected by authMiddleware!
 */
function generateChallengeToken({ userId, email, purpose, expiresIn = '15m' }) {
  const config = getConfig();
  return jwt.sign(
    { userId, email, purpose, tokenType: 'challenge' },
    config.jwtSecret,
    { expiresIn }
  );
}

function verifyChallengeToken(token, expectedPurpose) {
  const config = getConfig();
  const decoded = jwt.verify(token, config.jwtSecret);
  if (decoded.tokenType !== 'challenge' || decoded.purpose !== expectedPurpose) {
    const err = new Error('Invalid verification challenge token');
    err.status = 401;
    err.code = 'SESSION_EXPIRED';
    throw err;
  }
  return decoded;
}

function generateRefreshTokenString() {
  return crypto.randomBytes(40).toString('hex');
}

function getRefreshExpiryDays() {
  return getConfig().refreshExpiresInDays;
}

function setAuthCookies(res, accessToken, refreshToken) {
  const config = getConfig();
  const baseOpts = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    path: '/',
  };
  if (accessToken) {
    res.cookie(ACCESS_COOKIE, accessToken, { ...baseOpts, maxAge: 4 * 60 * 60 * 1000 });
  }
  if (refreshToken) {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...baseOpts,
      maxAge: getRefreshExpiryDays() * 24 * 60 * 60 * 1000,
    });
  }
}

function clearAuthCookies(res) {
  const config = getConfig();
  const baseOpts = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE, baseOpts);
  res.clearCookie(REFRESH_COOKIE, baseOpts);
}

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[ACCESS_COOKIE]) {
    return req.cookies[ACCESS_COOKIE];
  }
  return null;
}

function authMiddleware(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const config = getConfig();
    const decoded = jwt.verify(token, config.jwtSecret);
    if (decoded.tokenType === 'challenge') {
      return res.status(401).json({ error: 'Verification required before accessing this resource.', code: 'SESSION_EXPIRED' });
    }
    req.user = {
      ...decoded,
      role: normalizeRole(decoded.role),
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'SESSION_EXPIRED' });
    }
    return res.status(403).json({ error: 'Invalid token', code: 'INVALID_TOKEN' });
  }
}

function optionalAuthMiddleware(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, getConfig().jwtSecret);
      if (decoded.tokenType !== 'challenge') {
        req.user = { ...decoded, role: normalizeRole(decoded.role) };
      }
    } catch {
      // ignore invalid optional tokens
    }
  }
  next();
}

function adminMiddleware(req, res, next) {
  if (!req.user || !isAdminRole(req.user.role)) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  generateAccessToken,
  generateChallengeToken,
  verifyChallengeToken,
  generateRefreshTokenString,
  getRefreshExpiryDays,
  setAuthCookies,
  clearAuthCookies,
  authMiddleware,
  optionalAuthMiddleware,
  adminMiddleware,
  requirePermission,
  requireAdminAccess,
  REFRESH_EXPIRES_IN_DAYS: 30,
};
