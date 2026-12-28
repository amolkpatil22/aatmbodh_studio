import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { EpisodeScriptSchema, type BlockAudioMeta, type EpisodeTimestamps, type TimedWord } from '../src/types/episode';
import { alignmentToWords, buildSpeakerBlocks, type ElevenLabsAlignment } from './lib/blocks';
import {
  assertDevanagariOnly,
  parseArgs,
  probeMedia,
  readJson,
  resolveEpisodeDir,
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
  const cacheDir = path.join(episodeDir, 'audio', 'cache');
  fs.mkdirSync(cacheDir, { recursive: true });

  let cursorSec = 0;
  const blockMetas: BlockAudioMeta[] = [];
  const allWords: TimedWord[] = [];

  for (const block of blocks) {
    const audioPath = path.join(cacheDir, `block_${block.cacheKey}.mp3`);
    const metaPath = path.join(cacheDir, `block_${block.cacheKey}.json`);

    let alignment: ElevenLabsAlignment | undefined;

    if (fs.existsSync(audioPath) && fs.existsSync(metaPath)) {
      console.log(`  [CACHE HIT] Block ${block.blockIndex} (${block.speaker}, ${block.text.length} chars)`);
      const cached = readJson<{ alignment?: ElevenLabsAlignment }>(metaPath);
      alignment = cached.alignment;
    } else {
      if (!apiKey) {
        throw new Error(
          `ELEVENLABS_API_KEY is missing in .env (needed to generate uncached block ${block.blockIndex}: ${block.speaker}).`,
        );
      }
      console.log(`  [TTS CALL]  Block ${block.blockIndex} (${block.speaker}, ${block.text.length} chars)...`);
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(block.voiceId)}/with-timestamps?output_format=${encodeURIComponent(voices.outputFormat)}`;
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
      fs.writeFileSync(audioPath, Buffer.from(payload.audio_base64, 'base64'));
      alignment = payload.alignment ?? payload.normalized_alignment;
      writeJson(metaPath, {
        cacheKey: block.cacheKey,
        modelId,
        voiceId: block.voiceId,
        speaker: block.speaker,
        text: block.text,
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
      text: block.text,
      lineIds: block.lineIds,
      cacheKey: block.cacheKey,
      audioFile: path.relative(episodeDir, audioPath),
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
