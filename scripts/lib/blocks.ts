import fs from 'node:fs';
import path from 'node:path';
import type { BlockAudioMeta, EpisodeTimestamps, ScriptLine, TimedWord, VideoFormat } from '../../src/types/episode';
import { ROOT_DIR, TTS_CACHE_DIR, canonicalJson, probeMedia, sha256, sha256File } from './utils';
import type { VoicesConfig } from './voices';
import { resolveSpeakerVoice } from './voices';

export interface SpeakerBlock {
  blockIndex: number;
  speaker: string;
  voiceId: string;
  outputFormat: string;
  text: string;
  lineIds: string[];
  highlightWords: Set<string>;
  pauseAfterMs: number;
  settings: Record<string, unknown>;
  cacheKey: string;
}

const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

/**
 * Groups consecutive script lines sharing the same speaker/voiceId into contiguous TTS blocks.
 * - Pure-narrator short -> 1 single block (best flow & cadence).
 * - Multi-character -> splits only when speaker changes.
 * - Long-form -> caps block length (~1,000 chars) at line boundaries so revisions don't re-bill the entire video.
 */
export function buildSpeakerBlocks(
  lines: ScriptLine[],
  voices: VoicesConfig,
  modelId: string,
  format: VideoFormat,
): SpeakerBlock[] {
  const maxBlockChars = format === 'long' ? 1050 : 2500;
  const rawGroups: Array<{
    speaker: string;
    voiceId: string;
    settings: Record<string, unknown>;
    lines: ScriptLine[];
    charCount: number;
  }> = [];

  for (const line of lines) {
    const voice = resolveSpeakerVoice(voices, line.speaker);
    const settings = (voice.settings ?? {
      stability: 0.45,
      similarity_boost: 0.78,
      style: 0.35,
      use_speaker_boost: true,
      speed: 1.06,
    }) as Record<string, unknown>;
    const last = rawGroups[rawGroups.length - 1];
    const shouldMerge =
      last &&
      last.voiceId === voice.voiceId &&
      last.speaker === line.speaker &&
      last.charCount + 1 + line.text.length <= maxBlockChars;

    if (shouldMerge) {
      last.lines.push(line);
      last.charCount += 1 + line.text.length;
    } else {
      rawGroups.push({
        speaker: line.speaker,
        voiceId: voice.voiceId,
        settings,
        lines: [line],
        charCount: line.text.length,
      });
    }
  }

  return rawGroups.map((g, idx) => {
    const text = g.lines
      .map((l) => l.text.trim().replace(/\s+/g, ' '))
      .join(' ');
    const highlightWords = new Set<string>();
    for (const l of g.lines) {
      for (const hw of l.highlightWords ?? []) highlightWords.add(hw.trim());
    }
    const lastLine = g.lines[g.lines.length - 1];
    // Canonical full SHA-256 of the exact ElevenLabs request (including `speed` from studio/voices.json).
    const cacheKey = sha256(
      canonicalJson({
        modelId,
        voiceId: g.voiceId,
        outputFormat: voices.outputFormat,
        settings: g.settings,
        text,
      }),
    );

    return {
      blockIndex: idx,
      speaker: g.speaker,
      voiceId: g.voiceId,
      outputFormat: voices.outputFormat,
      text,
      lineIds: g.lines.map((l) => l.id),
      highlightWords,
      pauseAfterMs: idx === rawGroups.length - 1 ? 0 : (lastLine.pauseAfterMs ?? 160),
      settings: g.settings,
      cacheKey,
    };
  });
}

export function getTtsCacheAudioRelativePath(cacheKey: string): string {
  return path.posix.join('.cache', 'tts', `${cacheKey}.mp3`);
}

export function resolveAndVerifyTtsBlockAudio(
  episodeDir: string,
  blk: BlockAudioMeta,
  options: { checkDuration?: boolean; cacheDir?: string } = {},
): string {
  const fastDir = path.join(episodeDir, 'audio', 'fast');
  if (fs.existsSync(fastDir)) {
    throw new Error(
      `Manual speedup folder "${path.relative(ROOT_DIR, fastDir)}" is not allowed. Control speed only via studio/voices.json (ElevenLabs) and re-run \`npm run tts:blocks\`.`,
    );
  }
  if (!SHA256_HEX_RE.test(blk.cacheKey)) {
    throw new Error(
      `Block ${blk.blockIndex} has invalid cacheKey "${blk.cacheKey}" (expected full 64-char SHA-256). Re-run \`npm run tts:blocks\`.`,
    );
  }

  const normalizedAudioFile = blk.audioFile.replace(/\\/g, '/');
  const expectedRel = getTtsCacheAudioRelativePath(blk.cacheKey);
  if (normalizedAudioFile !== expectedRel) {
    throw new Error(
      `Block ${blk.blockIndex} points to "${blk.audioFile}", expected shared SHA cache "${expectedRel}". Manual speedup/re-encoded audio is not allowed — adjust speed in studio/voices.json and re-run \`npm run tts:blocks\`.`,
    );
  }

  const cacheDir = options.cacheDir ?? TTS_CACHE_DIR;
  const absPath = path.join(cacheDir, `${blk.cacheKey}.mp3`);
  if (!fs.existsSync(absPath)) {
    throw new Error(
      `Cached TTS audio missing for block ${blk.blockIndex}: ${absPath}. Re-run \`npm run tts:blocks\`.`,
    );
  }

  if (blk.audioSha256) {
    const actualSha = sha256File(absPath);
    if (actualSha !== blk.audioSha256) {
      throw new Error(
        `Audio SHA mismatch for block ${blk.blockIndex} (${blk.cacheKey}): expected ${blk.audioSha256.slice(0, 12)}, got ${actualSha.slice(0, 12)}. Do not modify cached TTS files.`,
      );
    }
  }

  if (options.checkDuration !== false) {
    const actualDurationSec = probeMedia(absPath).durationSec;
    if (Math.abs(actualDurationSec - blk.durationSec) > 0.05) {
      throw new Error(
        `Duration mismatch for block ${blk.blockIndex}: timestamps say ${blk.durationSec.toFixed(3)}s, actual file is ${actualDurationSec.toFixed(3)}s. Do not speed up audio manually; change speed in studio/voices.json and re-run \`npm run tts:blocks\`.`,
      );
    }
  }

  return absPath;
}

export function validateEpisodeTtsAudio(
  episodeDir: string,
  timestamps: EpisodeTimestamps,
  options: { checkDuration?: boolean; cacheDir?: string } = {},
): string[] {
  const fastDir = path.join(episodeDir, 'audio', 'fast');
  if (fs.existsSync(fastDir)) {
    throw new Error(
      `Manual speedup folder "${path.relative(ROOT_DIR, fastDir)}" is not allowed. Control speed only via studio/voices.json (ElevenLabs) and re-run \`npm run tts:blocks\`.`,
    );
  }
  return timestamps.blocks.map((blk) =>
    resolveAndVerifyTtsBlockAudio(episodeDir, blk, options),
  );
}

export interface ElevenLabsAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

/**
 * Converts ElevenLabs character-level alignment into word-level timestamps offset by block start time.
 * Automatically strips inline `[audio tags]` (including multi-word tags like `[hushed tone]`)
 * so director cues never appear in on-screen Devanagari captions.
 */
export function alignmentToWords(
  alignment: ElevenLabsAlignment,
  speaker: string,
  offsetSec: number,
  highlightWords: Set<string>,
): TimedWord[] {
  const words: TimedWord[] = [];
  let buf = '';
  let start = 0;
  let end = 0;
  let bracketDepth = 0;

  const flush = () => {
    const clean = buf.trim();
    if (!clean) return;
    const stripped = clean.replace(/[।,?!…—•"']/g, '');
    words.push({
      word: clean,
      startSec: Number((offsetSec + start).toFixed(3)),
      endSec: Number((offsetSec + end).toFixed(3)),
      speaker,
      highlight: highlightWords.has(clean) || highlightWords.has(stripped),
    });
    buf = '';
  };

  for (let i = 0; i < alignment.characters.length; i++) {
    const ch = alignment.characters[i];
    const cs = alignment.character_start_times_seconds[i] ?? end;
    const ce = alignment.character_end_times_seconds[i] ?? cs;

    if (ch === '[') {
      flush();
      bracketDepth++;
      continue;
    }
    if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      continue;
    }
    if (bracketDepth > 0) {
      continue;
    }

    if (/\s/.test(ch)) {
      flush();
    } else {
      if (buf.length === 0) start = cs;
      buf += ch;
      end = ce;
    }
  }
  flush();
  return words;
}
