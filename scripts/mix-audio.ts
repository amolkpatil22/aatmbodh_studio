import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  EpisodeStoryboardSchema,
  EpisodeTimestampsSchema,
} from '../src/types/episode';
import { validateEpisodeTtsAudio } from './lib/blocks';
import {
  ROOT_DIR,
  getNextVersion,
  parseArgs,
  readJson,
  resolveEpisodeDir,
  writeJson,
} from './lib/utils';

/**
 * Stitches contiguous ElevenLabs blocks, layers subtle ducked BGM + SFX cues,
 * and masters stereo 44.1kHz WAV normalized to -14 LUFS via FFmpeg.
 */
function main() {
  const args = parseArgs();
  if (!args.episode || typeof args.episode !== 'string') {
    throw new Error('Usage: npm run audio:mix -- --episode <folder> [--version <N>]');
  }

  const episodeDir = resolveEpisodeDir(args.episode);
  const storyboard = EpisodeStoryboardSchema.parse(readJson(path.join(episodeDir, 'storyboard.json')));
  const timestamps = EpisodeTimestampsSchema.parse(
    readJson(path.join(episodeDir, 'audio', 'timestamps.json')),
  );
  const version = args.version ? Number(args.version) : getNextVersion(episodeDir);
  // Always follow real generated TTS duration (never pad blindly to placeholder storyboard duration)
  const tailPadSec = storyboard.format === 'short'
    ? Math.min(0.4, Math.max(0, 89.6 - timestamps.totalDurationSec))
    : 0.5;
  const totalDur = Number((timestamps.totalDurationSec + tailPadSec).toFixed(3));

  if (storyboard.format === 'short' && totalDur >= 90) {
    throw new Error(
      `Blocked audio mix: total duration (${totalDur.toFixed(2)}s) >= 90s hard cap. Trim script first.`,
    );
  }

  const inputs: string[] = [];
  const filterParts: string[] = [];
  let inputIdx = 0;

  // Enforce ElevenLabs-only speed & SHA-cached TTS source (never allow manual speedup folders/files)
  const blockAudioPaths = validateEpisodeTtsAudio(episodeDir, timestamps);

  // Dialogue blocks delayed to exact startSec (no atempo/asetrate/rubberband speed manipulation)
  const voiceLabels: string[] = [];
  for (let i = 0; i < timestamps.blocks.length; i++) {
    const blk = timestamps.blocks[i];
    const absPath = blockAudioPaths[i];
    inputs.push('-i', absPath);
    const delayMs = Math.max(0, Math.round(blk.startSec * 1000));
    const label = `v${inputIdx}`;
    filterParts.push(
      `[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[${label}]`,
    );
    voiceLabels.push(`[${label}]`);
    inputIdx++;
  }

  const dialogueOut = 'dialogue';
  if (voiceLabels.length === 0) {
    throw new Error('No TTS blocks found in audio/timestamps.json');
  } else if (voiceLabels.length === 1) {
    filterParts.push(`${voiceLabels[0]}apad=whole_dur=${totalDur}[${dialogueOut}]`);
  } else {
    filterParts.push(
      `${voiceLabels.join('')}amix=inputs=${voiceLabels.length}:duration=longest:normalize=0,apad=whole_dur=${totalDur}[${dialogueOut}]`,
    );
  }

  const mixInputs: string[] = [`[${dialogueOut}]`];

  // Background music (from shared assets/music/ — ElevenLabs commercial license!)
  const musicPath = path.join(ROOT_DIR, 'assets', 'music', storyboard.musicTrack);
  if (fs.existsSync(musicPath)) {
    inputs.push('-stream_loop', '-1', '-i', musicPath);
    const mIdx = inputIdx++;
    const vol = storyboard.musicVolume ?? 0.16;
    const fadeOutStart = Math.max(0, totalDur - 1.2);
    filterParts.push(
      `[${mIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:${totalDur},volume=${vol},afade=t=out:st=${fadeOutStart}:d=1.2[bgm_raw]`,
    );
    // Gentle sidechain ducking under narration
    filterParts.push(
      `[${dialogueOut}]asplit=2[dlg_main][dlg_sc]`,
    );
    filterParts.push(
      `[bgm_raw][dlg_sc]sidechaincompress=threshold=0.04:ratio=5:attack=25:release=260[bgm_duck]`,
    );
    mixInputs[0] = '[dlg_main]';
    mixInputs.push('[bgm_duck]');
  } else {
    console.warn(`WARN: Music track not found (${musicPath}); mixing dialogue + available SFX only.`);
  }

  // SFX cues
  for (const scene of storyboard.scenes) {
    for (const cue of scene.sfxCues ?? []) {
      const sfxPath = path.join(ROOT_DIR, 'assets', 'sfx', cue.name);
      if (!fs.existsSync(sfxPath)) {
        console.warn(`WARN: SFX cue missing (${cue.name}) — skipping.`);
        continue;
      }
      inputs.push('-i', sfxPath);
      const sIdx = inputIdx++;
      const delayMs = Math.max(0, Math.round((scene.startSec + cue.offsetSec) * 1000));
      const label = `sfx${sIdx}`;
      filterParts.push(
        `[${sIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${cue.volume},adelay=${delayMs}|${delayMs}[${label}]`,
      );
      mixInputs.push(`[${label}]`);
    }
  }

  const finalMix = `[${mixInputs.map((s) => s.slice(1, -1)).join('][')}]amix=inputs=${mixInputs.length}:duration=first:normalize=0,loudnorm=I=-14:LRA=7:TP=-1.0[out]`;
  filterParts.push(finalMix);

  const outWav = path.join(episodeDir, 'audio', `master_v${version}.wav`);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      ...inputs,
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[out]',
      '-t',
      String(totalDur),
      '-ar',
      '44100',
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      outWav,
    ],
    { stdio: 'inherit' },
  );

  // Also sync exact real duration back into storyboard.json
  storyboard.durationSec = Number(totalDur.toFixed(3));
  writeJson(path.join(episodeDir, 'storyboard.json'), storyboard);

  console.log(`\nMastered audio (-14 LUFS): ${path.relative(ROOT_DIR, outWav)} (${totalDur.toFixed(2)}s)`);
}

main();
