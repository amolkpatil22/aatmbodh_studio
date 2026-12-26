import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: npm run thumb -- <story-slug>');
  process.exit(1);
}

const thumbDir = path.join('stories', slug, 'thumbnails');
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
  ['remotion', 'still', 'src/index.ts', `${slug}-thumb`, outPng, '--gl=angle'],
  { stdio: 'inherit' }
);

console.log(`Thumbnail generated: ${outPng} (1080x1920, title centered for 3:4 grid crop)`);
