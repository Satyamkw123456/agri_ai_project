const { execSync } = require('child_process');
const fs = require('fs');
try {
  const out = execSync('npx prisma validate', { encoding: 'utf8' });
  fs.writeFileSync('out.txt', out);
} catch (e) {
  fs.writeFileSync('out.txt', e.stderr || e.stdout || e.message);
}
