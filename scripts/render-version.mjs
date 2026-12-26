import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) {
  console.error('Usage: npm run render:next -- <story-slug>');
  process.exit(1);
}

const storyDir = path.join(REPO_ROOT, 'stories', slug);
if (!fs.existsSync(storyDir)) {
  console.error(`Story directory not found: ${storyDir}`);
  process.exit(1);
}

const outDir = path.join(storyDir, 'out');
fs.mkdirSync(outDir, { recursive: true });

const existing = fs
  .readdirSync(outDir)
  .map((file) => {
    const match = file.match(/^v(\d+)\.mp4$/i);
    return match ? Number(match[1]) : 0;
  })
  .filter((n) => n > 0);

const nextVersion = existing.length > 0 ? Math.max(...existing) + 1 : 1;
const outputFile = path.join(outDir, `v${nextVersion}.mp4`);

console.log(`Rendering ${slug} -> ${outputFile} (preserving all older versions)...`);

execFileSync(
  'npx',
  [
    'remotion',
    'render',
    'src/index.ts',
    slug,
    outputFile,
    '--gl=angle',
    '--codec=h264',
    '--pixel-format=yuv420p',
    '--crf=18',
  ],
  { cwd: REPO_ROOT, stdio: 'inherit' }
);

fs.writeFileSync(
  path.join(outDir, 'LATEST.json'),
  JSON.stringify(
    {
      story: slug,
      latestVersion: `v${nextVersion}`,
      file: `v${nextVersion}.mp4`,
      renderedAt: new Date().toISOString(),
    },
    null,
    2
  )
);

console.log(`Done! Latest render: ${outputFile}`);
