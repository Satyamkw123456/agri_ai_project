const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { getConfig } = require('../config/env');
const {
  sendOtpSms,
  getOtpAvailability,
  hashOtpCode,
  verifyOtpHash,
  maskPhone,
} = require('../lib/sms');
const {
  normalizeEmail,
  maskEmail,
  hashEmailOtpCode,
  verifyEmailOtpHash,
  getEmailAvailability,
  sendEmailOtp,
} = require('../lib/email');
const { normalizeRole, isAdminRole, getPermissionsForRole } = require('../lib/rbac');
const { logAudit, trackEvent } = require('../lib/telemetry');
const {
  REFRESH_COOKIE,
  generateAccessToken,
  generateChallengeToken,
  verifyChallengeToken,
  generateRefreshTokenString,
  getRefreshExpiryDays,
  setAuthCookies,
  clearAuthCookies,
  authMiddleware,
} = require('../middleware/auth');

const router = express.Router();

function normalizePhoneInput(raw) {
  const digits = String(raw || '').replace(/[\s\-()]/g, '');
  if (/^\+91\d{10}$/.test(digits)) return digits.slice(3);
  if (/^91\d{10}$/.test(digits)) return digits.slice(2);
  if (/^0\d{10}$/.test(digits)) return digits.slice(1);
  return digits;
}

const phoneSchema = z.object({
  phone: z
    .string()
    .transform(normalizePhoneInput)
    .pipe(z.string().regex(/^[6-9]\d{9}$|^\+?\d{10,15}$/, 'Valid 10-digit mobile number required')),
});

const verifySchema = z.object({
  phone: z.string().transform(normalizePhoneInput).pipe(z.string().min(10).max(15)),
  otp: z.string().trim().length(6, 'OTP must be 6 digits'),
});

const optionalPhoneField = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    const cleaned = normalizePhoneInput(val || '');
    return cleaned === '' ? null : cleaned;
  })
  .refine((val) => val === null || /^[6-9]\d{9}$|^\+?\d{10,15}$/.test(val), {
    message: 'Valid 10-digit mobile number required',
  });

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: optionalPhoneField.optional(),
  email: z.string().trim().email('Valid email address required').optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128).optional().or(z.literal('')),
  state: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
  farmSize: z.union([z.number(), z.string(), z.null()]).optional(),
});

const emailOtpRequestSchema = z.object({
  email: z.string().trim().email('Valid email address required').optional(),
  challengeToken: z.string().trim().min(10).optional(),
});

const emailOtpVerifySchema = z.object({
  email: z.string().trim().email('Valid email address required').optional(),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  challengeToken: z.string().trim().min(10).optional(),
});

const changeEmailSchema = z.object({
  newEmail: z.string().trim().email('Valid email address required'),
  challengeToken: z.string().trim().min(10).optional(),
});

const forgotPasswordEmailSchema = z.object({
  email: z.string().trim().email('Valid email address required'),
});

const resetPasswordEmailSchema = z.object({
  email: z.string().trim().email('Valid email address required'),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const onboardingUpdateSchema = z.object({
  step: z.number().int().min(0).max(7).optional(),
  completed: z.boolean().optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
});

const passwordLoginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or phone number required').max(150),
  password: z.string().min(1, 'Password is required').max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const profileSchema = z.object({
  name: z.string().trim().max(100).optional(),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  village: z.string().trim().max(100).optional(),
  taluka: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
  farmSize: z.union([z.number(), z.string(), z.null()]).optional(),
  mainCrops: z.string().trim().max(300).optional(),
  areaUnit: z.enum(['acres', 'hectares', 'guntha']).optional(),
  tempUnit: z.enum(['C', 'F']).optional(),
  defaultFarmId: z.string().trim().nullable().optional(),
  notificationPrefs: z
    .object({
      weatherAlerts: z.boolean().optional(),
      calendarReminders: z.boolean().optional(),
      pestAlerts: z.boolean().optional(),
      marketAlerts: z.boolean().optional(),
    })
    .optional(),
  consentPrefs: z
    .object({
      analytics: z.boolean().optional(),
      dataRetention: z.boolean().optional(),
      marketing: z.boolean().optional(),
    })
    .optional(),
});

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function serializeUser(user) {
  const role = normalizeRole(user.role);
  return {
    id: user.id,
    phone: user.phone || null,
    email: user.email || null,
    emailVerified: Boolean(user.emailVerified),
    emailVerifiedAt: user.emailVerifiedAt || null,
    name: user.name,
    village: user.village,
    taluka: user.taluka,
    district: user.district,
    state: user.state,
    language: user.language,
    role,
    status: user.status || 'active',
    permissions: getPermissionsForRole(role),
    farmSize: user.farmSize,
    mainCrops: user.mainCrops,
    areaUnit: user.areaUnit || 'acres',
    tempUnit: user.tempUnit || 'C',
    defaultFarmId: user.defaultFarmId || null,
    onboardingStep: typeof user.onboardingStep === 'number' ? user.onboardingStep : 0,
    onboardingCompleted: Boolean(user.onboardingCompleted),
    notificationPrefs: parseJsonSafe(user.notificationPrefs, {
      weatherAlerts: true,
      calendarReminders: true,
      pestAlerts: true,
      marketAlerts: false,
    }),
    consentPrefs: parseJsonSafe(user.consentPrefs, {
      analytics: true,
      dataRetention: true,
      marketing: false,
    }),
    hasPassword: Boolean(user.passwordHash),
  };
}

async function issueSession(user, req, res) {
  const accessToken = generateAccessToken(user);
  const refreshTokenStr = generateRefreshTokenString();
  const refreshExpiresAt = new Date(Date.now() + getRefreshExpiryDays() * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: {
      token: refreshTokenStr,
      userId: user.id,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 200) || null,
      ipAddress: req.ip || null,
      expiresAt: refreshExpiresAt,
    },
  });

  await prisma.user
    .update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    })
    .catch(() => {});

  setAuthCookies(res, accessToken, refreshTokenStr);
  return { accessToken, refreshToken: refreshTokenStr };
}

const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_HOURLY_LIMIT_PER_PHONE = 5;
const OTP_HOURLY_LIMIT_PER_EMAIL = 5;
const OTP_MAX_ATTEMPTS = 5;
const OTP_LOGIN_EXPIRY_MS = 5 * 60 * 1000;
const EMAIL_VERIFY_EXPIRY_MS = 10 * 60 * 1000;
const OTP_RESET_EXPIRY_MS = 10 * 60 * 1000;

async function enforceEmailOtpRateLimits(email) {
  const normalized = normalizeEmail(email);
  const now = Date.now();
  const latest = await prisma.emailOtp.findFirst({
    where: { email: normalized },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  });
  if (latest) {
    const elapsed = now - new Date(latest.createdAt).getTime();
    if (elapsed < OTP_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
      return {
        blocked: true,
        status: 429,
        code: 'OTP_RATE_LIMITED',
        retryAfterSeconds,
        error: `Please wait ${retryAfterSeconds} seconds before requesting another email code.`,
      };
    }
  }
  const hourAgo = new Date(now - 60 * 60 * 1000);
  const recentCount = await prisma.emailOtp.count({
    where: { email: normalized, createdAt: { gte: hourAgo } },
  });
  if (recentCount >= OTP_HOURLY_LIMIT_PER_EMAIL) {
    return {
      blocked: true,
      status: 429,
      code: 'OTP_RATE_LIMITED',
      retryAfterSeconds: 600,
      error: 'Too many verification code requests for this email. Please wait before trying again.',
    };
  }
  return { blocked: false };
}

async function createAndSendEmailOtp({ user, email, purpose, expiryMs, req }) {
  const config = getConfig();
  const availability = getEmailAvailability();
  if (!availability.available) {
    return { sent: false, available: false, reason: availability.reason };
  }

  const normalized = normalizeEmail(email);
  const code =
    config.isProduction || availability.provider === 'brevo'
      ? String(crypto.randomInt(100000, 1000000))
      : String(process.env.DEV_EMAIL_OTP_CODE || crypto.randomInt(100000, 1000000));

  const expiresAt = new Date(Date.now() + expiryMs);

  // Invalidate older unverified OTPs for same email+purpose
  await prisma.emailOtp.updateMany({
    where: { email: normalized, purpose, verified: false },
    data: { verified: true },
  });

  const record = await prisma.emailOtp.create({
    data: {
      email: normalized,
      code: hashEmailOtpCode(normalized, purpose, code),
      purpose,
      expiresAt,
      ipAddress: req?.ip || null,
      userId: user?.id || null,
    },
  });

  try {
    await sendEmailOtp({
      to: normalized,
      code,
      purpose,
      language: user?.language || 'en',
      expiryMinutes: Math.round(expiryMs / 60000),
    });
  } catch (mailErr) {
    await prisma.emailOtp.update({ where: { id: record.id }, data: { verified: true } }).catch(() => {});
    await logAudit({
      actorId: user?.id || null,
      action: 'EMAIL_OTP_DELIVERY_FAILED',
      resourceType: 'email_otp',
      outcome: 'failure',
      reason: mailErr.code || mailErr.message,
      correlationId: req?.correlationId,
      ipAddress: req?.ip,
    });
    return {
      sent: false,
      available: true,
      error: 'Unable to send the verification email right now. Please try again shortly.',
      code: mailErr.code || 'EMAIL_DELIVERY_FAILED',
    };
  }

  await logAudit({
    actorId: user?.id || null,
    action: 'EMAIL_OTP_SENT',
    resourceType: 'email_otp',
    outcome: 'success',
    metadata: JSON.stringify({ provider: availability.provider, purpose, email: maskEmail(normalized) }),
    correlationId: req?.correlationId,
    ipAddress: req?.ip,
  });

  return {
    sent: true,
    available: true,
    provider: availability.provider,
    cooldownSeconds: 60,
    expiresInSeconds: Math.floor(expiryMs / 1000),
    ...(!config.isProduction && availability.provider === 'stub' && { devOtp: code }),
  };
}

async function resolveEmailChallengeUser(req, challengeToken) {
  if (challengeToken) {
    try {
      const decoded = verifyChallengeToken(challengeToken, 'email_verify_challenge');
      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      return user;
    } catch {
      return null;
    }
  }
  const authHeader = req.headers.authorization;
  const jwtLib = require('jsonwebtoken');
  const token =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : req.cookies?.agro_access_token || null;
  if (!token) return null;
  try {
    const decoded = jwtLib.verify(token, getConfig().jwtSecret);
    if (decoded.tokenType === 'challenge') return null;
    return await prisma.user.findUnique({ where: { id: decoded.userId } });
  } catch {
    return null;
  }
}

async function validateEmailOtpCode(email, purpose, otp, req) {
  const normalized = normalizeEmail(email);
  const latestAny = await prisma.emailOtp.findFirst({
    where: { email: normalized, purpose, verified: false },
    orderBy: { createdAt: 'desc' },
  });

  if (!latestAny) {
    return { ok: false, status: 400, code: 'INVALID_OTP', error: 'Invalid verification code. Please check the code or request a new one.' };
  }

  if (latestAny.expiresAt <= new Date()) {
    return { ok: false, status: 400, code: 'OTP_EXPIRED', error: 'This verification code has expired. Please request a new code.' };
  }

  if ((latestAny.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    await prisma.emailOtp.update({ where: { id: latestAny.id }, data: { verified: true } }).catch(() => {});
    return { ok: false, status: 429, code: 'OTP_MAX_ATTEMPTS', error: 'Too many invalid attempts. Please request a new verification code.' };
  }

  if (!verifyEmailOtpHash(normalized, purpose, otp, latestAny.code)) {
    const nextAttempts = (latestAny.attempts || 0) + 1;
    await prisma.emailOtp.update({
      where: { id: latestAny.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= OTP_MAX_ATTEMPTS && { verified: true }),
      },
    });
    await logAudit({
      action: 'EMAIL_OTP_VERIFY_FAILED',
      resourceType: 'email_otp',
      outcome: 'denied',
      reason: `email=${maskEmail(normalized)}, purpose=${purpose}, attempt=${nextAttempts}`,
      correlationId: req?.correlationId,
      ipAddress: req?.ip,
    });
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      return { ok: false, status: 429, code: 'OTP_MAX_ATTEMPTS', error: 'Too many invalid attempts. Please request a new verification code.' };
    }
    return { ok: false, status: 400, code: 'INVALID_OTP', error: 'The verification code is incorrect. Please check and try again.' };
  }

  return { ok: true, otpRecord: latestAny };
}

const forgotPasswordSchema = z.object({
  phone: z
    .string()
    .transform(normalizePhoneInput)
    .pipe(z.string().regex(/^[6-9]\d{9}$|^\+?\d{10,15}$/, 'Valid 10-digit mobile number required')),
});

const resetPasswordSchema = z.object({
  phone: z.string().transform(normalizePhoneInput).pipe(z.string().min(10).max(15)),
  otp: z.string().trim().length(6, 'OTP must be 6 digits'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

async function enforceOtpPhoneRateLimits(phone) {
  const now = Date.now();
  const latest = await prisma.otp.findFirst({
    where: { phone },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  });
  if (latest) {
    const elapsed = now - new Date(latest.createdAt).getTime();
    if (elapsed < OTP_COOLDOWN_MS) {
      return {
        blocked: true,
        status: 429,
        retryAfterSeconds: Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000),
        error: `Please wait ${Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000)} seconds before requesting another OTP.`,
      };
    }
  }
  const hourAgo = new Date(now - 60 * 60 * 1000);
  const recentCount = await prisma.otp.count({
    where: { phone, createdAt: { gte: hourAgo } },
  });
  if (recentCount >= OTP_HOURLY_LIMIT_PER_PHONE) {
    return {
      blocked: true,
      status: 429,
      retryAfterSeconds: 600,
      error: 'Too many OTP requests for this mobile number. Please try again later or use email/password sign-in.',
    };
  }
  return { blocked: false };
}

// GET /api/auth/otp-status — Public non-secret SMS OTP provider availability check
router.get('/otp-status', (_req, res) => {
  const status = getOtpAvailability();
  res.json({
    available: status.available,
    provider: status.provider === 'msg91' ? 'msg91' : status.available ? 'configured' : 'unavailable',
    ...(status.reason ? { message: status.reason } : {}),
    cooldownSeconds: 60,
  });
});

// GET /api/auth/email-status — Public non-secret Email OTP provider & policy check
router.get('/email-status', (_req, res) => {
  const status = getEmailAvailability();
  res.json({
    available: status.available,
    provider: status.provider,
    verificationPolicy: status.verificationPolicy,
    loginOtpPolicy: status.loginOtpPolicy,
    cooldownSeconds: status.cooldownSeconds,
    ...(status.reason ? { message: status.reason } : {}),
    ...(status.warning ? { warning: status.warning } : {}),
  });
});

// POST /api/auth/send-email-otp — Send/resend real 6-digit email verification OTP
router.post('/send-email-otp', async (req, res, next) => {
  try {
    const parsed = emailOtpRequestSchema.parse(req.body || {});
    const availability = getEmailAvailability();
    if (!availability.available) {
      return res.status(503).json({
        code: 'EMAIL_DELIVERY_UNAVAILABLE',
        error: availability.reason || 'Email verification delivery is not configured on this server.',
      });
    }

    const user = await resolveEmailChallengeUser(req, parsed.challengeToken);
    if (!user) {
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Your verification session has expired. Please sign in or create your account again.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended. Please contact support.' });
    }

    const targetEmail = normalizeEmail(user.email || parsed.email);
    if (!targetEmail) {
      return res.status(400).json({ error: 'No email address is linked to this account.' });
    }
    if (user.emailVerified) {
      return res.json({ success: true, alreadyVerified: true, verificationSent: false, message: 'Email address is already verified.' });
    }

    const rateCheck = await enforceEmailOtpRateLimits(targetEmail);
    if (rateCheck.blocked) {
      return res.status(rateCheck.status).json({
        code: rateCheck.code,
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const delivery = await createAndSendEmailOtp({
      user,
      email: targetEmail,
      purpose: 'verify_email',
      expiryMs: EMAIL_VERIFY_EXPIRY_MS,
      req,
    });

    if (!delivery.sent) {
      return res.status(503).json({
        code: delivery.code || 'EMAIL_DELIVERY_FAILED',
        error: delivery.error || 'Unable to send the verification email right now.',
      });
    }

    res.json({
      success: true,
      verificationSent: true,
      maskedEmail: maskEmail(targetEmail),
      cooldownSeconds: delivery.cooldownSeconds,
      expiresInSeconds: delivery.expiresInSeconds,
      message: 'Verification code sent to your email address.',
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid email request' });
    }
    next(err);
  }
});

// POST /api/auth/verify-email-otp — Single-use email ownership verification
router.post('/verify-email-otp', async (req, res, next) => {
  try {
    const parsed = emailOtpVerifySchema.parse(req.body || {});
    const user = await resolveEmailChallengeUser(req, parsed.challengeToken);
    const targetEmail = normalizeEmail(user?.email || parsed.email);

    if (!targetEmail) {
      return res.status(400).json({ error: 'Email address is required.' });
    }
    if (user && user.status === 'suspended') {
      return res.status(403).json({ code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended. Please contact support.' });
    }

    const check = await validateEmailOtpCode(targetEmail, 'verify_email', parsed.otp, req);
    if (!check.ok) {
      return res.status(check.status).json({ code: check.code, error: check.error });
    }

    const ownerUser = user || (await prisma.user.findUnique({ where: { email: targetEmail } }));
    if (!ownerUser || ownerUser.status === 'suspended') {
      return res.status(400).json({ code: 'INVALID_OTP', error: 'Invalid verification code.' });
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const consumed = await tx.emailOtp.updateMany({
        where: { id: check.otpRecord.id, verified: false },
        data: { verified: true },
      });
      if (consumed.count !== 1) return null;
      return tx.user.update({
        where: { id: ownerUser.id },
        data: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
          onboardingStep: Math.max(ownerUser.onboardingStep || 0, 4),
        },
      });
    });

    if (!updatedUser) {
      return res.status(400).json({ code: 'INVALID_OTP', error: 'This verification code has already been used. Please request a new code.' });
    }

    const { accessToken, refreshToken } = await issueSession(updatedUser, req, res);
    await logAudit({
      actorId: updatedUser.id,
      action: 'EMAIL_VERIFIED',
      resourceType: 'auth',
      outcome: 'success',
      metadata: JSON.stringify({ email: maskEmail(targetEmail) }),
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      emailVerified: true,
      accessToken,
      refreshToken,
      user: serializeUser(updatedUser),
      isProfileComplete: Boolean(updatedUser.name && updatedUser.state),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid verification code' });
    }
    next(err);
  }
});

// POST /api/auth/change-email — Update unverified email during onboarding / account setup
router.post('/change-email', async (req, res, next) => {
  try {
    const parsed = changeEmailSchema.parse(req.body || {});
    const user = await resolveEmailChallengeUser(req, parsed.challengeToken);
    if (!user) {
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Your session has expired. Please sign in again.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended. Please contact support.' });
    }

    const nextEmail = normalizeEmail(parsed.newEmail);
    const conflict = await prisma.user.findUnique({ where: { email: nextEmail } });
    if (conflict && conflict.id !== user.id) {
      return res.status(409).json({ code: 'DUPLICATE_ACCOUNT', error: 'An account with this email address already exists.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { email: nextEmail, emailVerified: false, emailVerifiedAt: null },
    });

    await prisma.emailOtp.updateMany({
      where: { userId: user.id, verified: false },
      data: { verified: true },
    });

    const verificationChallengeToken = generateChallengeToken({
      userId: updatedUser.id,
      email: nextEmail,
      purpose: 'email_verify_challenge',
      expiresIn: '30m',
    });

    const availability = getEmailAvailability();
    let delivery = { sent: false, available: availability.available };
    if (availability.available) {
      const rateCheck = await enforceEmailOtpRateLimits(nextEmail);
      if (!rateCheck.blocked) {
        delivery = await createAndSendEmailOtp({
          user: updatedUser,
          email: nextEmail,
          purpose: 'verify_email',
          expiryMs: EMAIL_VERIFY_EXPIRY_MS,
          req,
        });
      }
    }

    res.json({
      success: true,
      email: nextEmail,
      maskedEmail: maskEmail(nextEmail),
      verificationSent: Boolean(delivery.sent),
      emailDeliveryAvailable: availability.available,
      verificationChallengeToken,
      cooldownSeconds: delivery.cooldownSeconds || 60,
      user: serializeUser(updatedUser),
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Valid email address required' });
    }
    next(err);
  }
});

// POST /api/auth/verify-login-otp — Complete password + email OTP two-step sign-in
router.post('/verify-login-otp', async (req, res, next) => {
  try {
    const parsed = emailOtpVerifySchema.parse(req.body || {});
    if (!parsed.challengeToken) {
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Sign-in challenge expired. Please enter your email and password again.' });
    }

    let decoded;
    try {
      decoded = verifyChallengeToken(parsed.challengeToken, 'login_otp_challenge');
    } catch {
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Your sign-in verification expired. Please enter your email and password again.' });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || user.status === 'suspended') {
      return res.status(403).json({ code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended or unavailable.' });
    }

    const check = await validateEmailOtpCode(decoded.email, 'login_otp', parsed.otp, req);
    if (!check.ok) {
      return res.status(check.status).json({ code: check.code, error: check.error });
    }

    const consumed = await prisma.emailOtp.updateMany({
      where: { id: check.otpRecord.id, verified: false },
      data: { verified: true },
    });
    if (consumed.count !== 1) {
      return res.status(400).json({ code: 'INVALID_OTP', error: 'This verification code has already been used.' });
    }

    const { accessToken, refreshToken } = await issueSession(user, req, res);
    await trackEvent({ userId: user.id, eventType: 'login_email_otp', feature: 'auth', region: user.state });

    res.json({
      success: true,
      accessToken,
      refreshToken,
      user: serializeUser(user),
      isProfileComplete: Boolean(user.name && user.state),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid verification code' });
    }
    next(err);
  }
});

// POST /api/auth/resend-login-otp
router.post('/resend-login-otp', async (req, res, next) => {
  try {
    const { challengeToken } = emailOtpRequestSchema.parse(req.body || {});
    if (!challengeToken) {
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Sign-in session expired. Please sign in again.' });
    }

    let decoded;
    try {
      decoded = verifyChallengeToken(challengeToken, 'login_otp_challenge');
    } catch {
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Sign-in session expired. Please sign in again.' });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || user.status === 'suspended') {
      return res.status(403).json({ code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended or unavailable.' });
    }

    const rateCheck = await enforceEmailOtpRateLimits(decoded.email);
    if (rateCheck.blocked) {
      return res.status(rateCheck.status).json({
        code: rateCheck.code,
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const delivery = await createAndSendEmailOtp({
      user,
      email: decoded.email,
      purpose: 'login_otp',
      expiryMs: OTP_LOGIN_EXPIRY_MS,
      req,
    });
    if (!delivery.sent) {
      return res.status(503).json({
        code: delivery.code || 'EMAIL_DELIVERY_FAILED',
        error: delivery.error || 'Unable to send sign-in code right now.',
      });
    }

    res.json({
      success: true,
      verificationSent: true,
      maskedEmail: maskEmail(decoded.email),
      cooldownSeconds: delivery.cooldownSeconds,
      expiresInSeconds: delivery.expiresInSeconds,
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password-email — Requires real email delivery AND verified email
router.post('/forgot-password-email', async (req, res, next) => {
  try {
    const availability = getEmailAvailability();
    if (!availability.available) {
      return res.status(503).json({
        code: 'EMAIL_DELIVERY_UNAVAILABLE',
        error: 'Password reset via email is unavailable until a transactional email service is configured. Please contact support.',
      });
    }

    const { email } = forgotPasswordEmailSchema.parse(req.body || {});
    const normalized = normalizeEmail(email);

    const rateCheck = await enforceEmailOtpRateLimits(normalized);
    if (rateCheck.blocked) {
      return res.status(rateCheck.status).json({
        code: rateCheck.code,
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const user = await prisma.user.findUnique({ where: { email: normalized } });
    // Generic anti-enumeration response; never send reset code to unverified email!
    if (!user || user.status === 'suspended' || !user.emailVerified) {
      return res.json({
        success: true,
        cooldownSeconds: 60,
        message: 'If an active account with a verified email exists, a reset code has been sent.',
      });
    }

    const delivery = await createAndSendEmailOtp({
      user,
      email: normalized,
      purpose: 'password_reset',
      expiryMs: OTP_RESET_EXPIRY_MS,
      req,
    });

    if (!delivery.sent) {
      return res.status(503).json({
        code: delivery.code || 'EMAIL_DELIVERY_FAILED',
        error: 'Unable to send reset code right now. Please try again later.',
      });
    }

    res.json({
      success: true,
      cooldownSeconds: 60,
      message: 'If an active account with a verified email exists, a reset code has been sent.',
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Valid email address required' });
    }
    next(err);
  }
});

// POST /api/auth/reset-password-email — Single-use OTP check + password update + session revocation
router.post('/reset-password-email', async (req, res, next) => {
  try {
    const { email, otp, newPassword } = resetPasswordEmailSchema.parse(req.body || {});
    const normalized = normalizeEmail(email);

    const check = await validateEmailOtpCode(normalized, 'password_reset', otp, req);
    if (!check.ok) {
      return res.status(check.status).json({ code: check.code, error: check.error });
    }

    const user = await prisma.user.findUnique({ where: { email: normalized } });
    if (!user || user.status === 'suspended' || !user.emailVerified) {
      return res.status(400).json({ code: 'INVALID_OTP', error: 'Invalid or expired reset code.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const updated = await prisma.$transaction(async (tx) => {
      const consumed = await tx.emailOtp.updateMany({
        where: { id: check.otpRecord.id, verified: false },
        data: { verified: true },
      });
      if (consumed.count !== 1) return false;
      await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return true;
    });

    if (!updated) {
      return res.status(400).json({ code: 'INVALID_OTP', error: 'This reset code has already been used.' });
    }

    clearAuthCookies(res);
    await logAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET_EMAIL_COMPLETED',
      resourceType: 'auth',
      outcome: 'success',
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Your password has been reset. Please sign in with your new password.',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    }
    next(err);
  }
});

// PUT /api/auth/onboarding — Persist farmer onboarding step & completion
router.put('/onboarding', authMiddleware, async (req, res, next) => {
  try {
    const parsed = onboardingUpdateSchema.parse(req.body || {});
    const data = {
      ...(parsed.step !== undefined && { onboardingStep: parsed.step }),
      ...(parsed.language !== undefined && { language: parsed.language }),
      ...(parsed.completed === true && {
        onboardingCompleted: true,
        onboardingCompletedAt: new Date(),
        onboardingStep: 7,
      }),
    };
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data,
    });
    res.json({ success: true, user: serializeUser(user) });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid onboarding update' });
    }
    next(err);
  }
});

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res, next) => {
  try {
    const availability = getOtpAvailability();
    if (!availability.available) {
      return res.status(503).json({
        error: availability.reason || 'SMS OTP login is currently unavailable. Please use email/password sign-in.',
      });
    }

    const { phone } = phoneSchema.parse(req.body || {});
    const config = getConfig();

    const rateCheck = await enforceOtpPhoneRateLimits(phone);
    if (rateCheck.blocked) {
      await logAudit({
        action: 'OTP_RATE_LIMITED',
        resourceType: 'otp',
        outcome: 'denied',
        reason: `phone=${maskPhone(phone)}`,
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
      return res.status(rateCheck.status).json({
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const code =
      config.isProduction || availability.provider === 'msg91'
        ? String(crypto.randomInt(100000, 1000000))
        : String(process.env.DEV_OTP_CODE || crypto.randomInt(100000, 1000000));

    const expiresAt = new Date(Date.now() + OTP_LOGIN_EXPIRY_MS);

    let user = await prisma.user.findUnique({ where: { phone } });
    if (user && user.status === 'suspended') {
      return res.status(403).json({ error: 'This account is suspended. Please contact support.' });
    }
    if (!user) {
      // Strictly force farmer role on public sign-up
      user = await prisma.user.create({ data: { phone, role: 'farmer', status: 'active' } });
    }

    // Invalidate older unverified login OTPs for this phone to prevent replay
    await prisma.otp.updateMany({
      where: { phone, purpose: 'login', verified: false },
      data: { verified: true },
    });

    const hashedCode = hashOtpCode(phone, 'login', code);
    const otpRecord = await prisma.otp.create({
      data: { phone, code: hashedCode, purpose: 'login', expiresAt, userId: user.id },
    });

    try {
      await sendOtpSms(phone, code, { purpose: 'login' });
    } catch (smsErr) {
      await prisma.otp.update({ where: { id: otpRecord.id }, data: { verified: true } }).catch(() => {});
      await logAudit({
        actorId: user.id,
        action: 'OTP_DELIVERY_FAILED',
        resourceType: 'otp',
        outcome: 'failure',
        reason: smsErr.message,
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
      return res.status(503).json({
        error: 'Unable to deliver OTP SMS right now. Please try again shortly or sign in with password.',
      });
    }

    await logAudit({
      actorId: user.id,
      action: 'OTP_SENT',
      resourceType: 'otp',
      outcome: 'success',
      metadata: JSON.stringify({ provider: availability.provider, phone: maskPhone(phone) }),
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'OTP sent successfully',
      cooldownSeconds: 60,
      expiresInSeconds: Math.floor(OTP_LOGIN_EXPIRY_MS / 1000),
      ...(!config.isProduction && availability.provider === 'stub' && { devOtp: code }),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid phone number' });
    }
    next(err);
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res, next) => {
  try {
    const { phone, otp } = verifySchema.parse(req.body || {});

    const latestAny = await prisma.otp.findFirst({
      where: {
        phone,
        purpose: 'login',
        verified: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestAny) {
      return res.status(400).json({ code: 'INVALID_OTP', error: 'Invalid OTP code. Please check or request a new OTP.' });
    }
    if (latestAny.expiresAt <= new Date()) {
      return res.status(400).json({ code: 'OTP_EXPIRED', error: 'This OTP has expired. Please request a new OTP.' });
    }
    const latestOtp = latestAny;

    if ((latestOtp.attempts || 0) >= OTP_MAX_ATTEMPTS) {
      await prisma.otp.update({ where: { id: latestOtp.id }, data: { verified: true } }).catch(() => {});
      return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new OTP.' });
    }

    const codeValid = verifyOtpHash(phone, 'login', otp, latestOtp.code);
    if (!codeValid) {
      const nextAttempts = (latestOtp.attempts || 0) + 1;
      await prisma.otp.update({
        where: { id: latestOtp.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= OTP_MAX_ATTEMPTS && { verified: true }),
        },
      });
      await logAudit({
        action: 'OTP_VERIFY_FAILED',
        resourceType: 'otp',
        outcome: 'denied',
        reason: `phone=${maskPhone(phone)}, attempt=${nextAttempts}`,
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
      return res
        .status(nextAttempts >= OTP_MAX_ATTEMPTS ? 429 : 400)
        .json({
          error:
            nextAttempts >= OTP_MAX_ATTEMPTS
              ? 'Too many invalid OTP attempts. Please request a new OTP.'
              : 'Invalid or expired OTP',
        });
    }

    // Atomic single-use invalidation prevents concurrent replay attacks
    const consumed = await prisma.otp.updateMany({
      where: { id: latestOtp.id, verified: false },
      data: { verified: true },
    });
    if (consumed.count !== 1) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account is suspended. Please contact support.' });
    }

    const { accessToken, refreshToken } = await issueSession(user, req, res);
    if (isAdminRole(user.role)) {
      await logAudit({
        actorId: user.id,
        actorRole: normalizeRole(user.role),
        action: 'ADMIN_LOGIN_OTP',
        resourceType: 'session',
        outcome: 'success',
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
    }

    await trackEvent({ userId: user.id, eventType: 'login_otp', feature: 'auth', region: user.state });

    res.json({
      success: true,
      accessToken,
      refreshToken,
      user: serializeUser(user),
      isProfileComplete: Boolean(user.name && user.state),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid OTP input' });
    }
    next(err);
  }
});

// POST /api/auth/forgot-password — Verified phone OTP password reset challenge
router.post('/forgot-password', async (req, res, next) => {
  try {
    const availability = getOtpAvailability();
    if (!availability.available) {
      return res.status(503).json({
        error: 'Password reset via SMS OTP is currently unavailable. Please contact support.',
      });
    }

    const { phone } = forgotPasswordSchema.parse(req.body || {});
    const config = getConfig();

    const rateCheck = await enforceOtpPhoneRateLimits(phone);
    if (rateCheck.blocked) {
      return res.status(rateCheck.status).json({
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    // Always return generic message to avoid phone enumeration
    if (!user || user.status === 'suspended') {
      return res.json({
        success: true,
        cooldownSeconds: 60,
        message: 'If an active account is registered with this mobile number, a reset code has been sent.',
      });
    }

    const code =
      config.isProduction || availability.provider === 'msg91'
        ? String(crypto.randomInt(100000, 1000000))
        : String(process.env.DEV_OTP_CODE || crypto.randomInt(100000, 1000000));

    await prisma.otp.updateMany({
      where: { phone, purpose: 'password_reset', verified: false },
      data: { verified: true },
    });

    const otpRecord = await prisma.otp.create({
      data: {
        phone,
        code: hashOtpCode(phone, 'password_reset', code),
        purpose: 'password_reset',
        expiresAt: new Date(Date.now() + OTP_RESET_EXPIRY_MS),
        userId: user.id,
      },
    });

    try {
      await sendOtpSms(phone, code, { purpose: 'password_reset' });
    } catch {
      await prisma.otp.update({ where: { id: otpRecord.id }, data: { verified: true } }).catch(() => {});
      return res.status(503).json({
        error: 'Unable to send reset code right now. Please try again later.',
      });
    }

    await logAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET_OTP_SENT',
      resourceType: 'auth',
      outcome: 'success',
      metadata: JSON.stringify({ phone: maskPhone(phone) }),
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      cooldownSeconds: 60,
      message: 'If an active account is registered with this mobile number, a reset code has been sent.',
      ...(!config.isProduction && availability.provider === 'stub' && { devOtp: code }),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid phone number' });
    }
    next(err);
  }
});

// POST /api/auth/reset-password — Atomic single-use OTP check + password update + session revocation
router.post('/reset-password', async (req, res, next) => {
  try {
    const { phone, otp, newPassword } = resetPasswordSchema.parse(req.body || {});

    const latestOtp = await prisma.otp.findFirst({
      where: {
        phone,
        purpose: 'password_reset',
        verified: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestOtp) {
      return res.status(400).json({ error: 'Invalid or expired reset code' });
    }
    if ((latestOtp.attempts || 0) >= OTP_MAX_ATTEMPTS) {
      await prisma.otp.update({ where: { id: latestOtp.id }, data: { verified: true } }).catch(() => {});
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new reset code.' });
    }

    if (!verifyOtpHash(phone, 'password_reset', otp, latestOtp.code)) {
      const nextAttempts = (latestOtp.attempts || 0) + 1;
      await prisma.otp.update({
        where: { id: latestOtp.id },
        data: { attempts: nextAttempts, ...(nextAttempts >= OTP_MAX_ATTEMPTS && { verified: true }) },
      });
      return res.status(nextAttempts >= OTP_MAX_ATTEMPTS ? 429 : 400).json({
        error:
          nextAttempts >= OTP_MAX_ATTEMPTS
            ? 'Too many invalid attempts. Please request a new reset code.'
            : 'Invalid or expired reset code',
      });
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || user.status === 'suspended') {
      return res.status(400).json({ error: 'Invalid or expired reset code' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const result = await prisma.$transaction(async (tx) => {
      const consumed = await tx.otp.updateMany({
        where: { id: latestOtp.id, verified: false },
        data: { verified: true },
      });
      if (consumed.count !== 1) return false;
      await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
      // Revoke ALL existing sessions after password recovery
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return true;
    });

    if (!result) {
      return res.status(400).json({ error: 'Invalid or expired reset code' });
    }

    clearAuthCookies(res);
    await logAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      resourceType: 'auth',
      outcome: 'success',
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Your password has been reset. Please sign in with your new password.',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    }
    next(err);
  }
});

// POST /api/auth/register — Email/password (+ optional phone) registration (strictly farmer role!)
router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body || {});
    const email = parsed.email ? normalizeEmail(parsed.email) : null;
    const phone = parsed.phone || null;

    if (!email && !phone) {
      return res.status(400).json({ error: 'An email address is required to create your account.' });
    }
    if (!parsed.password) {
      return res.status(400).json({ error: 'Password (min 8 characters) is required.' });
    }

    const orClauses = [];
    if (email) orClauses.push({ email });
    if (phone) orClauses.push({ phone });

    const existing = await prisma.user.findFirst({
      where: { OR: orClauses },
    });
    if (existing) {
      return res.status(409).json({
        code: 'DUPLICATE_ACCOUNT',
        error: 'An account with this email address or phone number already exists.',
      });
    }

    const emailStatus = getEmailAvailability();
    if (email && emailStatus.verificationPolicy === 'required' && !emailStatus.available) {
      return res.status(503).json({
        code: 'EMAIL_DELIVERY_UNAVAILABLE',
        error: 'Account verification email service is not configured yet. Registration requiring email verification is temporarily unavailable.',
      });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const farmSize =
      parsed.farmSize === undefined || parsed.farmSize === null || parsed.farmSize === ''
        ? null
        : Number.isFinite(Number(parsed.farmSize))
          ? Number(parsed.farmSize)
          : null;

    // Never allow client-supplied role — ALWAYS farmer.
    // Never mark emailVerified true until a real email OTP is verified!
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        phone,
        email,
        emailVerified: false,
        passwordHash,
        state: parsed.state || null,
        district: parsed.district || null,
        language: parsed.language || 'en',
        farmSize,
        onboardingStep: 3,
        onboardingCompleted: false,
        role: 'farmer',
        status: 'active',
      },
    });

    const verificationChallengeToken = email
      ? generateChallengeToken({
          userId: user.id,
          email,
          purpose: 'email_verify_challenge',
          expiresIn: '30m',
        })
      : null;

    let delivery = { sent: false, available: emailStatus.available };
    if (email && emailStatus.available) {
      delivery = await createAndSendEmailOtp({
        user,
        email,
        purpose: 'verify_email',
        expiryMs: EMAIL_VERIFY_EXPIRY_MS,
        req,
      });
    }

    await trackEvent({ userId: user.id, eventType: 'register', feature: 'auth', region: user.state });

    // If strict verification policy is active and email delivery is available, hold session creation until verified
    if (email && emailStatus.verificationPolicy === 'required' && emailStatus.available) {
      return res.status(201).json({
        success: true,
        requiresEmailVerification: true,
        verificationSent: Boolean(delivery.sent),
        emailDeliveryAvailable: true,
        verificationChallengeToken,
        maskedEmail: maskEmail(email),
        cooldownSeconds: delivery.cooldownSeconds || 60,
        expiresInSeconds: delivery.expiresInSeconds || 600,
        user: serializeUser(user),
        isProfileComplete: false,
        ...(delivery.error ? { verificationError: delivery.error } : {}),
        ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
      });
    }

    const { accessToken, refreshToken } = await issueSession(user, req, res);
    res.status(201).json({
      success: true,
      accessToken,
      refreshToken,
      requiresEmailVerification: Boolean(email),
      verificationSent: Boolean(delivery.sent),
      emailDeliveryAvailable: emailStatus.available,
      verificationPolicy: emailStatus.verificationPolicy,
      verificationChallengeToken,
      ...(email ? { maskedEmail: maskEmail(email) } : {}),
      ...(delivery.cooldownSeconds ? { cooldownSeconds: delivery.cooldownSeconds } : {}),
      ...(delivery.expiresInSeconds ? { expiresInSeconds: delivery.expiresInSeconds } : {}),
      ...(delivery.error ? { verificationError: delivery.error } : {}),
      ...(!emailStatus.available && emailStatus.reason ? { emailVerificationNote: emailStatus.reason } : {}),
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
      user: serializeUser(user),
      isProfileComplete: Boolean(user.name && user.state),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed', details: err.issues });
    }
    next(err);
  }
});

// POST /api/auth/login — Password login for farmers & provisioned administrators
router.post('/login', async (req, res, next) => {
  try {
    const { identifier, password } = passwordLoginSchema.parse(req.body || {});
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes('@');
    const lookupValue = isEmail ? normalizeEmail(trimmed) : normalizePhoneInput(trimmed);

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: lookupValue } : { phone: lookupValue },
    });

    if (!user || !user.passwordHash) {
      await logAudit({
        action: 'LOGIN_PASSWORD_FAILED',
        resourceType: 'session',
        outcome: 'denied',
        reason: 'Invalid credentials',
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      await logAudit({
        actorId: user.id,
        actorRole: normalizeRole(user.role),
        action: 'LOGIN_PASSWORD_FAILED',
        resourceType: 'session',
        outcome: 'denied',
        reason: 'Password mismatch',
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', error: 'Incorrect email/phone or password.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended. Please contact support.' });
    }

    // Policy-based email OTP after password validation (never sends fake OTPs!)
    const emailStatus = getEmailAvailability();
    if (
      user.email &&
      !user.emailVerified &&
      emailStatus.verificationPolicy === 'required' &&
      emailStatus.available
    ) {
      const delivery = await createAndSendEmailOtp({
        user,
        email: user.email,
        purpose: 'verify_email',
        expiryMs: EMAIL_VERIFY_EXPIRY_MS,
        req,
      });
      const verificationChallengeToken = generateChallengeToken({
        userId: user.id,
        email: user.email,
        purpose: 'email_verify_challenge',
        expiresIn: '30m',
      });
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        error: 'Please verify your email address before signing in.',
        requiresEmailVerification: true,
        verificationSent: Boolean(delivery.sent),
        verificationChallengeToken,
        maskedEmail: maskEmail(user.email),
        cooldownSeconds: delivery.cooldownSeconds || 60,
        ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
      });
    }

    if (
      emailStatus.loginOtpPolicy === 'required' &&
      emailStatus.available &&
      user.email &&
      user.emailVerified
    ) {
      const rateCheck = await enforceEmailOtpRateLimits(user.email);
      if (rateCheck.blocked) {
        return res.status(rateCheck.status).json({
          code: rateCheck.code,
          error: rateCheck.error,
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        });
      }
      const delivery = await createAndSendEmailOtp({
        user,
        email: user.email,
        purpose: 'login_otp',
        expiryMs: OTP_LOGIN_EXPIRY_MS,
        req,
      });
      if (!delivery.sent) {
        return res.status(503).json({
          code: delivery.code || 'EMAIL_DELIVERY_FAILED',
          error: delivery.error || 'Could not send login verification code right now. Please try again.',
        });
      }
      const loginChallengeToken = generateChallengeToken({
        userId: user.id,
        email: user.email,
        purpose: 'login_otp_challenge',
        expiresIn: '10m',
      });
      return res.json({
        success: true,
        requiresEmailOtp: true,
        verificationSent: true,
        loginChallengeToken,
        maskedEmail: maskEmail(user.email),
        cooldownSeconds: delivery.cooldownSeconds,
        expiresInSeconds: delivery.expiresInSeconds,
        ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
      });
    }

    const { accessToken, refreshToken } = await issueSession(user, req, res);
    if (isAdminRole(user.role)) {
      await logAudit({
        actorId: user.id,
        actorRole: normalizeRole(user.role),
        action: 'ADMIN_LOGIN_PASSWORD',
        resourceType: 'session',
        outcome: 'success',
        correlationId: req.correlationId,
        ipAddress: req.ip,
      });
    }

    res.json({
      success: true,
      accessToken,
      refreshToken,
      user: serializeUser(user),
      isProfileComplete: Boolean(user.name && user.state),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid login input' });
    }
    next(err);
  }
});

// POST /api/auth/refresh — Rotate refresh token on every exchange
router.post('/refresh', async (req, res, next) => {
  try {
    const incomingToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE];
    if (!incomingToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { token: incomingToken },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) {
      clearAuthCookies(res);
      return res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Invalid or expired refresh token' });
    }

    if (tokenRecord.user.status === 'suspended') {
      clearAuthCookies(res);
      return res.status(403).json({ error: 'Account suspended' });
    }

    // Rotate refresh token atomically
    const newRefreshToken = generateRefreshTokenString();
    const newExpiresAt = new Date(Date.now() + getRefreshExpiryDays() * 24 * 60 * 60 * 1000);
    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: tokenRecord.id },
        data: { revokedAt: new Date() },
      }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: tokenRecord.userId,
          userAgent: String(req.headers['user-agent'] || '').slice(0, 200) || null,
          ipAddress: req.ip || null,
          expiresAt: newExpiresAt,
        },
      }),
    ]);

    const accessToken = generateAccessToken(tokenRecord.user);
    setAuthCookies(res, accessToken, newRefreshToken);

    res.json({ success: true, accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const incomingRefresh = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE];
    if (incomingRefresh) {
      await prisma.refreshToken.updateMany({
        where: { token: incomingRefresh },
        data: { revokedAt: new Date() },
      }).catch(() => {});
    }
    clearAuthCookies(res);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        _count: {
          select: { scans: true, chats: true, farms: true, advisories: true, calendarEvents: true },
        },
      },
    });

    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Account suspended' });
    }

    res.json({
      ...serializeUser(user),
      createdAt: user.createdAt,
      _count: user._count,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile
router.put('/profile', authMiddleware, async (req, res, next) => {
  try {
    const parsed = profileSchema.parse(req.body || {});
    const farmSizeVal =
      parsed.farmSize === undefined
        ? undefined
        : parsed.farmSize === null || parsed.farmSize === ''
          ? null
          : Number.isFinite(Number(parsed.farmSize))
            ? Number(parsed.farmSize)
            : null;

    if (parsed.defaultFarmId) {
      const owned = await prisma.farm.findFirst({
        where: { id: parsed.defaultFarmId, userId: req.user.userId },
      });
      if (!owned) {
        return res.status(400).json({ error: 'Selected default farm not found for your account.' });
      }
    }

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        ...(parsed.name !== undefined && { name: parsed.name }),
        ...(parsed.email !== undefined && { email: parsed.email ? parsed.email.toLowerCase() : null }),
        ...(parsed.village !== undefined && { village: parsed.village }),
        ...(parsed.taluka !== undefined && { taluka: parsed.taluka }),
        ...(parsed.district !== undefined && { district: parsed.district }),
        ...(parsed.state !== undefined && { state: parsed.state }),
        ...(parsed.language !== undefined && { language: parsed.language }),
        ...(farmSizeVal !== undefined && { farmSize: farmSizeVal }),
        ...(parsed.mainCrops !== undefined && { mainCrops: parsed.mainCrops }),
        ...(parsed.areaUnit !== undefined && { areaUnit: parsed.areaUnit }),
        ...(parsed.tempUnit !== undefined && { tempUnit: parsed.tempUnit }),
        ...(parsed.defaultFarmId !== undefined && { defaultFarmId: parsed.defaultFarmId }),
        ...(parsed.notificationPrefs !== undefined && {
          notificationPrefs: JSON.stringify(parsed.notificationPrefs),
        }),
        ...(parsed.consentPrefs !== undefined && {
          consentPrefs: JSON.stringify({ ...parsed.consentPrefs, updatedAt: new Date().toISOString() }),
        }),
      },
    });

    const accessToken = generateAccessToken(user);
    setAuthCookies(res, accessToken, null);

    res.json({
      success: true,
      accessToken,
      user: serializeUser(user),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.issues });
    }
    next(err);
  }
});

// POST /api/auth/change-password
router.post('/change-password', authMiddleware, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.parse(req.body || {});
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user.passwordHash) {
      if (!parsed.currentPassword) {
        return res.status(400).json({ error: 'Current password is required' });
      }
      const ok = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(parsed.newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    }
    next(err);
  }
});

// GET /api/auth/sessions — List active sessions for current user
router.get('/sessions', authMiddleware, async (req, res, next) => {
  try {
    const sessions = await prisma.refreshToken.findMany({
      where: {
        userId: req.user.userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, userAgent: true, ipAddress: true, createdAt: true, expiresAt: true },
    });
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/sessions/:id — Revoke a specific session
router.delete('/sessions/:id', authMiddleware, async (req, res, next) => {
  try {
    const updated = await prisma.refreshToken.updateMany({
      where: { id: req.params.id, userId: req.user.userId },
      data: { revokedAt: new Date() },
    });
    if (updated.count === 0) return res.status(404).json({ error: 'Session not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/export-data — User's own data export (DPDP portability)
router.get('/export-data', authMiddleware, async (req, res, next) => {
  try {
    const [user, farms, scans, calendarEvents, yieldEstimates, fertilizerPlans, pestObservations] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: req.user.userId },
          select: {
            id: true, phone: true, email: true, name: true, village: true, taluka: true,
            district: true, state: true, language: true, farmSize: true, mainCrops: true,
            areaUnit: true, tempUnit: true, notificationPrefs: true, consentPrefs: true, createdAt: true,
          },
        }),
        prisma.farm.findMany({ where: { userId: req.user.userId } }),
        prisma.scan.findMany({
          where: { userId: req.user.userId },
          select: { id: true, cropType: true, diseaseName: true, severity: true, confidence: true, status: true, createdAt: true },
        }),
        prisma.calendarEvent.findMany({ where: { userId: req.user.userId } }),
        prisma.yieldEstimate.findMany({ where: { userId: req.user.userId } }),
        prisma.fertilizerPlan.findMany({ where: { userId: req.user.userId } }),
        prisma.pestObservation.findMany({ where: { userId: req.user.userId } }),
      ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'Satyam Agro Tech',
      profile: user,
      farms,
      scans,
      calendarEvents,
      yieldEstimates,
      fertilizerPlans,
      pestObservations,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="my-agro-data-${new Date().toISOString().slice(0, 10)}.json"`);
    res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/account — Account deletion workflow (DPDP right to erasure)
router.delete('/account', authMiddleware, async (req, res, next) => {
  try {
    const confirmText = String(req.body?.confirmation || '').trim();
    if (confirmText !== 'DELETE') {
      return res.status(400).json({ error: 'Please type DELETE to confirm permanent account removal.' });
    }

    await prisma.user.delete({ where: { id: req.user.userId } });
    clearAuthCookies(res);
    res.json({ success: true, message: 'Account and associated records deleted permanently.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
