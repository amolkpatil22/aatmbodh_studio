import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { EpisodeScriptSchema, type BlockAudioMeta, type EpisodeTimestamps, type TimedWord } from '../src/types/episode';
import {
  alignmentToWords,
  buildSpeakerBlocks,
  getTtsCacheAudioRelativePath,
  type ElevenLabsAlignment,
} from './lib/blocks';
import {
  TTS_CACHE_DIR,
  assertDevanagariOnly,
  parseArgs,
  probeMedia,
  readJson,
  resolveEpisodeDir,
  sha256,
  sha256File,
  writeJson,
} from './lib/utils';
import { getEffectiveModelId, loadVoicesConfig } from './lib/voices';

interface ElevenLabsWithTimestampsResponse {
  audio_base64: string;
  alignment?: ElevenLabsAlignment;
  normalized_alignment?: ElevenLabsAlignment;
}

async function main() {
  const args = parseArgs();
  if (!args.episode || typeof args.episode !== 'string') {
    throw new Error('Usage: npm run tts:blocks -- --episode <folder>');
  }

  const episodeDir = resolveEpisodeDir(args.episode);
  const script = EpisodeScriptSchema.parse(readJson(path.join(episodeDir, 'script.json')));

  // Strict pre-TTS checks: Devanagari-only + script duration estimate rule
  for (const line of script.lines) {
    assertDevanagariOnly(line.text, `script line ${line.id}`);
  }
  assertDevanagariOnly(script.thumbnailTitle, 'thumbnailTitle');

  if (script.format === 'short' && script.estimatedDurationSec > 75) {
    throw new Error(
      `Short-form script estimatedDurationSec (${script.estimatedDurationSec}s) exceeds max 75s (1:15) rule! Trim script before calling ElevenLabs.`,
    );
  }

  const voices = loadVoicesConfig();
  const modelId = getEffectiveModelId(voices);
  const blocks = buildSpeakerBlocks(script.lines, voices, modelId, script.format);

  console.log(
    `Prepared ${blocks.length} contiguous speaker block(s) from ${script.lines.length} script line(s) using model "${modelId}".`,
  );

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  // Shared content-addressed TTS cache: same request SHA-256 always returns the same file across episodes
  // and even after test episode folders are deleted. No per-episode MP3 duplicates are created.
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });

  let cursorSec = 0;
  const blockMetas: BlockAudioMeta[] = [];
  const allWords: TimedWord[] = [];

  for (const block of blocks) {
    const audioPath = path.join(TTS_CACHE_DIR, `${block.cacheKey}.mp3`);
    const metaPath = path.join(TTS_CACHE_DIR, `${block.cacheKey}.json`);
    const shortSha = block.cacheKey.slice(0, 12);

    let alignment: ElevenLabsAlignment | undefined;
    let audioSha256: string;

    if (fs.existsSync(audioPath) && fs.existsSync(metaPath)) {
      const cached = readJson<{ alignment?: ElevenLabsAlignment; audioSha256?: string }>(metaPath);
      audioSha256 = sha256File(audioPath);
      if (cached.audioSha256 && cached.audioSha256 !== audioSha256) {
        throw new Error(
          `Cached TTS integrity check failed for block ${block.blockIndex} (sha256=${shortSha}): file bytes changed on disk.`,
        );
      }
      console.log(
        `  [CACHE HIT] Block ${block.blockIndex} (${block.speaker}, sha256=${shortSha}) -> reusing existing audio`,
      );
      alignment = cached.alignment;
    } else {
      if (!apiKey) {
        throw new Error(
          `ELEVENLABS_API_KEY is missing in .env (needed to generate uncached block ${block.blockIndex}: ${block.speaker}, sha256=${shortSha}).`,
        );
      }
      console.log(
        `  [TTS CALL]  Block ${block.blockIndex} (${block.speaker}, ${block.text.length} chars, speed=${String(block.settings.speed ?? 'default')}, sha256=${shortSha})...`,
      );
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(block.voiceId)}/with-timestamps?output_format=${encodeURIComponent(block.outputFormat)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: block.text,
          model_id: modelId,
          voice_settings: block.settings,
        }),
      });
      if (!res.ok) {
        throw new Error(
          `ElevenLabs TTS failed for block ${block.blockIndex} (${res.status}): ${await res.text()}`,
        );
      }
      const payload = (await res.json()) as ElevenLabsWithTimestampsResponse;
      const audioBytes = Buffer.from(payload.audio_base64, 'base64');
      audioSha256 = sha256(audioBytes);
      fs.writeFileSync(audioPath, audioBytes);
      alignment = payload.alignment ?? payload.normalized_alignment;
      writeJson(metaPath, {
        cacheKey: block.cacheKey,
        audioSha256,
        modelId,
        voiceId: block.voiceId,
        outputFormat: block.outputFormat,
        settings: block.settings,
        speaker: block.speaker,
        text: block.text,
        createdAt: new Date().toISOString(),
        alignment,
      });
    }

    const durationSec = probeMedia(audioPath).durationSec;
    if (alignment) {
      allWords.push(
        ...alignmentToWords(alignment, block.speaker, cursorSec, block.highlightWords),
      );
    }

    blockMetas.push({
      blockIndex: block.blockIndex,
      speaker: block.speaker,
      voiceId: block.voiceId,
      modelId,
      outputFormat: block.outputFormat,
      settings: block.settings,
      text: block.text,
      lineIds: block.lineIds,
      cacheKey: block.cacheKey,
      audioSha256,
      audioFile: getTtsCacheAudioRelativePath(block.cacheKey),
      startSec: Number(cursorSec.toFixed(3)),
      durationSec: Number(durationSec.toFixed(3)),
      pauseAfterMs: block.pauseAfterMs,
    });

    cursorSec += durationSec + block.pauseAfterMs / 1000;
  }

  const timestamps: EpisodeTimestamps = {
    totalDurationSec: Number(cursorSec.toFixed(3)),
    blocks: blockMetas,
    words: allWords,
  };
  writeJson(path.join(episodeDir, 'audio', 'timestamps.json'), timestamps);

  console.log(`\nReal generated audio duration: ${timestamps.totalDurationSec.toFixed(2)}s`);

  if (script.format === 'short') {
    if (timestamps.totalDurationSec >= 90) {
      console.error(
        `FAIL: Short-form audio (${timestamps.totalDurationSec.toFixed(2)}s) reached/exceeded hard 90s (1:30) limit! TRIM THE SCRIPT and re-run tts:blocks (unchanged blocks remain cached).`,
      );
      process.exit(1);
    }
    if (timestamps.totalDurationSec > 75) {
      console.warn(
        `WARN: Short-form audio (${timestamps.totalDurationSec.toFixed(2)}s) exceeded the 75s script buffer, but is still under the 90s hard limit.`,
      );
    }
  } else {
    if (timestamps.totalDurationSec < 180 || timestamps.totalDurationSec > 240) {
      console.warn(
        `WARN: Long-form audio (${timestamps.totalDurationSec.toFixed(2)}s) is outside the 180-240s (3-4 min) target window.`,
      );
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
