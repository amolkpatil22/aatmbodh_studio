import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  EpisodeScriptSchema,
  EpisodeStoryboardSchema,
  EpisodeTimestampsSchema,
  type EpisodeRenderProps,
  type ThumbnailRenderProps,
} from '../src/types/episode';
import {
  ROOT_DIR,
  extractSlugFromFolder,
  getLatestVersion,
  getNextVersion,
  parseArgs,
  readJson,
  resolveEpisodeDir,
  writeJson,
} from './lib/utils';

/**
 * Renders versioned video (_vN.mp4), thumbnail (thumb_vN.png),
 * and Instagram 3:4 grid crop preview (grid_preview_vN.png for Shorts).
 * Never overwrites older versions.
 */
function main() {
  const args = parseArgs();
  if (!args.episode || typeof args.episode !== 'string') {
    throw new Error('Usage: npm run render:episode -- --episode <folder> [--version <N>]');
  }

  const episodeDir = resolveEpisodeDir(args.episode);
  const folderName = path.basename(episodeDir);
  const slug = extractSlugFromFolder(folderName);

  const script = EpisodeScriptSchema.parse(readJson(path.join(episodeDir, 'script.json')));
  const storyboard = EpisodeStoryboardSchema.parse(readJson(path.join(episodeDir, 'storyboard.json')));
  const timestamps = EpisodeTimestampsSchema.parse(
    readJson(path.join(episodeDir, 'audio', 'timestamps.json')),
  );

  const latestAudioV = getLatestVersion(path.join(episodeDir, 'audio'), 'master_', '.wav');
  const latestRenderV = getLatestVersion(path.join(episodeDir, 'renders'), undefined, '.mp4');
  const version = args.version
    ? Number(args.version)
    : latestRenderV !== null
      ? latestRenderV + 1
      : latestAudioV ?? getNextVersion(episodeDir);

  const effectiveDur = Math.max(storyboard.durationSec, timestamps.totalDurationSec);
  if (storyboard.format === 'short' && effectiveDur >= 90) {
    throw new Error(
      `Blocked render: short-form duration (${effectiveDur.toFixed(2)}s) >= 90s hard limit. Trim script first.`,
    );
  }
  storyboard.durationSec = Number(effectiveDur.toFixed(3));

  let audioSrc: string | undefined;
  let stagedAudioPath: string | undefined;
  if (latestAudioV !== null) {
    const masterWav = path.join(episodeDir, 'audio', `master_v${latestAudioV}.wav`);
    const pubDir = path.join(ROOT_DIR, 'public', 'tmp-render');
    fs.mkdirSync(pubDir, { recursive: true });
    const stagedName = `${folderName}_master_v${latestAudioV}.wav`;
    stagedAudioPath = path.join(pubDir, stagedName);
    fs.copyFileSync(masterWav, stagedAudioPath);
    audioSrc = `tmp-render/${stagedName}`;
  }

  const renderProps: EpisodeRenderProps = {
    script,
    storyboard,
    timestamps,
    audioSrc,
  };
  const propsPath = path.join(episodeDir, 'qa', `render_props_v${version}.json`);
  writeJson(propsPath, renderProps);

  const compId = storyboard.format === 'long' ? 'AatmbodhLong' : 'AatmbodhShort';
  const outMp4 = path.join(episodeDir, 'renders', `${slug}_v${version}.mp4`);
  if (fs.existsSync(outMp4)) {
    throw new Error(`Refusing to overwrite existing render ${outMp4}. Pass a higher --version.`);
  }
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  console.log(`Rendering ${compId} -> ${path.relative(ROOT_DIR, outMp4)} ...`);
  try {
    execFileSync(
      'npx',
      ['remotion', 'render', 'src/index.ts', compId, outMp4, `--props=${propsPath}`],
      { stdio: 'inherit' },
    );
  } finally {
    if (stagedAudioPath && fs.existsSync(stagedAudioPath)) {
      fs.rmSync(stagedAudioPath, { force: true });
    }
  }

  // Thumbnail render
  const thumbComp = storyboard.format === 'long' ? 'ThumbnailLong' : 'ThumbnailShort';
  const thumbProps: ThumbnailRenderProps = {
    title: script.thumbnailTitle,
    mood: storyboard.thumbnailMood ?? script.visualMood,
    characterPreset: storyboard.thumbnailCharacter ?? 'krishna',
    format: storyboard.format,
    seriesBadge: storyboard.showSeriesBadge ?? script.seriesLabel,
  };
  const thumbPropsPath = path.join(episodeDir, 'qa', `thumb_props_v${version}.json`);
  writeJson(thumbPropsPath, thumbProps);
  const thumbOut = path.join(episodeDir, 'thumbnails', `thumb_v${version}.png`);
  fs.mkdirSync(path.dirname(thumbOut), { recursive: true });

  console.log(`Rendering ${thumbComp} -> ${path.relative(ROOT_DIR, thumbOut)} ...`);
  execFileSync(
    'npx',
    ['remotion', 'still', 'src/index.ts', thumbComp, thumbOut, `--props=${thumbPropsPath}`],
    { stdio: 'inherit' },
  );

  // Generate exact Instagram 3:4 center crop preview (1080x1440 from 1080x1920)
  if (storyboard.format === 'short') {
    const gridOut = path.join(episodeDir, 'thumbnails', `grid_preview_v${version}.png`);
    execFileSync(
      'ffmpeg',
      ['-y', '-i', thumbOut, '-vf', 'crop=1080:1440:0:240', gridOut],
      { stdio: 'inherit' },
    );
    console.log(`Generated IG 3:4 grid preview: ${path.relative(ROOT_DIR, gridOut)}`);
  }

  console.log(`\nRender complete for version v${version}!`);
}

main();
