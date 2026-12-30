import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, canonicalJson, probeMedia, readJson, sha256, sha256File, writeJson } from './lib/utils';

interface AssetCue {
  file: string;
  prompt: string;
  durationSec?: number;
}

interface AudioCatalogEntry {
  file: string;
  durationSec: number;
  description: string;
  source: 'elevenlabs' | 'codex_builtin' | 'cc0';
  requestSha256: string;
  audioSha256: string;
  createdAt: string;
}

interface AudioCatalog {
  updatedAt: string | null;
  sfx: AudioCatalogEntry[];
  music: AudioCatalogEntry[];
}

const CATALOG_PATH = path.join(ROOT_DIR, 'assets', 'audio_catalog.json');

function loadCatalog(): AudioCatalog {
  if (!fs.existsSync(CATALOG_PATH)) {
    return { updatedAt: null, sfx: [], music: [] };
  }
  const raw = readJson<Partial<AudioCatalog>>(CATALOG_PATH);
  return {
    updatedAt: raw.updatedAt ?? null,
    sfx: Array.isArray(raw.sfx) ? raw.sfx : [],
    music: Array.isArray(raw.music) ? raw.music : [],
  };
}

function saveCatalog(catalog: AudioCatalog): void {
  catalog.updatedAt = new Date().toISOString();
  writeJson(CATALOG_PATH, catalog);
}

function findCatalogEntry(
  entries: AudioCatalogEntry[],
  requestSha: string,
): AudioCatalogEntry | null {
  const existing = entries.find((e) => e.requestSha256 === requestSha);
  if (!existing) return null;
  const absPath = path.join(ROOT_DIR, 'assets', existing.file);
  return fs.existsSync(absPath) ? existing : null;
}

function upsertCatalogEntry(
  entries: AudioCatalogEntry[],
  entry: AudioCatalogEntry,
): void {
  const idx = entries.findIndex(
    (e) => e.requestSha256 === entry.requestSha256 || e.file === entry.file,
  );
  if (idx >= 0) {
    entries[idx] = entry;
  } else {
    entries.push(entry);
  }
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

async function generateSfx(
  apiKey: string,
  cue: AssetCue,
  catalog: AudioCatalog,
) {
  const requestSha = sha256(
    canonicalJson({
      kind: 'sfx',
      prompt: cue.prompt.trim(),
      durationSec: cue.durationSec,
      promptInfluence: 0.45,
    }),
  );
  const shortSha = requestSha.slice(0, 12);
  const cached = findCatalogEntry(catalog.sfx, requestSha);
  if (cached) {
    console.log(`  [CACHE HIT] SFX sha256=${shortSha} -> reusing assets/${cached.file}`);
    return;
  }

  const relFile = path.posix.join('sfx', cue.file);
  const outPath = path.join(ROOT_DIR, 'assets', relFile);
  if (fs.existsSync(outPath)) {
    upsertCatalogEntry(catalog.sfx, {
      file: relFile,
      durationSec: Number(probeMedia(outPath).durationSec.toFixed(2)),
      description: cue.prompt.trim(),
      source: 'elevenlabs',
      requestSha256: requestSha,
      audioSha256: sha256File(outPath),
      createdAt: new Date().toISOString(),
    });
    saveCatalog(catalog);
    console.log(`  [INDEXED] SFX already exists: assets/${relFile} (sha256=${shortSha})`);
    return;
  }
  console.log(`  [GEN SFX] ${cue.file} (sha256=${shortSha})...`);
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
  const bytes = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, bytes);
  upsertCatalogEntry(catalog.sfx, {
    file: relFile,
    durationSec: Number(probeMedia(outPath).durationSec.toFixed(2)),
    description: cue.prompt.trim(),
    source: 'elevenlabs',
    requestSha256: requestSha,
    audioSha256: sha256(bytes),
    createdAt: new Date().toISOString(),
  });
  saveCatalog(catalog);
}

async function generateMusic(
  apiKey: string,
  track: { file: string; prompt: string; lengthMs: number },
  catalog: AudioCatalog,
) {
  const requestSha = sha256(
    canonicalJson({
      kind: 'music',
      prompt: track.prompt.trim(),
      lengthMs: track.lengthMs,
    }),
  );
  const shortSha = requestSha.slice(0, 12);
  const cached = findCatalogEntry(catalog.music, requestSha);
  if (cached) {
    console.log(`  [CACHE HIT] Music sha256=${shortSha} -> reusing assets/${cached.file}`);
    return;
  }

  const relFile = path.posix.join('music', track.file);
  const outPath = path.join(ROOT_DIR, 'assets', relFile);
  if (fs.existsSync(outPath)) {
    upsertCatalogEntry(catalog.music, {
      file: relFile,
      durationSec: Number(probeMedia(outPath).durationSec.toFixed(2)),
      description: track.prompt.trim(),
      source: 'elevenlabs',
      requestSha256: requestSha,
      audioSha256: sha256File(outPath),
      createdAt: new Date().toISOString(),
    });
    saveCatalog(catalog);
    console.log(`  [INDEXED] Music already exists: assets/${relFile} (sha256=${shortSha})`);
    return;
  }
  console.log(`  [GEN MUSIC] ${track.file} (${track.lengthMs / 1000}s, sha256=${shortSha})...`);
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
  const bytes = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, bytes);
  upsertCatalogEntry(catalog.music, {
    file: relFile,
    durationSec: Number(probeMedia(outPath).durationSec.toFixed(2)),
    description: track.prompt.trim(),
    source: 'elevenlabs',
    requestSha256: requestSha,
    audioSha256: sha256(bytes),
    createdAt: new Date().toISOString(),
  });
  saveCatalog(catalog);
}

async function main() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const catalog = loadCatalog();
  console.log('Populating reusable ElevenLabs SFX & Music library (catalog: assets/audio_catalog.json)...');
  for (const sfx of SFX_LIBRARY) {
    const requestSha = sha256(
      canonicalJson({
        kind: 'sfx',
        prompt: sfx.prompt.trim(),
        durationSec: sfx.durationSec,
        promptInfluence: 0.45,
      }),
    );
    const outPath = path.join(ROOT_DIR, 'assets', 'sfx', sfx.file);
    if (!findCatalogEntry(catalog.sfx, requestSha) && !fs.existsSync(outPath) && !apiKey) {
      throw new Error('ELEVENLABS_API_KEY is missing in .env');
    }
    await generateSfx(apiKey ?? '', sfx, catalog);
  }
  for (const track of MUSIC_LIBRARY) {
    const requestSha = sha256(
      canonicalJson({
        kind: 'music',
        prompt: track.prompt.trim(),
        lengthMs: track.lengthMs,
      }),
    );
    const outPath = path.join(ROOT_DIR, 'assets', 'music', track.file);
    if (!findCatalogEntry(catalog.music, requestSha) && !fs.existsSync(outPath) && !apiKey) {
      throw new Error('ELEVENLABS_API_KEY is missing in .env');
    }
    await generateMusic(apiKey ?? '', track, catalog);
  }
  console.log('\nDone! Shared assets saved in assets/sfx/ & assets/music/ (catalog: assets/audio_catalog.json).');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
