const crypto = require('crypto');

function parseAllowedOrigins(raw) {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * Validates and exposes backend configuration.
 * Fails fast in production if required secrets/URLs are missing.
 */
function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';

  const missing = [];
  if (isProduction) {
    if (!env.DATABASE_URL) missing.push('DATABASE_URL');
    if (!env.JWT_SECRET || env.JWT_SECRET.length < 16) missing.push('JWT_SECRET (min 16 chars)');
    if (!env.FRONTEND_URL && !env.ALLOWED_ORIGINS) missing.push('FRONTEND_URL or ALLOWED_ORIGINS');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }

  const jwtSecret =
    env.JWT_SECRET ||
    (global.__EPHEMERAL_DEV_JWT_SECRET ||= crypto.randomBytes(32).toString('hex'));

  if (!env.JWT_SECRET && !isTest) {
    console.warn('⚠️  JWT_SECRET is not set. Using an ephemeral runtime secret (sessions reset on restart).');
  }

  const allowCapacitorOrigins = env.ALLOW_CAPACITOR_ORIGINS === 'true';
  const capacitorOrigins = allowCapacitorOrigins
    ? ['https://localhost', 'capacitor://localhost']
    : [];

  const allowedOrigins = Array.from(
    new Set([
      ...parseAllowedOrigins(env.FRONTEND_URL),
      ...parseAllowedOrigins(env.ALLOWED_ORIGINS),
      ...capacitorOrigins,
      ...(!isProduction
        ? [
            'http://localhost',
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://localhost:3001',
            'http://127.0.0.1:3001',
          ]
        : []),
    ])
  );

  const storageDriver = (env.STORAGE_DRIVER || (env.AWS_S3_BUCKET ? 's3' : 'local')).toLowerCase();

  return {
    nodeEnv,
    isProduction,
    isTest,
    port: Number(env.PORT) || 5000,
    databaseUrl: env.DATABASE_URL,
    jwtSecret,
    otpHmacSecret: env.OTP_HMAC_SECRET || jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN || '4h',
    refreshExpiresInDays: Number(env.REFRESH_EXPIRES_IN_DAYS) || 30,
    allowedOrigins,
    enableCron: env.ENABLE_CRON === 'true',
    openWeatherApiKey: env.OPENWEATHER_API_KEY || '',
    agmarknetApiKey: env.AGMARKNET_API_KEY || '',
    aiMockMode: env.AI_MOCK_MODE === 'true',
    exportRetentionHours: Number(env.EXPORT_RETENTION_HOURS) || 24,
    storage: {
      driver: storageDriver,
      bucket: env.AWS_S3_BUCKET || '',
      region: env.AWS_REGION || env.AWS_DEFAULT_REGION || 'auto',
      endpoint: (env.S3_ENDPOINT || '').replace(/\/+$/, ''),
      forcePathStyle: env.S3_FORCE_PATH_STYLE === 'true',
      publicBaseUrl: (env.AWS_S3_PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
      signedUrlTtlSeconds: Number(env.AWS_S3_SIGNED_URL_TTL) || 3600,
    },
    email: {
      provider: (env.EMAIL_PROVIDER || (isProduction ? 'unavailable' : 'stub')).toLowerCase(),
      brevoApiKey: env.BREVO_API_KEY || '',
      fromEmail: (env.EMAIL_FROM || '').trim(),
      fromName: (env.EMAIL_FROM_NAME || 'Satyam Agrotech').trim(),
      webhookUrl: (env.EMAIL_WEBHOOK_URL || '').trim(),
      verificationPolicy: (env.EMAIL_VERIFICATION_POLICY || 'optional_until_configured').toLowerCase(),
      loginOtpPolicy: (env.EMAIL_LOGIN_OTP_POLICY || 'optional').toLowerCase(),
    },
    sms: {
      provider: (env.SMS_PROVIDER || (isProduction ? 'unavailable' : 'stub')).toLowerCase(),
      msg91AuthKey: env.MSG91_AUTH_KEY || '',
      msg91TemplateId: env.MSG91_TEMPLATE_ID || '',
      msg91ResetTemplateId: env.MSG91_RESET_TEMPLATE_ID || env.MSG91_TEMPLATE_ID || '',
      msg91OtpExpiryMinutes: Number(env.MSG91_OTP_EXPIRY_MINUTES) || 5,
      webhookUrl: env.SMS_WEBHOOK_URL || '',
    },
    ai: {
      primary: {
        name: 'primary',
        baseUrl: (env.AI_BASE_URL_PRIMARY || env.AI_BASE_URL || '').replace(/\/+$/, ''),
        apiKey: env.AI_API_KEY_PRIMARY || env.AI_API_KEY || '',
        model: env.AI_MODEL_PRIMARY || 'nvidia/llama-3.3-nemotron-super-49b-v1:free',
        supportsVision: env.AI_PRIMARY_VISION === 'true',
      },
      vision: {
        name: 'vision',
        baseUrl: (env.AI_BASE_URL_VISION || env.AI_BASE_URL || '').replace(/\/+$/, ''),
        apiKey: env.AI_API_KEY_VISION || env.AI_API_KEY || '',
        model: env.AI_MODEL_VISION || 'qwen/qwen2.5-vl-72b-instruct:free',
        supportsVision: true,
      },
      fallback: {
        name: 'fallback',
        baseUrl: (env.AI_BASE_URL_FALLBACK || env.AI_BASE_URL || '').replace(/\/+$/, ''),
        apiKey: env.AI_API_KEY_FALLBACK || env.AI_API_KEY || '',
        model: env.AI_MODEL_FALLBACK || 'google/gemma-3-27b-it:free',
        supportsVision: env.AI_FALLBACK_VISION === 'true',
      },
      timeoutMs: env.AI_TIMEOUT_MS !== undefined && env.AI_TIMEOUT_MS !== '' ? Number(env.AI_TIMEOUT_MS) : 25000,
      maxRetries: env.AI_MAX_RETRIES !== undefined && env.AI_MAX_RETRIES !== '' ? Number(env.AI_MAX_RETRIES) : 1,
    },
  };
}

let cachedConfig = null;

function getConfig() {
  if (!cachedConfig) {
    cachedConfig = loadConfig(process.env);
  }
  return cachedConfig;
}

function resetConfigForTests() {
  cachedConfig = null;
}

module.exports = { loadConfig, getConfig, resetConfigForTests, parseAllowedOrigins };
