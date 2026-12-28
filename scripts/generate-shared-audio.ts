import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './lib/utils';

interface AssetCue {
  file: string;
  prompt: string;
  durationSec?: number;
}

/**
 * One-time reusable cross-platform audio library powered by ElevenLabs paid Starter plan.
 * Commercial license covers BOTH YouTube & Instagram; cached locally so ongoing episodes cost 0 credits.
 */
const SFX_LIBRARY: AssetCue[] = [
  { file: 'bansuri_cue.mp3', prompt: 'Soft warm Indian bamboo bansuri flute single serene note with gentle shimmer', durationSec: 1.5 },
  { file: 'temple_bell.mp3', prompt: 'Crisp sacred Indian brass temple ghanta bell single resonance fade out', durationSec: 2.5 },
  { file: 'shankh.mp3', prompt: 'Deep resonant traditional Indian conch shell shankh sacred blow short', durationSec: 3.0 },
  { file: 'whoosh.mp3', prompt: 'Smooth cinematic soft air whoosh transition subtle', durationSec: 0.8 },
  { file: 'shimmer.mp3', prompt: 'Subtle magical golden chime sparkle reveal sound', durationSec: 1.6 },
  { file: 'bow_draw.mp3', prompt: 'Wooden bow string pulling tight creak tension', durationSec: 1.0 },
  { file: 'arrow_release.mp3', prompt: 'Fast crisp arrow flying through air swish', durationSec: 0.7 },
  { file: 'thunder_soft.mp3', prompt: 'Distant dramatic low thunder rumble subtle', durationSec: 2.8 },
];

const MUSIC_LIBRARY: Array<{ file: string; prompt: string; lengthMs: number }> = [
  {
    file: 'devotional_calm.mp3',
    prompt: 'Instrumental warm Indian tanpura drone with gentle bansuri flute pads, calm devotional cinematic underscore, no vocals, loopable, soft background',
    lengthMs: 90_000,
  },
  {
    file: 'mystery_riddle.mp3',
    prompt: 'Instrumental subtle Indian cinematic mystery underscore, soft low strings, gentle tabla pulse, curious contemplative mood, no vocals, background music',
    lengthMs: 90_000,
  },
  {
    file: 'epic_mahabharata.mp3',
    prompt: 'Instrumental restrained epic ancient Indian orchestral underscore, warm brass swell, soft distant war drums, dignified mythic mood, no vocals',
    lengthMs: 90_000,
  },
  {
    file: 'emotional_reflection.mp3',
    prompt: 'Instrumental tender emotional Indian bansuri and warm ambient strings, peaceful spiritual reflection, no vocals, gentle background underscore',
    lengthMs: 90_000,
  },
];

async function generateSfx(apiKey: string, cue: AssetCue) {
  const outPath = path.join(ROOT_DIR, 'assets', 'sfx', cue.file);
  if (fs.existsSync(outPath)) {
    console.log(`  [SKIP] SFX already exists: ${cue.file}`);
    return;
  }
  console.log(`  [GEN SFX] ${cue.file}...`);
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: cue.prompt,
      duration_seconds: cue.durationSec,
      prompt_influence: 0.45,
    }),
  });
  if (!res.ok) {
    throw new Error(`SFX generation failed for ${cue.file} (${res.status}): ${await res.text()}`);
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(await res.arrayBuffer()));
}

async function generateMusic(
  apiKey: string,
  track: { file: string; prompt: string; lengthMs: number },
) {
  const outPath = path.join(ROOT_DIR, 'assets', 'music', track.file);
  if (fs.existsSync(outPath)) {
    console.log(`  [SKIP] Music already exists: ${track.file}`);
    return;
  }
  console.log(`  [GEN MUSIC] ${track.file} (${track.lengthMs / 1000}s)...`);
  const res = await fetch('https://api.elevenlabs.io/v1/music', {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: track.prompt,
      music_length_ms: track.lengthMs,
    }),
  });
  if (!res.ok) {
    throw new Error(`Music generation failed for ${track.file} (${res.status}): ${await res.text()}`);
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY is missing in .env');
  }
  console.log('Populating reusable ElevenLabs SFX & Music library (one-time credit spend)...');
  for (const sfx of SFX_LIBRARY) await generateSfx(apiKey, sfx);
  for (const track of MUSIC_LIBRARY) await generateMusic(apiKey, track);
  console.log('\nDone! Shared assets cached in assets/sfx/ and assets/music/.');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
