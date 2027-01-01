const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { prisma } = require('../lib/prisma');
const { hasPermission } = require('../lib/rbac');
const {
  escapeCsvCell,
  sanitizeSpreadsheetCell,
  maskPhone,
  maskEmail,
  redactConversationText,
} = require('../lib/security');
const { getRuntimeMetricsSnapshot } = require('../lib/telemetry');

const MAX_EXPORT_ROWS = 5000;
const EXPORT_TTL_HOURS = 24;

const REPORT_DEFINITIONS = {
  platform_usage: {
    title: 'Platform Usage Summary',
    description: 'Daily user registrations, scans, advisor queries, and activity totals.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'date', label: 'Date' },
      { key: 'newUsers', label: 'New Users' },
      { key: 'totalScans', label: 'Crop Scans' },
      { key: 'advisorMessages', label: 'Advisor Queries' },
      { key: 'calendarEvents', label: 'Calendar Events' },
    ],
  },
  farmer_registrations: {
    title: 'Farmer Registrations',
    description: 'Registered accounts with masked contact information and farm summaries.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'id', label: 'User ID' },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone', sensitive: true },
      { key: 'email', label: 'Email', sensitive: true },
      { key: 'state', label: 'State' },
      { key: 'district', label: 'District' },
      { key: 'language', label: 'Language' },
      { key: 'status', label: 'Status' },
      { key: 'farmCount', label: 'Farms' },
      { key: 'scanCount', label: 'Scans' },
      { key: 'createdAt', label: 'Registered At' },
    ],
  },
  farm_summaries: {
    title: 'Farm Summaries (Aggregated)',
    description: 'Registered farms with crop, area, unit, and regional summary (coordinates protected).',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'id', label: 'Farm ID' },
      { key: 'name', label: 'Farm Name' },
      { key: 'cropType', label: 'Crop' },
      { key: 'area', label: 'Area' },
      { key: 'areaUnit', label: 'Unit' },
      { key: 'state', label: 'State' },
      { key: 'district', label: 'District' },
      { key: 'status', label: 'Status' },
      { key: 'coordinates', label: 'Coordinates (Restricted)', sensitive: true },
      { key: 'createdAt', label: 'Created At' },
    ],
  },
  crop_scans: {
    title: 'Crop AI Scans Report',
    description: 'Crop disease scan volume, predicted labels, confidence, status, and review state.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'id', label: 'Scan ID' },
      { key: 'cropType', label: 'Crop' },
      { key: 'diseaseName', label: 'Predicted Finding' },
      { key: 'severity', label: 'Severity' },
      { key: 'confidence', label: 'Model Confidence (%)' },
      { key: 'status', label: 'Processing Status' },
      { key: 'reviewStatus', label: 'Expert Review' },
      { key: 'provider', label: 'Model / Provider' },
      { key: 'createdAt', label: 'Scanned At' },
    ],
  },
  expert_reviews: {
    title: 'Expert-Reviewed Findings',
    description: 'Scans confirmed or corrected by agricultural experts (separates AI predictions from verified findings).',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'id', label: 'Scan ID' },
      { key: 'cropType', label: 'Crop' },
      { key: 'predicted', label: 'AI Prediction' },
      { key: 'confirmedDisease', label: 'Confirmed Finding' },
      { key: 'reviewStatus', label: 'Review Status' },
      { key: 'correctionReason', label: 'Correction Reason' },
      { key: 'reviewedAt', label: 'Reviewed At' },
    ],
  },
  advisor_performance: {
    title: 'Kisan AI Advisor Performance',
    description: 'Redacted request volume, latency, provider breakdown, and feedback signals.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'id', label: 'Message ID' },
      { key: 'provider', label: 'Provider / Model' },
      { key: 'latencyMs', label: 'Latency (ms)' },
      { key: 'feedback', label: 'User Feedback' },
      { key: 'flagged', label: 'Flagged' },
      { key: 'excerpt', label: 'Redacted Excerpt' },
      { key: 'createdAt', label: 'Created At' },
    ],
  },
  weather_integration: {
    title: 'Weather Integration Cache & Health',
    description: 'Cached forecast grid points, providers, refresh times, and error counts.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'id', label: 'Cache ID' },
      { key: 'grid', label: 'Grid Point (Rounded)' },
      { key: 'provider', label: 'Provider' },
      { key: 'errorCount', label: 'Errors' },
      { key: 'lastError', label: 'Last Error' },
      { key: 'fetchedAt', label: 'Last Refreshed' },
    ],
  },
  market_prices: {
    title: 'Market Prices Snapshot',
    description: 'Mandi commodity rates, source attribution, freshness status, and reported dates.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'crop', label: 'Commodity' },
      { key: 'variety', label: 'Variety' },
      { key: 'mandi', label: 'Mandi' },
      { key: 'district', label: 'District' },
      { key: 'state', label: 'State' },
      { key: 'price', label: 'Modal Price' },
      { key: 'unit', label: 'Unit' },
      { key: 'source', label: 'Source' },
      { key: 'dataStatus', label: 'Freshness Status' },
      { key: 'fetchedAt', label: 'Last Synced' },
    ],
  },
  regional_activity: {
    title: 'Regional Activity Breakdown',
    description: 'Aggregated farmer, farm, and scan activity grouped by state.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'state', label: 'State' },
      { key: 'farmers', label: 'Registered Farmers' },
      { key: 'farms', label: 'Active Farms' },
      { key: 'scans', label: 'Total Scans' },
    ],
  },
  system_performance: {
    title: 'System Performance & Route Telemetry',
    description: 'Runtime API volume, latency, and error metrics collected since process boot.',
    requiredPermission: 'reports:export',
    columns: [
      { key: 'route', label: 'Route' },
      { key: 'count', label: 'Requests' },
      { key: 'errors', label: '4xx/5xx Errors' },
      { key: 'avgLatencyMs', label: 'Avg Latency (ms)' },
    ],
  },
  audit_history: {
    title: 'Administrative Audit History',
    description: 'Immutable log of privileged administrative operations (sensitive fields redacted).',
    requiredPermission: 'reports:export_audit',
    columns: [
      { key: 'id', label: 'Log ID' },
      { key: 'actorRole', label: 'Actor Role' },
      { key: 'action', label: 'Action' },
      { key: 'resourceType', label: 'Resource Type' },
      { key: 'resourceId', label: 'Resource ID' },
      { key: 'outcome', label: 'Outcome' },
      { key: 'reason', label: 'Reason' },
      { key: 'correlationId', label: 'Correlation ID' },
      { key: 'createdAt', label: 'Timestamp' },
    ],
  },
};

function parseDateRange(filters = {}) {
  const createdAt = {};
  if (filters.dateFrom) {
    const d = new Date(filters.dateFrom);
    if (!Number.isNaN(d.getTime())) createdAt.gte = d;
  }
  if (filters.dateTo) {
    const d = new Date(filters.dateTo);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999);
      createdAt.lte = d;
    }
  }
  return Object.keys(createdAt).length ? createdAt : undefined;
}

function getAllowedColumns(reportType, userRole, requestedColumns) {
  const def = REPORT_DEFINITIONS[reportType];
  if (!def) throw Object.assign(new Error(`Unknown report type: ${reportType}`), { status: 400 });
  const canSensitive = hasPermission(userRole, 'reports:export_sensitive');
  const permitted = def.columns.filter((c) => !c.sensitive || canSensitive);

  if (Array.isArray(requestedColumns) && requestedColumns.length > 0) {
    const selected = permitted.filter((c) => requestedColumns.includes(c.key));
    return selected.length > 0 ? selected : permitted;
  }
  return permitted;
}

function formatDate(d) {
  if (!d) return '';
  const dt = d instanceof Date ? d : new Date(d);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

async function queryReportRows(reportType, filters = {}, userRole = 'analyst') {
  const dateFilter = parseDateRange(filters);
  const canSensitive = hasPermission(userRole, 'reports:export_sensitive');
  const region = filters.region ? String(filters.region).trim() : '';
  const crop = filters.crop ? String(filters.crop).trim() : '';
  const status = filters.status ? String(filters.status).trim() : '';

  switch (reportType) {
    case 'farmer_registrations': {
      const where = {
        ...(dateFilter && { createdAt: dateFilter }),
        ...(region && { state: { contains: region, mode: 'insensitive' } }),
        ...(status && { status }),
      };
      const users = await prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: MAX_EXPORT_ROWS,
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          state: true,
          district: true,
          language: true,
          status: true,
          createdAt: true,
          _count: { select: { farms: true, scans: true } },
        },
      });
      return users.map((u) => ({
        id: u.id,
        name: u.name || 'Unnamed Farmer',
        phone: canSensitive ? u.phone : maskPhone(u.phone),
        email: canSensitive ? u.email || '' : maskEmail(u.email) || '',
        state: u.state || 'Unspecified',
        district: u.district || 'Unspecified',
        language: u.language,
        status: u.status,
        farmCount: u._count.farms,
        scanCount: u._count.scans,
        createdAt: formatDate(u.createdAt),
      }));
    }

    case 'farm_summaries': {
      const where = {
        ...(dateFilter && { createdAt: dateFilter }),
        ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
        ...(status && { status }),
        ...(region && { user: { state: { contains: region, mode: 'insensitive' } } }),
      };
      const farms = await prisma.farm.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: MAX_EXPORT_ROWS,
        include: { user: { select: { state: true, district: true } } },
      });
      return farms.map((f) => ({
        id: f.id,
        name: f.name || 'Unnamed Plot',
        cropType: f.cropType || 'Unspecified',
        area: f.area ?? 0,
        areaUnit: f.areaUnit || 'acres',
        state: f.user?.state || 'Unspecified',
        district: f.user?.district || 'Unspecified',
        status: f.status || 'active',
        coordinates:
          canSensitive && f.latitude != null && f.longitude != null
            ? `${f.latitude.toFixed(4)}, ${f.longitude.toFixed(4)}`
            : 'Redacted',
        createdAt: formatDate(f.createdAt),
      }));
    }

    case 'crop_scans': {
      const where = {
        ...(dateFilter && { createdAt: dateFilter }),
        ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
        ...(status && { status }),
      };
      const scans = await prisma.scan.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: MAX_EXPORT_ROWS,
      });
      return scans.map((s) => ({
        id: s.id,
        cropType: s.cropType,
        diseaseName: s.diseaseName || 'Unknown',
        severity: s.severity || 'Unknown',
        confidence: s.confidence ?? '',
        status: s.status,
        reviewStatus: s.reviewStatus,
        provider: s.provider || 'Not recorded',
        createdAt: formatDate(s.createdAt),
      }));
    }

    case 'expert_reviews': {
      const where = {
        reviewStatus: { in: ['confirmed', 'corrected', 'rejected'] },
        ...(dateFilter && { reviewedAt: dateFilter }),
        ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
        ...(status && { reviewStatus: status }),
      };
      const scans = await prisma.scan.findMany({
        where,
        orderBy: { reviewedAt: 'desc' },
        take: MAX_EXPORT_ROWS,
      });
      return scans.map((s) => ({
        id: s.id,
        cropType: s.cropType,
        predicted: s.diseaseName || 'Unknown',
        confirmedDisease: s.confirmedDisease || '',
        reviewStatus: s.reviewStatus,
        correctionReason: s.correctionReason || '',
        reviewedAt: formatDate(s.reviewedAt),
      }));
    }

    case 'advisor_performance': {
      const where = {
        role: 'assistant',
        ...(dateFilter && { createdAt: dateFilter }),
        ...(status === 'flagged' && { flagged: true }),
      };
      const msgs = await prisma.chatMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: MAX_EXPORT_ROWS,
      });
      return msgs.map((m) => ({
        id: m.id,
        provider: m.provider || 'Not recorded',
        latencyMs: m.latencyMs ?? '',
        feedback: m.feedback || 'none',
        flagged: m.flagged ? 'Yes' : 'No',
        excerpt: redactConversationText(m.content).slice(0, 140),
        createdAt: formatDate(m.createdAt),
      }));
    }

    case 'weather_integration': {
      const caches = await prisma.weatherCache.findMany({
        orderBy: { fetchedAt: 'desc' },
        take: MAX_EXPORT_ROWS,
      });
      return caches.map((c) => ({
        id: c.id,
        grid: `${c.latKey.toFixed(2)}, ${c.lonKey.toFixed(2)}`,
        provider: c.provider,
        errorCount: c.errorCount,
        lastError: c.lastError || '',
        fetchedAt: formatDate(c.fetchedAt),
      }));
    }

    case 'market_prices': {
      const where = {
        ...(region && { state: { contains: region, mode: 'insensitive' } }),
        ...(crop && { crop: { contains: crop, mode: 'insensitive' } }),
        ...(status && { dataStatus: status }),
      };
      const prices = await prisma.mandiPrice.findMany({
        where,
        orderBy: { fetchedAt: 'desc' },
        take: MAX_EXPORT_ROWS,
      });
      return prices.map((p) => ({
        crop: p.crop,
        variety: p.variety,
        mandi: p.mandi,
        district: p.district,
        state: p.state,
        price: p.price,
        unit: p.unit,
        source: p.source,
        dataStatus: p.dataStatus,
        fetchedAt: formatDate(p.fetchedAt),
      }));
    }

    case 'regional_activity': {
      const users = await prisma.user.findMany({
        where: region ? { state: { contains: region, mode: 'insensitive' } } : undefined,
        select: { state: true, _count: { select: { farms: true, scans: true } } },
      });
      const map = new Map();
      for (const u of users) {
        const key = u.state || 'Unspecified';
        const cur = map.get(key) || { state: key, farmers: 0, farms: 0, scans: 0 };
        cur.farmers += 1;
        cur.farms += u._count.farms;
        cur.scans += u._count.scans;
        map.set(key, cur);
      }
      return Array.from(map.values()).sort((a, b) => b.farmers - a.farmers);
    }

    case 'platform_usage': {
      const [users, scans, messages, events] = await Promise.all([
        prisma.user.findMany({ where: dateFilter ? { createdAt: dateFilter } : undefined, select: { createdAt: true } }),
        prisma.scan.findMany({ where: dateFilter ? { createdAt: dateFilter } : undefined, select: { createdAt: true } }),
        prisma.chatMessage.findMany({
          where: { role: 'user', ...(dateFilter && { createdAt: dateFilter }) },
          select: { createdAt: true },
        }),
        prisma.calendarEvent.findMany({
          where: dateFilter ? { createdAt: dateFilter } : undefined,
          select: { createdAt: true },
        }),
      ]);
      const buckets = new Map();
      const bump = (dt, field) => {
        const day = formatDate(dt).slice(0, 10);
        if (!day) return;
        const row = buckets.get(day) || { date: day, newUsers: 0, totalScans: 0, advisorMessages: 0, calendarEvents: 0 };
        row[field] += 1;
        buckets.set(day, row);
      };
      users.forEach((u) => bump(u.createdAt, 'newUsers'));
      scans.forEach((s) => bump(s.createdAt, 'totalScans'));
      messages.forEach((m) => bump(m.createdAt, 'advisorMessages'));
      events.forEach((e) => bump(e.createdAt, 'calendarEvents'));
      return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
    }

    case 'system_performance': {
      const snap = getRuntimeMetricsSnapshot();
      return snap.topRoutes;
    }

    case 'audit_history': {
      const logs = await prisma.auditLog.findMany({
        where: {
          ...(dateFilter && { createdAt: dateFilter }),
          ...(status && { outcome: status }),
        },
        orderBy: { createdAt: 'desc' },
        take: MAX_EXPORT_ROWS,
      });
      return logs.map((l) => ({
        id: l.id,
        actorRole: l.actorRole || 'system',
        action: l.action,
        resourceType: l.resourceType,
        resourceId: l.resourceId || '',
        outcome: l.outcome,
        reason: l.reason || '',
        correlationId: l.correlationId || '',
        createdAt: formatDate(l.createdAt),
      }));
    }

    default:
      throw Object.assign(new Error(`Unsupported report type: ${reportType}`), { status: 400 });
  }
}

function buildCsvBuffer(columns, rows) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCsvCell(row[c.key])).join(','));
  // UTF-8 BOM ensures Excel opens Devanagari/Unicode characters correctly
  return Buffer.from(`\uFEFF${[header, ...lines].join('\r\n')}\r\n`, 'utf8');
}

async function buildXlsxBuffer(def, columns, rows, filters) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Satyam Agro Tech';
  wb.created = new Date();

  const summary = wb.addWorksheet('Summary');
  summary.columns = [
    { header: 'Field', key: 'field', width: 26 },
    { header: 'Value', key: 'value', width: 52 },
  ];
  summary.addRow({ field: 'Report Title', value: sanitizeSpreadsheetCell(def.title) });
  summary.addRow({ field: 'Description', value: sanitizeSpreadsheetCell(def.description) });
  summary.addRow({ field: 'Generated At (UTC)', value: new Date().toISOString() });
  summary.addRow({ field: 'Record Count', value: rows.length });
  summary.addRow({ field: 'Applied Filters', value: sanitizeSpreadsheetCell(JSON.stringify(filters || {})) });
  summary.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  summary.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D2E' } };

  const ws = wb.addWorksheet('Data');
  ws.columns = columns.map((c) => ({
    header: c.label,
    key: c.key,
    width: Math.min(40, Math.max(14, c.label.length + 6)),
  }));
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D2E' } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };

  for (const row of rows) {
    const safeRow = {};
    for (const c of columns) {
      const val = sanitizeSpreadsheetCell(row[c.key]);
      safeRow[c.key] = val;
    }
    ws.addRow(safeRow);
  }
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: Math.max(1, columns.length) },
  };

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

function buildPdfBuffer(def, columns, rows, filters) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: columns.length > 5 ? 'landscape' : 'portrait',
      margin: 40,
      bufferPages: true,
      info: {
        Title: def.title,
        Author: 'Satyam Agro Tech Platform',
      },
    });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    // Header banner
    doc.rect(doc.page.margins.left, 36, pageWidth, 56).fill('#0F3D2E');
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('SATYAM AGRO TECH', doc.page.margins.left + 16, 48);
    doc.fontSize(11).font('Helvetica').fillColor('#CFE6D9').text(def.title, doc.page.margins.left + 16, 70);

    doc.moveDown(2.8);
    doc.fillColor('#141D18').fontSize(9).font('Helvetica');
    doc.text(`Generated: ${new Date().toISOString()}   |   Records: ${rows.length}   |   Source: Satyam Agro PostgreSQL Database`);
    doc.text(`Filters: ${JSON.stringify(filters || {})}`);
    doc.moveDown(1);

    const cols = columns.slice(0, 8);
    const colWidth = pageWidth / Math.max(1, cols.length);
    let y = doc.y;

    const drawHeader = () => {
      doc.rect(doc.page.margins.left, y, pageWidth, 22).fill('#E8F2EC');
      doc.fillColor('#0F3D2E').fontSize(8).font('Helvetica-Bold');
      cols.forEach((col, i) => {
        doc.text(String(col.label).slice(0, 20), doc.page.margins.left + i * colWidth + 4, y + 6, {
          width: colWidth - 8,
          ellipsis: true,
        });
      });
      y += 24;
    };

    drawHeader();
    doc.font('Helvetica').fontSize(7.5).fillColor('#141D18');

    if (rows.length === 0) {
      doc.text('No records match the selected filters.', doc.page.margins.left + 6, y + 8);
    } else {
      for (const row of rows.slice(0, 500)) {
        if (y > doc.page.height - 70) {
          doc.addPage();
          y = 44;
          drawHeader();
          doc.font('Helvetica').fontSize(7.5).fillColor('#141D18');
        }
        cols.forEach((col, i) => {
          const val = sanitizeSpreadsheetCell(row[col.key]);
          doc.text(String(val ?? '').slice(0, 40), doc.page.margins.left + i * colWidth + 4, y + 3, {
            width: colWidth - 8,
            ellipsis: true,
          });
        });
        doc.moveTo(doc.page.margins.left, y + 17).lineTo(doc.page.margins.left + pageWidth, y + 17).strokeColor('#E0DCD1').lineWidth(0.5).stroke();
        y += 19;
      }
      if (rows.length > 500) {
        doc.moveDown(0.5).fillColor('#66756C').fontSize(8).text(`Note: PDF displays first 500 of ${rows.length} rows. Use CSV or Excel for the full dataset.`);
      }
    }

    // Add page numbers
    const pages = doc.bufferedPageRange();
    for (let i = pages.start; i < pages.start + pages.count; i++) {
      doc.switchToPage(i);
      doc.fillColor('#66756C').fontSize(8).text(
        `Page ${i + 1} of ${pages.count}  •  Confidential Operations Report`,
        doc.page.margins.left,
        doc.page.height - 28,
        { width: pageWidth, align: 'center' }
      );
    }

    doc.end();
  });
}

async function generateReportBuffer({ reportType, format, filters = {}, columns: requestedCols, userRole }) {
  const def = REPORT_DEFINITIONS[reportType];
  if (!def) throw Object.assign(new Error(`Unknown report type: ${reportType}`), { status: 400 });
  if (!hasPermission(userRole, def.requiredPermission)) {
    throw Object.assign(new Error('Insufficient permissions to export this report'), { status: 403 });
  }

  const columns = getAllowedColumns(reportType, userRole, requestedCols);
  const rows = await queryReportRows(reportType, filters, userRole);

  let buffer;
  let contentType;
  let ext;
  if (format === 'csv') {
    buffer = buildCsvBuffer(columns, rows);
    contentType = 'text/csv; charset=utf-8';
    ext = 'csv';
  } else if (format === 'xlsx') {
    buffer = await buildXlsxBuffer(def, columns, rows, filters);
    contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    ext = 'xlsx';
  } else if (format === 'pdf') {
    buffer = await buildPdfBuffer(def, columns, rows, filters);
    contentType = 'application/pdf';
    ext = 'pdf';
  } else {
    throw Object.assign(new Error('Unsupported export format. Use csv, xlsx, or pdf.'), { status: 400 });
  }

  return {
    title: def.title,
    filename: `${reportType}-${new Date().toISOString().slice(0, 10)}.${ext}`,
    contentType,
    buffer,
    recordCount: rows.length,
    columns: columns.map((c) => c.key),
    expiresAt: new Date(Date.now() + EXPORT_TTL_HOURS * 3600 * 1000),
  };
}

module.exports = {
  REPORT_DEFINITIONS,
  MAX_EXPORT_ROWS,
  getAllowedColumns,
  queryReportRows,
  buildCsvBuffer,
  buildXlsxBuffer,
  buildPdfBuffer,
  generateReportBuffer,
};
