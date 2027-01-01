const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { getConfig } = require('../config/env');
const { verifyImageMagicBytes } = require('./security');

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const LOCAL_UPLOAD_ROOT = path.join(__dirname, '../../uploads');

let customS3Client = null;

function setS3ClientForTests(client) {
  customS3Client = client;
}

function getS3Client(storageConfig) {
  if (customS3Client) return customS3Client;
  const { S3Client } = require('@aws-sdk/client-s3');
  const opts = { region: storageConfig.region || 'auto' };
  if (storageConfig.endpoint) {
    opts.endpoint = storageConfig.endpoint;
    opts.forcePathStyle = storageConfig.forcePathStyle;
  }
  return new S3Client(opts);
}

function validateImageFile(file, { skipMagicBytes = false } = {}) {
  if (!file || !file.buffer) {
    const err = new Error('Image file buffer is required');
    err.status = 400;
    throw err;
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    const err = new Error('Only JPEG, PNG, and WebP images are allowed');
    err.status = 400;
    throw err;
  }
  if (file.size > 10 * 1024 * 1024) {
    const err = new Error('Image size must not exceed 10MB');
    err.status = 400;
    throw err;
  }
  // Enforce magic bytes check for real uploads (length >= 12) unless explicitly bypassed in synthetic unit tests
  if (!skipMagicBytes && file.buffer.length >= 12 && !verifyImageMagicBytes(file.buffer, file.mimetype)) {
    const err = new Error('Uploaded file content does not match its declared image format');
    err.status = 400;
    throw err;
  }
}

function buildObjectKey(folder, mimetype) {
  const safeFolder = String(folder || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = EXT_BY_MIME[mimetype] || '.bin';
  const id = crypto.randomBytes(12).toString('hex');
  return `${safeFolder}/${Date.now()}-${id}${ext}`;
}

async function uploadImage({ buffer, mimetype, size, folder = 'scans' }) {
  validateImageFile({ buffer, mimetype, size: size ?? buffer.length });

  const config = getConfig();
  const key = buildObjectKey(folder, mimetype);

  if (config.storage.driver === 's3') {
    if (!config.storage.bucket || !config.storage.region) {
      throw new Error('AWS_S3_BUCKET and AWS_REGION must be configured when STORAGE_DRIVER=s3');
    }

    const { PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
    const s3 = getS3Client(config.storage);

    await s3.send(
      new PutObjectCommand({
        Bucket: config.storage.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimetype,
        CacheControl: 'private, max-age=86400',
      })
    );

    if (config.storage.publicBaseUrl) {
      return {
        key,
        url: `${config.storage.publicBaseUrl}/${key}`,
        driver: 's3',
      };
    }

    let signedUrl = `s3://${config.storage.bucket}/${key}`;
    if (!customS3Client) {
      const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
      signedUrl = await getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: config.storage.bucket, Key: key }),
        { expiresIn: config.storage.signedUrlTtlSeconds }
      );
    }

    return { key, url: signedUrl, driver: 's3' };
  }

  const targetPath = path.join(LOCAL_UPLOAD_ROOT, key);
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(path.resolve(LOCAL_UPLOAD_ROOT))) {
    const err = new Error('Invalid upload path');
    err.status = 400;
    throw err;
  }
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, buffer);

  return {
    key,
    url: `/uploads/${key}`,
    driver: 'local',
  };
}

/**
 * Saves a generated report export buffer in a private directory (never served publicly).
 */
function savePrivateExportFile(filename, buffer) {
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${String(filename).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const exportDir = path.join(LOCAL_UPLOAD_ROOT, '_private_exports');
  fs.mkdirSync(exportDir, { recursive: true });
  const target = path.resolve(exportDir, safeName);
  if (!target.startsWith(path.resolve(exportDir))) {
    throw new Error('Invalid export path');
  }
  fs.writeFileSync(target, buffer);
  return { fileKey: `_private_exports/${safeName}`, sizeBytes: buffer.length };
}

function readPrivateExportFile(fileKey) {
  if (!fileKey || !fileKey.startsWith('_private_exports/')) return null;
  const target = path.resolve(LOCAL_UPLOAD_ROOT, fileKey);
  if (!target.startsWith(path.resolve(LOCAL_UPLOAD_ROOT, '_private_exports'))) return null;
  if (!fs.existsSync(target)) return null;
  return fs.readFileSync(target);
}

function deleteLocalFileIfPresent(urlOrKey) {
  if (!urlOrKey) return;
  const cleaned = String(urlOrKey).replace(/^\/uploads\//, '').replace(/^\/+/, '');
  const target = path.resolve(LOCAL_UPLOAD_ROOT, cleaned);
  if (!target.startsWith(path.resolve(LOCAL_UPLOAD_ROOT))) return;
  try {
    if (fs.existsSync(target)) fs.unlinkSync(target);
  } catch {
    // non-fatal cleanup error
  }
}

async function resolveImageUrl(storedUrlOrKey) {
  if (!storedUrlOrKey) return null;
  if (/^https?:\/\//i.test(storedUrlOrKey) || storedUrlOrKey.startsWith('/uploads/')) {
    return storedUrlOrKey;
  }

  const config = getConfig();
  if (config.storage.driver === 's3' && config.storage.bucket && config.storage.region) {
    if (config.storage.publicBaseUrl) {
      return `${config.storage.publicBaseUrl}/${storedUrlOrKey.replace(/^\/+/, '')}`;
    }
    if (!customS3Client) {
      const { GetObjectCommand } = require('@aws-sdk/client-s3');
      const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
      const s3 = getS3Client(config.storage);
      return getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: config.storage.bucket, Key: storedUrlOrKey }),
        { expiresIn: config.storage.signedUrlTtlSeconds }
      );
    }
  }
  return storedUrlOrKey;
}

module.exports = {
  ALLOWED_IMAGE_MIME_TYPES,
  validateImageFile,
  buildObjectKey,
  uploadImage,
  savePrivateExportFile,
  readPrivateExportFile,
  deleteLocalFileIfPresent,
  resolveImageUrl,
  setS3ClientForTests,
};
