import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawArgs = process.argv.slice(2);
const frameArg = rawArgs.find((a) => a.startsWith('--frame='));
const frame = frameArg ? frameArg.split('=')[1] : '0';
const slug = rawArgs.find((a) => !a.startsWith('--'));

if (!slug) {
  console.error('Usage: npm run thumb -- <story-slug> [--frame=0]');
  process.exit(1);
}

const storyDir = path.join(REPO_ROOT, 'stories', slug);
if (!fs.existsSync(storyDir)) {
  console.error(`Story directory not found: ${storyDir}`);
  process.exit(1);
}

const thumbDir = path.join(storyDir, 'thumbnails');
fs.mkdirSync(thumbDir, { recursive: true });

const existing = fs
  .readdirSync(thumbDir)
  .map((f) => {
    const m = f.match(/^thumbnail-v(\d+)\.png$/i);
    return m ? Number(m[1]) : 0;
  })
  .filter((n) => n > 0);

const nextVersion = existing.length > 0 ? Math.max(...existing) + 1 : 1;
const outPng = path.join(thumbDir, `thumbnail-v${nextVersion}.png`);

execFileSync(
  'npx',
  ['remotion', 'still', 'src/index.ts', `${slug}-thumb`, outPng, `--frame=${frame}`, '--gl=angle'],
  { cwd: REPO_ROOT, stdio: 'inherit' }
);

console.log(`Thumbnail generated: ${outPng} (1080x1920, title centered for 3:4 & 4:5 crops)`);
