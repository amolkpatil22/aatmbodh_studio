import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(REPO_ROOT, '.env') });

function checkBinary(name, args = ['-version']) {
  try {
    const out = execFileSync(name, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\n')[0].trim();
  } catch {
    return null;
  }
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f !== '.gitkeep' && f !== '.DS_Store' && !f.startsWith('.'));
}

const nodeMajor = Number(process.versions.node.split('.')[0]);
const envPath = path.join(REPO_ROOT, '.env');
const hasEnvFile = fs.existsSync(envPath);
const hasApiKey = Boolean(process.env.ELEVENLABS_API_KEY && !process.env.ELEVENLABS_API_KEY.includes('your_elevenlabs'));

const elConfig = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'config', 'elevenlabs.config.json'), 'utf8')
);
const voiceStatuses = Object.entries(elConfig.voices ?? {}).map(([role, cfg]) => ({
  role,
  configured: Boolean(cfg?.voiceId && !String(cfg.voiceId).startsWith('REPLACE_')),
}));

const sfxFiles = listFiles(path.join(REPO_ROOT, 'common', 'audio', 'sfx'));
const musicFiles = listFiles(path.join(REPO_ROOT, 'common', 'audio', 'music'));
const skillsDir = path.join(REPO_ROOT, '.agents', 'skills');
const skills = listFiles(skillsDir);

const report = {
  node: { version: process.version, ok: nodeMajor >= 20 },
  ffmpeg: checkBinary('ffmpeg') ?? 'MISSING',
  ffprobe: checkBinary('ffprobe') ?? 'MISSING',
  elevenlabs: {
    envFile: hasEnvFile,
    apiKeyConfigured: hasApiKey,
    modelId: elConfig.modelId,
    voices: voiceStatuses,
  },
  audioLibrary: {
    sfxCount: sfxFiles.length,
    sfx: sfxFiles,
    musicCount: musicFiles.length,
    music: musicFiles,
  },
  agentHarness: {
    agentsMd: fs.existsSync(path.join(REPO_ROOT, 'AGENTS.md')),
    hooksJson: fs.existsSync(path.join(REPO_ROOT, '.agents', 'hooks.json')),
    skills,
  },
};

console.log(JSON.stringify(report, null, 2));
