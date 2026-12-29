import fs from 'node:fs';
import path from 'node:path';
import type {
  EpisodeScript,
  EpisodeStoryboard,
  PillarId,
  ScriptFormat,
  VideoFormat,
  VisualMood,
} from '../src/types/episode';
import {
  ROOT_DIR,
  formatTimestampFolder,
  parseArgs,
  readJson,
  slugify,
  writeJson,
} from './lib/utils';

interface StudioState {
  nextEpisodeNumber: number;
  activeSeries: { id: string; label: string; nextPart: number; totalParts: number } | null;
}

function main() {
  const args = parseArgs();
  const slug = slugify(String(args.slug ?? 'untitled-story'));
  const format = (args.format === 'long' ? 'long' : 'short') as VideoFormat;
  const pillar = (['story_purana', 'philosophy_gita', 'veda_shloka'].includes(String(args.pillar))
    ? String(args.pillar)
    : 'story_purana') as PillarId;
  const scriptFormat = (['single_short', 'loop_script', 'dialogue_drama', 'shloka_explainer', 'mini_series'].includes(
    String(args.scriptFormat),
  )
    ? String(args.scriptFormat)
    : 'single_short') as ScriptFormat;
  const mood = (args.mood ? String(args.mood) : 'aatmbodh_teal_gold') as VisualMood;

  const statePath = path.join(ROOT_DIR, 'studio', 'state.json');
  const state = readJson<StudioState>(statePath);
  const epId = `EP${String(state.nextEpisodeNumber).padStart(3, '0')}`;
  const folderName = `${formatTimestampFolder()}_${slug}`;
  const episodeDir = path.join(ROOT_DIR, 'episodes', folderName);

  for (const sub of ['custom', 'audio/cache', 'renders', 'thumbnails', 'metadata', 'qa']) {
    fs.mkdirSync(path.join(episodeDir, sub), { recursive: true });
  }

  const seriesLabel = state.activeSeries
    ? `#${String(state.activeSeries.nextPart).padStart(2, '0')}/${state.activeSeries.totalParts}`
    : null;

  const scriptTemplate: EpisodeScript = {
    episodeId: epId,
    folderName,
    slug,
    title: 'यहाँ हिंदी शीर्षक लिखें',
    format,
    pillar,
    scriptFormat,
    hookStyle: 'paradox_question',
    isLoop: scriptFormat === 'loop_script',
    visualMood: mood,
    seriesId: state.activeSeries?.id ?? null,
    seriesLabel,
    estimatedDurationSec: format === 'short' ? 60 : 195,
    sources: [
      {
        text: 'TODO: exact scripture / historical work',
        ref: 'TODO: parva/adhyaya/shloka or लोक परंपरा',
        category: 'scripture',
        verifiedNote: 'TODO: verify claim via web search before running TTS.',
      },
    ],
    thumbnailTitle: 'यहाँ छोटा हुक शीर्षक',
    lines: [
      {
        id: 'l1',
        speaker: 'narrator',
        text: 'क्या आप जानते हैं इसके पीछे का असली सच?',
        pauseAfterMs: 140,
        highlightWords: ['असली', 'सच'],
      },
    ],
  };

  const storyboardTemplate: EpisodeStoryboard = {
    episodeId: epId,
    format,
    pillar,
    fps: 30,
    durationSec: format === 'short' ? 60 : 195,
    musicTrack: 'devotional_calm.mp3',
    musicVolume: 0.16,
    showSeriesBadge: seriesLabel,
    thumbnailMood: mood,
    thumbnailCharacter: 'krishna',
    scenes: [
      {
        id: 's1',
        startSec: 0,
        endSec: 6,
        mood,
        landscape: 'desert',
        camera: 'pushIn',
        cameraTargetX: 0.5,
        cameraTargetY: 0.52,
        transition: 'crossfade',
        transitionDurSec: 0.45,
        particles: 'golden_sparks',
        sunbeams: true,
        characters: [
          {
            id: 'c1',
            preset: 'krishna',
            speaker: 'krishna',
            x: 0.5,
            scale: 1,
            facing: 'right',
            expression: 'calm',
            pose: 'idle',
            showHalo: true,
          },
        ],
        sfxCues: [{ name: 'bansuri_cue.mp3', offsetSec: 0, volume: 0.35 }],
      },
    ],
  };

  writeJson(path.join(episodeDir, 'script.json'), scriptTemplate);
  writeJson(path.join(episodeDir, 'storyboard.json'), storyboardTemplate);

  console.log(`Created episode workspace: episodes/${folderName} (${epId}, ${format}, ${pillar})`);
}

main();
