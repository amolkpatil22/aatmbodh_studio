import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

export const ROOT_DIR = path.resolve(process.cwd());
export const TTS_CACHE_DIR = path.join(ROOT_DIR, '.cache', 'tts');

export function parseArgs(argv: string[] = process.argv.slice(2)): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

export function formatTimestampFolder(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'episode';
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
}

export function sha256(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function sha256File(filePath: string): string {
  return sha256(fs.readFileSync(filePath));
}

export function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

export function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export function resolveEpisodeDir(episodeArg: string): string {
  const asPath = path.resolve(ROOT_DIR, episodeArg);
  if (fs.existsSync(asPath) && fs.statSync(asPath).isDirectory()) return asPath;
  const inEpisodes = path.join(ROOT_DIR, 'episodes', episodeArg);
  if (fs.existsSync(inEpisodes) && fs.statSync(inEpisodes).isDirectory()) return inEpisodes;
  throw new Error(`Episode folder not found: ${episodeArg}`);
}

/**
 * Strips inline ElevenLabs v4 / v4 Turbo director audio tags like `[whispers]`, `[hushed tone]`.
 * Spoken words must remain strictly Devanagari; tags are performed, never captioned.
 */
export function stripAudioTags(text: string): string {
  return text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function findLatinLetters(text: string): string[] {
  const cleaned = stripAudioTags(text);
  const matches = cleaned.match(/[A-Za-z]+/g);
  return matches ?? [];
}

export function assertDevanagariOnly(text: string, label: string): void {
  const bad = findLatinLetters(text);
  if (bad.length > 0) {
    throw new Error(
      `Latin characters found in ${label}: [${bad.join(', ')}]. All spoken script & caption text (outside [audio tags]) must be strictly Devanagari.`,
    );
  }
}

export function getVersionsInDir(dir: string, prefix?: string, ext?: string): number[] {
  if (!fs.existsSync(dir)) return [];
  const versions = new Set<number>();
  for (const name of fs.readdirSync(dir)) {
    if (prefix && !name.startsWith(prefix)) continue;
    if (ext && !name.endsWith(ext)) continue;
    const m = name.match(/_v(\d+)(?:\.[^.]+)?$/);
    if (m) versions.add(Number(m[1]));
  }
  return Array.from(versions).sort((a, b) => a - b);
}

export function getNextVersion(episodeDir: string): number {
  const all = [
    ...getVersionsInDir(path.join(episodeDir, 'renders'), undefined, '.mp4'),
    ...getVersionsInDir(path.join(episodeDir, 'thumbnails'), 'thumb_', '.png'),
    ...getVersionsInDir(path.join(episodeDir, 'audio'), 'master_', '.wav'),
  ];
  return all.length === 0 ? 1 : Math.max(...all) + 1;
}

export function getLatestVersion(dir: string, prefix?: string, ext?: string): number | null {
  const vers = getVersionsInDir(dir, prefix, ext);
  return vers.length === 0 ? null : vers[vers.length - 1];
}

export interface ProbeResult {
  durationSec: number;
  width?: number;
  height?: number;
  fps?: number;
  videoCodec?: string;
  pixFmt?: string;
  audioCodec?: string;
  channels?: number;
  sampleRate?: number;
}

export function probeMedia(filePath: string): ProbeResult {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { encoding: 'utf8' },
  );
  const info = JSON.parse(raw) as {
    format: { duration?: string };
    streams: Array<{
      codec_type: string;
      codec_name?: string;
      width?: number;
      height?: number;
      pix_fmt?: string;
      r_frame_rate?: string;
      channels?: number;
      sample_rate?: string;
    }>;
  };
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  let fps: number | undefined;
  if (v?.r_frame_rate) {
    const [num, den] = v.r_frame_rate.split('/').map(Number);
    if (den) fps = num / den;
  }
  return {
    durationSec: Number(info.format.duration ?? 0),
    width: v?.width,
    height: v?.height,
    fps,
    videoCodec: v?.codec_name,
    pixFmt: v?.pix_fmt,
    audioCodec: a?.codec_name,
    channels: a?.channels,
    sampleRate: a?.sample_rate ? Number(a.sample_rate) : undefined,
  };
}

export function measureLoudnessLUFS(filePath: string): { integratedLufs: number; lra: number } {
  const res = spawnSync(
    'ffmpeg',
    ['-i', filePath, '-af', 'ebur128=framelog=verbose', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const text = `${res.stderr ?? ''}\n${res.stdout ?? ''}`;
  const iMatch = text.match(/Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+)\s*LUFS/);
  const lraMatch = text.match(/Loudness range:\s*\n\s*LRA:\s*(-?[\d.]+)\s*LU/);
  return {
    integratedLufs: iMatch ? Number(iMatch[1]) : Number.NaN,
    lra: lraMatch ? Number(lraMatch[1]) : Number.NaN,
  };
}

export function detectSilences(filePath: string, minDurationSec = 1.5, noiseDb = '-38dB'): number[] {
  const res = spawnSync(
    'ffmpeg',
    ['-i', filePath, '-af', `silencedetect=noise=${noiseDb}:d=${minDurationSec}`, '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const text = res.stderr ?? '';
  const durations: number[] = [];
  for (const m of text.matchAll(/silence_duration:\s*([\d.]+)/g)) {
    durations.push(Number(m[1]));
  }
  return durations;
}

export function extractSlugFromFolder(folderName: string): string {
  const idx = folderName.indexOf('_');
  return idx >= 0 ? folderName.slice(idx + 1) : folderName;
}
