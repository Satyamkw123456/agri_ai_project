const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeRole, isAdminRole, hasPermission, getPermissionsForRole } = require('../../src/lib/rbac');
const {
  verifyImageMagicBytes,
  sanitizeSpreadsheetCell,
  escapeCsvCell,
  maskPhone,
  maskEmail,
  redactObject,
  redactConversationText,
  isSafeHttpUrl,
} = require('../../src/lib/security');
const {
  buildCsvBuffer,
  buildXlsxBuffer,
  buildPdfBuffer,
  getAllowedColumns,
  REPORT_DEFINITIONS,
} = require('../../src/services/reportService');

describe('Least-Privilege RBAC Permission Matrix', () => {
  it('blocks farmer role from all administrative permissions', () => {
    assert.equal(isAdminRole('farmer'), false);
    assert.equal(hasPermission('farmer', 'admin:access'), false);
    assert.equal(hasPermission('farmer', 'users:suspend'), false);
    assert.equal(hasPermission('farmer', 'reports:export'), false);
    assert.equal(getPermissionsForRole('farmer').length, 0);
  });

  it('normalizes legacy admin -> super_admin and expert -> agri_expert', () => {
    assert.equal(normalizeRole('admin'), 'super_admin');
    assert.equal(normalizeRole('expert'), 'agri_expert');
    assert.equal(hasPermission('admin', 'users:manage_roles'), true);
    assert.equal(hasPermission('expert', 'scans:review'), true);
  });

  it('enforces least-privilege separation across staff roles', () => {
    assert.equal(hasPermission('analyst', 'analytics:view'), true);
    assert.equal(hasPermission('analyst', 'reports:export'), true);
    assert.equal(hasPermission('analyst', 'reports:export_sensitive'), false);
    assert.equal(hasPermission('analyst', 'users:suspend'), false);
    assert.equal(hasPermission('analyst', 'users:manage_roles'), false);

    assert.equal(hasPermission('content_editor', 'content:create'), true);
    assert.equal(hasPermission('content_editor', 'content:publish'), false);

    assert.equal(hasPermission('agri_expert', 'scans:review'), true);
    assert.equal(hasPermission('agri_expert', 'market:edit'), false);

    assert.equal(hasPermission('support_agent', 'support:manage'), true);
    assert.equal(hasPermission('support_agent', 'reports:export_audit'), false);
  });
});

describe('Security & Sanitization Helpers', () => {
  it('rejects spoofed MIME types via magic-byte verification', () => {
    const fakePng = Buffer.from('not-actually-a-png-file');
    assert.equal(verifyImageMagicBytes(fakePng, 'image/png'), false);

    const realPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    assert.equal(verifyImageMagicBytes(realPng, 'image/png'), true);

    const realJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    assert.equal(verifyImageMagicBytes(realJpeg, 'image/jpeg'), true);

    const realWebp = Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 ', 'binary');
    assert.equal(verifyImageMagicBytes(realWebp, 'image/webp'), true);
  });

  it('neutralizes CSV and spreadsheet formula injection vectors (OWASP)', () => {
    assert.equal(sanitizeSpreadsheetCell('=CMD|"/c calc"!A0'), `'=CMD|"/c calc"!A0`);
    assert.equal(sanitizeSpreadsheetCell('+1+2'), `'+1+2`);
    assert.equal(sanitizeSpreadsheetCell('-1+2'), `'-1+2`);
    assert.equal(sanitizeSpreadsheetCell('@SUM(A1:A5)'), `'@SUM(A1:A5)`);
    assert.equal(sanitizeSpreadsheetCell('＝HYPERLINK("http://evil")'), `'＝HYPERLINK("http://evil")`);
    assert.equal(escapeCsvCell('=1+1'), `"'=1+1"`);
    assert.equal(escapeCsvCell('He said "hi"'), `"He said ""hi"""`);
  });

  it('masks PII and redacts secrets/conversations', () => {
    assert.equal(maskPhone('9876543210'), '******3210');
    assert.equal(maskEmail('farmer@example.com'), 'fa***@example.com');

    const cleaned = redactObject({
      action: 'UPDATE',
      password: 'secret-value',
      apiKey: 'sk-12345',
      nested: { accessToken: 'jwt-abc', crop: 'Wheat' },
    });
    assert.equal(cleaned.password, '[REDACTED]');
    assert.equal(cleaned.apiKey, '[REDACTED]');
    assert.equal(cleaned.nested.accessToken, '[REDACTED]');
    assert.equal(cleaned.nested.crop, 'Wheat');

    const convo = redactConversationText('Call me at 9876543210 or test@example.com Aadhaar 1234 5678 9012');
    assert.ok(!convo.includes('9876543210'));
    assert.ok(!convo.includes('test@example.com'));
    assert.ok(!convo.includes('1234 5678 9012'));
  });

  it('blocks dangerous URL schemes', () => {
    assert.equal(isSafeHttpUrl('https://pmkisan.gov.in/'), true);
    assert.equal(isSafeHttpUrl('http://example.com'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
  });
});

describe('Report Export Engine (CSV / XLSX / PDF)', () => {
  const cols = [
    { key: 'name', label: 'Name' },
    { key: 'crop', label: 'Crop' },
    { key: 'note', label: 'Note' },
  ];
  const sampleRows = [
    { name: 'Plot A', crop: 'Wheat', note: '=HYPERLINK("http://evil.test")' },
    { name: 'Plot B', crop: 'Onion', note: 'Normal text, with comma' },
  ];

  it('restricts sensitive columns based on RBAC role', () => {
    const analystCols = getAllowedColumns('farmer_registrations', 'analyst');
    assert.equal(analystCols.some((c) => c.key === 'phone'), false);
    assert.equal(analystCols.some((c) => c.key === 'email'), false);

    const superCols = getAllowedColumns('farmer_registrations', 'super_admin');
    assert.equal(superCols.some((c) => c.key === 'phone'), true);
    assert.equal(superCols.some((c) => c.key === 'email'), true);
  });

  it('generates UTF-8 CSV buffer with formula neutralization', () => {
    const buf = buildCsvBuffer(cols, sampleRows);
    const text = buf.toString('utf8');
    assert.ok(text.startsWith('\uFEFF"Name","Crop","Note"'));
    assert.ok(text.includes(`"'=HYPERLINK(""http://evil.test"")"`));
  });

  it('generates valid Excel (.xlsx) workbook buffer via ExcelJS', async () => {
    const buf = await buildXlsxBuffer(REPORT_DEFINITIONS.farm_summaries, cols, sampleRows, { region: 'Maharashtra' });
    assert.ok(Buffer.isBuffer(buf) && buf.length > 1000);
    // XLSX is a ZIP archive starting with PK\x03\x04
    assert.equal(buf[0], 0x50);
    assert.equal(buf[1], 0x4b);
  });

  it('generates valid PDF buffer via PDFKit', async () => {
    const buf = await buildPdfBuffer(REPORT_DEFINITIONS.farm_summaries, cols, sampleRows, { region: 'Maharashtra' });
    assert.ok(Buffer.isBuffer(buf) && buf.length > 500);
    assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-');
  });
});
