import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
const title = process.argv.slice(3).join(' ').trim();

if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  console.error('Usage: npm run new -- <kebab-case-slug> [optional title]');
  process.exit(1);
}

const templateDir = path.join(REPO_ROOT, 'stories', '_template');
const destDir = path.join(REPO_ROOT, 'stories', slug);

if (fs.existsSync(destDir)) {
  console.error(`Story already exists: ${destDir}`);
  process.exit(1);
}

fs.cpSync(templateDir, destDir, {
  recursive: true,
  filter: (src) => path.basename(src) !== '.DS_Store',
});

for (const sub of ['assets', 'audio', 'out', 'thumbnails']) {
  fs.mkdirSync(path.join(destDir, sub), { recursive: true });
}

const scriptPath = path.join(destDir, 'script.json');
if (fs.existsSync(scriptPath)) {
  const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
  script.slug = slug;
  if (title) {
    script.title = title;
  }
  fs.writeFileSync(scriptPath, JSON.stringify(script, null, 2) + '\n');
}

const metaPath = path.join(destDir, 'metadata.md');
if (fs.existsSync(metaPath) && title) {
  const meta = fs.readFileSync(metaPath, 'utf8').replace('<Story Title>', title);
  fs.writeFileSync(metaPath, meta);
}

console.log(`Created story scaffold: ${destDir}`);
console.log('Next steps:');
console.log(`  1. Populate stories/${slug}/script.json`);
console.log(`  2. Check config without spending credits: npm run audio -- ${slug} --dry-run`);
console.log('  3. Wait for explicit user "ok" (Phase 3 approval gate)');
console.log(`  4. Generate TTS via ElevenLabs API: npm run audio -- ${slug}`);
console.log(`  5. Build Scene.tsx / Thumbnail.tsx and register "${slug}" + "${slug}-thumb" in src/Root.tsx`);
