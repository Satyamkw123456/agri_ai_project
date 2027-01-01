/**
 * Least-Privilege RBAC Role & Permission Matrix
 *
 * Roles:
 * - farmer: standard end user (no admin portal access)
 * - super_admin (legacy alias: admin): full platform configuration & role management
 * - ops_admin: operational oversight, user suspension, weather/market/alerts/system health
 * - agri_expert: reviews crop scans, pest findings, and advisory/scheme accuracy
 * - content_editor: drafts and edits content & government schemes (submit for review)
 * - analyst: views analytics & exports non-sensitive reports
 * - support_agent: handles user inquiries, read-only user lookup, basic support notes
 */

const ROLES = Object.freeze({
  FARMER: 'farmer',
  SUPER_ADMIN: 'super_admin',
  OPS_ADMIN: 'ops_admin',
  AGRI_EXPERT: 'agri_expert',
  CONTENT_EDITOR: 'content_editor',
  ANALYST: 'analyst',
  SUPPORT_AGENT: 'support_agent',
});

const ADMIN_ROLES = new Set([
  ROLES.SUPER_ADMIN,
  ROLES.OPS_ADMIN,
  ROLES.AGRI_EXPERT,
  ROLES.CONTENT_EDITOR,
  ROLES.ANALYST,
  ROLES.SUPPORT_AGENT,
]);

const PERMISSION_MATRIX = Object.freeze({
  // Overview & system
  'admin:access': ['super_admin', 'ops_admin', 'agri_expert', 'content_editor', 'analyst', 'support_agent'],
  'system:view': ['super_admin', 'ops_admin', 'analyst'],
  'system:retry': ['super_admin', 'ops_admin'],
  'settings:manage': ['super_admin'],
  'audit:view': ['super_admin', 'ops_admin', 'analyst'],

  // Users & support
  'users:view': ['super_admin', 'ops_admin', 'support_agent', 'analyst'],
  'users:view_sensitive': ['super_admin', 'ops_admin', 'support_agent'],
  'users:suspend': ['super_admin', 'ops_admin'],
  'users:manage_roles': ['super_admin'],
  'support:manage': ['super_admin', 'ops_admin', 'support_agent'],

  // Farms (aggregated by default)
  'farms:view': ['super_admin', 'ops_admin', 'agri_expert', 'analyst'],
  'farms:view_precise': ['super_admin'],

  // Crop AI scans & pest findings
  'scans:view': ['super_admin', 'ops_admin', 'agri_expert', 'analyst'],
  'scans:review': ['super_admin', 'agri_expert'],

  // Kisan AI advisor
  'advisor:view': ['super_admin', 'ops_admin', 'agri_expert', 'analyst'],
  'advisor:review_redacted': ['super_admin', 'agri_expert', 'ops_admin'],

  // Weather & Alerts
  'weather:view': ['super_admin', 'ops_admin', 'agri_expert', 'analyst'],
  'alerts:view': ['super_admin', 'ops_admin', 'agri_expert', 'content_editor', 'analyst'],
  'alerts:create': ['super_admin', 'ops_admin', 'agri_expert'],
  'alerts:approve': ['super_admin', 'ops_admin'],
  'alerts:publish': ['super_admin', 'ops_admin'],

  // Market data
  'market:view': ['super_admin', 'ops_admin', 'analyst', 'agri_expert'],
  'market:edit': ['super_admin', 'ops_admin'],

  // Content & Government Schemes
  'content:view': ['super_admin', 'ops_admin', 'agri_expert', 'content_editor', 'analyst'],
  'content:create': ['super_admin', 'content_editor', 'agri_expert'],
  'content:edit': ['super_admin', 'content_editor', 'agri_expert'],
  'content:approve': ['super_admin', 'ops_admin', 'agri_expert'],
  'content:publish': ['super_admin', 'ops_admin'],
  'content:delete': ['super_admin'],

  // Analytics & Reports
  'analytics:view': ['super_admin', 'ops_admin', 'analyst', 'agri_expert'],
  'reports:view': ['super_admin', 'ops_admin', 'analyst', 'agri_expert'],
  'reports:export': ['super_admin', 'ops_admin', 'analyst', 'agri_expert'],
  'reports:export_sensitive': ['super_admin'],
  'reports:export_audit': ['super_admin', 'ops_admin'],
});

function normalizeRole(role) {
  const r = String(role || 'farmer').trim().toLowerCase();
  if (r === 'admin') return ROLES.SUPER_ADMIN;
  if (r === 'expert') return ROLES.AGRI_EXPERT;
  return r;
}

function isAdminRole(role) {
  return ADMIN_ROLES.has(normalizeRole(role));
}

function hasPermission(role, permission) {
  const normalized = normalizeRole(role);
  const allowed = PERMISSION_MATRIX[permission];
  if (!allowed) return false;
  return allowed.includes(normalized);
}

function getPermissionsForRole(role) {
  const normalized = normalizeRole(role);
  return Object.entries(PERMISSION_MATRIX)
    .filter(([, roles]) => roles.includes(normalized))
    .map(([perm]) => perm);
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        requiredPermission: permission,
      });
    }
    next();
  };
}

function requireAdminAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!isAdminRole(req.user.role)) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  ROLES,
  ADMIN_ROLES,
  PERMISSION_MATRIX,
  normalizeRole,
  isAdminRole,
  hasPermission,
  getPermissionsForRole,
  requirePermission,
  requireAdminAccess,
};
