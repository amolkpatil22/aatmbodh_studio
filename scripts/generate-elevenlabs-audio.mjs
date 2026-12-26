import { createHash } from 'node:crypto';
import { on } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Generate narration from a JSON array of { block, voiceId, text } entries. */
export async function generateElevenLabsAudio(scriptPath) {
  if (!scriptPath) throw new Error('Pass the path to script.json.');
  const scriptFile = resolve(scriptPath);
  const configFile = new URL('../config/elevenlabs.json', import.meta.url);
  const script = JSON.parse(await readFile(scriptFile, 'utf8'));
  const config = JSON.parse(await readFile(configFile, 'utf8'));
  const modelId = config?.modelId;
  const input = Array.isArray(script) ? script : script?.blocks;
  if (!Array.isArray(input)) throw new Error('script.json must contain an array of blocks.');
  if (!/^eleven_v[34](?:_\w+)?$/.test(modelId)) {
    throw new Error('Set a Text to Dialogue modelId in config/elevenlabs.json.');
  }

  const seen = new Set();
  for (const entry of input) {
    const { block, voiceId, text } = entry ?? {};
    if (!Number.isSafeInteger(block) || block < 1 || seen.has(block)) {
      throw new Error('Every block needs a unique positive integer.');
    }
    if (typeof voiceId !== 'string' || !voiceId.trim() || typeof text !== 'string' || !text.trim()) {
      throw new Error(`Block ${block} needs a voiceId and text.`);
    }
    seen.add(block);
  }
  if (input.length && !seen.has(1)) throw new Error('The script must start with block 1.');
  const blocks = [...input].sort((a, b) => a.block - b.block);

  const root = dirname(scriptFile);
  const audioDir = join(root, 'audio');
  const blockDir = join(audioDir, 'blocks');
  await mkdir(blockDir, { recursive: true });
  const cachedFiles = await readdir(blockDir);
  const staging = await mkdtemp(join(audioDir, '.narration-'));

  const sampleRate = 24_000;
  const bytesPerSecond = sampleRate * 2; // Mono 16-bit PCM.
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(bytesPerSecond, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);

  const clips = [];
  const chunks = [];
  let totalBytes = 0;

  try {
    for (const { block, voiceId, text } of blocks) {
      const voice = voiceId.trim();
      const inputSha = createHash('sha256')
        .update(JSON.stringify({ block, voiceId: voice, text, modelId, sampleRate }))
        .digest('hex');
      const prefix = `block-${block}-${inputSha}-`;
      let pcm;
      let file;
      for (const name of cachedFiles) {
        if (!name.startsWith(prefix) || !name.endsWith('.wav')) continue;
        const wav = await readFile(join(blockDir, name)).catch((error) => {
          if (error.code !== 'ENOENT') throw error;
        });
        if (!wav || wav.length <= header.length || wav.length % 2) continue;
        const audioSha = createHash('sha256').update(wav).digest('hex');
        if (name !== `${prefix}${audioSha}.wav`) continue;
        pcm = wav.subarray(header.length);
        file = name;
        break;
      }

      if (!pcm) {
        if (!process.env.ELEVENLABS_API_KEY) {
          try {
            process.loadEnvFile(new URL('../.env', import.meta.url));
          } catch (error) {
            if (error.code !== 'ENOENT') throw error;
          }
        }
        const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
        if (!apiKey) throw new Error('Set ELEVENLABS_API_KEY in the environment or project .env.');

        const url = new URL('wss://api.elevenlabs.io/v1/text-to-dialogue/stream-input');
        url.search = new URLSearchParams({ model_id: modelId, output_format: `pcm_${sampleRate}` });
        const socket = new WebSocket(url);
        const abort = new AbortController();
        const messages = on(socket, 'message', { signal: abort.signal, close: ['close', 'error'] });
        const timer = setTimeout(() => abort.abort(new Error('ElevenLabs timed out.')), 120_000);
        const received = [];

        socket.addEventListener('open', () => {
          if (abort.signal.aborted) return;
          try {
            socket.send(JSON.stringify({ xi_api_key: apiKey, voices: [voice] }));
            socket.send(JSON.stringify({ inputs: [{ text, voice_id: voice }] }));
            socket.send(JSON.stringify({ close_socket: true }));
          } catch (error) {
            abort.abort(error);
          }
        }, { once: true });

        try {
          for await (const [{ data }] of messages) {
            timer.refresh();
            const frame = JSON.parse(data);
            if (frame.error || frame.error_type) {
              const detail = frame.message ?? frame.error?.message ?? frame.error_type ?? frame.error;
              throw new Error(typeof detail === 'string' ? detail.replaceAll(apiKey, '[redacted]') : 'ElevenLabs rejected the request.');
            }
            if (frame.audio) received.push(Buffer.from(frame.audio, 'base64'));
            if (frame.is_final === true) {
              pcm = Buffer.concat(received);
              break;
            }
          }
          if (!pcm) throw new Error('ElevenLabs closed before the final audio frame.');
          if (!pcm.length || pcm.length % 2) throw new Error('ElevenLabs returned invalid PCM audio.');
        } catch (error) {
          throw new Error(`Block ${block}: ${(abort.signal.reason ?? error).message}`);
        } finally {
          clearTimeout(timer);
          socket.close();
        }

        header.writeUInt32LE(36 + pcm.length, 4);
        header.writeUInt32LE(pcm.length, 40);
        const wav = Buffer.concat([header, pcm]);
        const audioSha = createHash('sha256').update(wav).digest('hex');
        file = `${prefix}${audioSha}.wav`;
        await writeFile(join(staging, file), wav);
        await rename(join(staging, file), join(blockDir, file));
      }

      const startMs = Math.ceil(totalBytes * 1_000 / bytesPerSecond);
      totalBytes += pcm.length;
      clips.push({
        block,
        voiceId: voice,
        file: `audio/blocks/${file}`,
        startMs,
        endMs: Math.ceil(totalBytes * 1_000 / bytesPerSecond),
      });
      chunks.push(pcm);
    }

    let file = null;
    if (chunks.length) {
      header.writeUInt32LE(36 + totalBytes, 4);
      header.writeUInt32LE(totalBytes, 40);
      const wav = Buffer.concat([header, ...chunks], header.length + totalBytes);
      const name = `narration-${createHash('sha256').update(wav).digest('hex').slice(0, 16)}.wav`;
      await writeFile(join(staging, name), wav);
      await rename(join(staging, name), join(audioDir, name));
      file = `audio/${name}`;
    }
    const timeline = { modelId, file, durationMs: Math.ceil(totalBytes * 1_000 / bytesPerSecond), blocks: clips };
    const timelinePath = join(audioDir, 'timeline.json');
    await writeFile(join(staging, 'timeline.json'), JSON.stringify(timeline, null, 2) + '\n');
    await rename(join(staging, 'timeline.json'), timelinePath);
    return { timelinePath, ...timeline };
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node scripts/generate-elevenlabs-audio.mjs <script.json>');
    console.log((await generateElevenLabsAudio(process.argv[2])).timelinePath);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
