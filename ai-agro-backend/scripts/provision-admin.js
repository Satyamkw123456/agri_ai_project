/**
 * Secure Administrator Provisioning Script
 *
 * Normal users CANNOT self-register as administrators through public APIs.
 * Use this CLI script (with DATABASE_URL set) to create or promote an authorized admin:
 *
 *   ADMIN_EMAIL=admin@satyamagrotech.in ADMIN_PHONE=9000000001 ADMIN_PASSWORD='ChangeMe#2026' ADMIN_ROLE=super_admin node scripts/provision-admin.js
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { prisma, disconnectPrisma } = require('../src/lib/prisma');
const { ADMIN_ROLES, normalizeRole } = require('../src/lib/rbac');

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const phone = (process.env.ADMIN_PHONE || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Platform Administrator').trim();
  const role = normalizeRole(process.env.ADMIN_ROLE || 'super_admin');

  if (!email || !phone || password.length < 12) {
    console.error('Error: ADMIN_EMAIL, ADMIN_PHONE, and ADMIN_PASSWORD (min 12 chars) are required.');
    process.exit(1);
  }
  if (!ADMIN_ROLES.has(role)) {
    console.error(`Error: Invalid ADMIN_ROLE "${role}". Allowed: ${Array.from(ADMIN_ROLES).join(', ')}`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { phone },
    update: { email, passwordHash, name, role, status: 'active' },
    create: { phone, email, passwordHash, name, role, status: 'active', language: 'en' },
    select: { id: true, phone: true, email: true, role: true, status: true },
  });

  await prisma.auditLog.create({
    data: {
      actorRole: 'system_cli',
      action: 'ADMIN_PROVISIONED',
      resourceType: 'user',
      resourceId: user.id,
      outcome: 'success',
      reason: 'Provisioned via scripts/provision-admin.js',
      metadata: JSON.stringify({ role: user.role }),
    },
  });

  console.log('✅ Provisioned admin account:', user);
}

main()
  .catch((err) => {
    console.error('❌ Provisioning failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectPrisma();
  });
