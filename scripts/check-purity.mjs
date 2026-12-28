import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.cwd();

function walk(dir, extensions) {
  const results = [];
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...walk(full, extensions));
    } else if (extensions.some((extension) => entry.endsWith(extension))) {
      if (!entry.endsWith('.test.ts') && !entry.endsWith('.test.tsx')) {
        results.push(full);
      }
    }
  }
  return results;
}

const violations = [];
const relativePath = (file) => relative(root, file).split(sep).join('/');

for (const file of walk(join(root, 'src/core'), ['.ts', '.tsx'])) {
  const path = relativePath(file);
  const text = readFileSync(file, 'utf8');
  if (/from ['"](?:react|react-dom)(?:\/|['"])/.test(text)) {
    violations.push(`${path}: imports React`);
  }
  if (/\bwindow\b|\bdocument\b/.test(text)) {
    violations.push(`${path}: references a DOM global`);
  }
}

for (const file of walk(join(root, 'src'), ['.ts', '.tsx'])) {
  const path = relativePath(file);
  if (path === 'src/core/kinematics.ts') continue;
  const text = readFileSync(file, 'utf8');
  if (/Math\.(sin|cos|tan)\b/.test(text)) {
    violations.push(`${path}: trigonometry outside src/core/kinematics.ts`);
  }
}

if (violations.length > 0) {
  console.error('Purity check failed:');
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exit(1);
}

console.log(
  'Purity check passed: src/core is React/DOM-free and trigonometry lives only in src/core/kinematics.ts.',
);
