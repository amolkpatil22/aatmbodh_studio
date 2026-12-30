import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  EpisodeScriptSchema,
  EpisodeStoryboardSchema,
  EpisodeTimestampsSchema,
} from '../src/types/episode';
import { validateEpisodeTtsAudio } from './lib/blocks';
import {
  ROOT_DIR,
  detectSilences,
  extractSlugFromFolder,
  findLatinLetters,
  getLatestVersion,
  measureLoudnessLUFS,
  parseArgs,
  probeMedia,
  readJson,
  resolveEpisodeDir,
  writeJson,
} from './lib/utils';

interface CheckResult {
  name: string;
  passed: boolean;
  detail: string;
}

/**
 * Automated QA Tester gate (must PASS before Google Drive upload).
 * Also extracts spot-check frames into qa/frames_vN/ for visual review by `aatmbodh-qa`.
 */
function main() {
  const args = parseArgs();
  if (!args.episode || typeof args.episode !== 'string') {
    throw new Error('Usage: npm run qa:episode -- --episode <folder> [--version <N>]');
  }

  const episodeDir = resolveEpisodeDir(args.episode);
  const folderName = path.basename(episodeDir);
  const slug = extractSlugFromFolder(folderName);
  const version = args.version
    ? Number(args.version)
    : getLatestVersion(path.join(episodeDir, 'renders'), undefined, '.mp4');

  if (!version) {
    throw new Error(`No rendered _vN.mp4 found in ${path.join(episodeDir, 'renders')}`);
  }

  const checks: CheckResult[] = [];
  const script = EpisodeScriptSchema.parse(readJson(path.join(episodeDir, 'script.json')));
  const storyboard = EpisodeStoryboardSchema.parse(readJson(path.join(episodeDir, 'storyboard.json')));
  const isShort = storyboard.format === 'short';

  // 1. Devanagari-only check across script, thumbnail, and on-screen storyboard text
  const latinHits: string[] = [];
  for (const l of script.lines) latinHits.push(...findLatinLetters(l.text));
  latinHits.push(...findLatinLetters(script.thumbnailTitle));
  for (const sc of storyboard.scenes) {
    if (sc.ctaText) latinHits.push(...findLatinLetters(sc.ctaText));
    if (sc.explainer?.type === 'seesaw') {
      latinHits.push(...findLatinLetters(sc.explainer.leftLabel), ...findLatinLetters(sc.explainer.rightLabel));
    } else if (sc.explainer?.type === 'map') {
      latinHits.push(...findLatinLetters(sc.explainer.label));
      if (sc.explainer.sublabel) latinHits.push(...findLatinLetters(sc.explainer.sublabel));
    } else if (sc.explainer?.type === 'shloka') {
      latinHits.push(...findLatinLetters(sc.explainer.sanskrit), ...findLatinLetters(sc.explainer.meaningHindi));
    }
  }
  checks.push({
    name: 'devanagari_only_script',
    passed: latinHits.length === 0,
    detail: latinHits.length === 0 ? 'Zero Latin letters in script, thumbnail, or on-screen labels.' : `Found Latin tokens: ${latinHits.join(', ')}`,
  });

  // 1b. Fact-check & source proof check (must cite verified scripture/historical/folk source)
  const validSources = script.sources.filter(
    (s) =>
      s.text.trim().length > 0 &&
      s.ref.trim().length > 0 &&
      s.verifiedNote.trim().length > 0 &&
      !/TODO:/i.test(s.text) &&
      !/TODO:/i.test(s.ref) &&
      !/TODO:/i.test(s.verifiedNote),
  );
  const shlokaHasScripture =
    !script.shloka || validSources.some((s) => s.category === 'scripture');
  checks.push({
    name: 'sources_and_proof',
    passed: validSources.length >= 1 && shlokaHasScripture,
    detail:
      validSources.length >= 1 && shlokaHasScripture
        ? `${validSources.length} verified source(s): ${validSources.map((s) => `${s.text} (${s.ref}) [${s.category}]`).join('; ')}`
        : !shlokaHasScripture
          ? 'Episode includes a Sanskrit shloka but has no verified "scripture" source entry.'
          : 'Missing verified sources[] entries (or unfinished TODO placeholders).',
  });

  // 1c. Enforce ElevenLabs-only speed & shared SHA-256 TTS cache (no audio/fast/ or tampered blocks)
  const timestampsPath = path.join(episodeDir, 'audio', 'timestamps.json');
  try {
    if (!fs.existsSync(timestampsPath)) {
      throw new Error('Missing audio/timestamps.json. Run `npm run tts:blocks` first.');
    }
    const timestamps = EpisodeTimestampsSchema.parse(readJson(timestampsPath));
    validateEpisodeTtsAudio(episodeDir, timestamps);
    checks.push({
      name: 'elevenlabs_only_speed_and_sha_cache',
      passed: true,
      detail: `${timestamps.blocks.length} block(s) verified in shared .cache/tts/ with no manual speedup.`,
    });
  } catch (err) {
    checks.push({
      name: 'elevenlabs_only_speed_and_sha_cache',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  // 2. Render file & ffprobe checks
  const videoPath = path.join(episodeDir, 'renders', `${slug}_v${version}.mp4`);
  if (!fs.existsSync(videoPath)) {
    throw new Error(`Video not found: ${videoPath}`);
  }
  const probe = probeMedia(videoPath);
  const expW = isShort ? 1080 : 1920;
  const expH = isShort ? 1920 : 1080;

  checks.push({
    name: 'resolution_and_fps',
    passed: probe.width === expW && probe.height === expH && Math.round(probe.fps ?? 0) === 30,
    detail: `${probe.width}x${probe.height} @ ${probe.fps?.toFixed(2)} fps (expected ${expW}x${expH} @ 30 fps)`,
  });

  checks.push({
    name: 'codec_check',
    passed: probe.videoCodec === 'h264' && probe.pixFmt === 'yuv420p' && Boolean(probe.audioCodec),
    detail: `video=${probe.videoCodec}/${probe.pixFmt}, audio=${probe.audioCodec ?? 'NONE'}`,
  });

  const durationOk = isShort
    ? probe.durationSec > 0 && probe.durationSec < 90
    : probe.durationSec >= 180 && probe.durationSec <= 240;
  checks.push({
    name: 'duration_cap',
    passed: durationOk,
    detail: `${probe.durationSec.toFixed(2)}s (${isShort ? 'must be < 90s' : 'must be 180-240s'})`,
  });

  // 3. Loudness & silence check (if audio stream present)
  if (probe.audioCodec) {
    const lufs = measureLoudnessLUFS(videoPath);
    const lufsOk = !Number.isNaN(lufs.integratedLufs) && lufs.integratedLufs >= -16.5 && lufs.integratedLufs <= -11.5;
    checks.push({
      name: 'loudness_target',
      passed: lufsOk,
      detail: `${lufs.integratedLufs} LUFS (LRA ${lufs.lra} LU, target ~ -14 LUFS)`,
    });
    const silences = detectSilences(videoPath, 1.5);
    checks.push({
      name: 'no_long_dead_air',
      passed: silences.length === 0,
      detail: silences.length === 0 ? 'No silences > 1.5s.' : `Found ${silences.length} silence(s) > 1.5s: ${silences.join(', ')}s`,
    });
  }

  // 4. Thumbnail & IG 3:4 grid preview
  const thumbPath = path.join(episodeDir, 'thumbnails', `thumb_v${version}.png`);
  checks.push({
    name: 'thumbnail_exists',
    passed: fs.existsSync(thumbPath),
    detail: fs.existsSync(thumbPath) ? path.basename(thumbPath) : `Missing ${path.basename(thumbPath)}`,
  });
  if (isShort) {
    const gridPath = path.join(episodeDir, 'thumbnails', `grid_preview_v${version}.png`);
    checks.push({
      name: 'ig_grid_preview_exists',
      passed: fs.existsSync(gridPath),
      detail: fs.existsSync(gridPath) ? path.basename(gridPath) : `Missing ${path.basename(gridPath)}`,
    });
  }

  // 5. Strict metadata checks
  const ytMetaPath = path.join(episodeDir, 'metadata', `youtube_v${version}.txt`);
  const igMetaPath = path.join(episodeDir, 'metadata', `instagram_v${version}.txt`);
  if (fs.existsSync(ytMetaPath)) {
    const yt = fs.readFileSync(ytMetaPath, 'utf8');
    const headings = [...yt.matchAll(/^([A-Z_]+):$/gm)].map((m) => m[1]);
    const titleBody = yt.match(/^TITLE:\s*\n([\s\S]*?)\n\s*DESCRIPTION:/m)?.[1] ?? '';
    const descBody = yt.match(/^DESCRIPTION:\s*\n([\s\S]*?)\n\s*TAGS:/m)?.[1] ?? '';
    const tagsBody = yt.match(/^TAGS:\s*\n([\s\S]*)$/m)?.[1] ?? '';
    const strictOk =
      headings.length === 3 &&
      headings[0] === 'TITLE' &&
      headings[1] === 'DESCRIPTION' &&
      headings[2] === 'TAGS' &&
      titleBody.includes('#') &&
      descBody.includes('#') &&
      tagsBody.trim().length > 0;
    checks.push({
      name: 'youtube_metadata_strict',
      passed: strictOk,
      detail: strictOk ? 'TITLE (with #) + DESCRIPTION (with #) + TAGS only.' : `Must have exact TITLE (with #), DESCRIPTION (with #), TAGS sections; got [${headings.join(', ')}]`,
    });
  } else {
    checks.push({
      name: 'youtube_metadata_strict',
      passed: false,
      detail: `Missing metadata/youtube_v${version}.txt`,
    });
  }

  if (isShort) {
    if (fs.existsSync(igMetaPath)) {
      const ig = fs.readFileSync(igMetaPath, 'utf8').trim();
      const igOk = ig.length > 0 && ig.includes('#') && !/^TITLE:|^TAGS:/m.test(ig);
      checks.push({
        name: 'instagram_metadata_strict',
        passed: igOk,
        detail: igOk ? 'Caption with hashtags only.' : 'Instagram metadata must be caption + hashtags only.',
      });
    } else {
      checks.push({
        name: 'instagram_metadata_strict',
        passed: false,
        detail: `Missing metadata/instagram_v${version}.txt`,
      });
    }
  }

  // 6. Extract spot-check keyframes for visual QA
  const framesDir = path.join(episodeDir, 'qa', `frames_v${version}`);
  fs.mkdirSync(framesDir, { recursive: true });
  const sampleTimes = [0.5, probe.durationSec * 0.25, probe.durationSec * 0.5, probe.durationSec * 0.78, Math.max(0.5, probe.durationSec - 1.2)];
  for (let i = 0; i < sampleTimes.length; i++) {
    const t = Math.min(Math.max(0.1, sampleTimes[i]), Math.max(0.2, probe.durationSec - 0.1));
    execFileSync(
      'ffmpeg',
      ['-y', '-ss', t.toFixed(2), '-i', videoPath, '-frames:v', '1', path.join(framesDir, `frame_${i + 1}_${Math.round(t)}s.png`)],
      { stdio: 'ignore' },
    );
  }

  const allPassed = checks.every((c) => c.passed);
  const report = {
    episode: folderName,
    version: `v${version}`,
    verdict: allPassed ? 'PASS' : 'FAIL',
    checkedAt: new Date().toISOString(),
    checks,
    framesDir: path.relative(ROOT_DIR, framesDir),
  };
  writeJson(path.join(episodeDir, 'qa', `report_v${version}.json`), report);

  console.log(`\nQA Verdict for ${folderName} (v${version}): ${report.verdict}`);
  for (const c of checks) {
    console.log(`  ${c.passed ? '[PASS]' : '[FAIL]'} ${c.name}: ${c.detail}`);
  }
  console.log(`Spot-check frames saved to: ${report.framesDir}`);

  if (!allPassed) process.exit(1);
}

main();
