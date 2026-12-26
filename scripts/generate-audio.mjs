import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import 'dotenv/config';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: npm run audio -- <story-slug>');
  process.exit(1);
}

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error('Missing ELEVENLABS_API_KEY in .env');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync('config/elevenlabs.config.json', 'utf8'));
const storyDir = path.join('stories', slug);
const scriptPath = path.join(storyDir, 'script.json');
const audioDir = path.join(storyDir, 'audio');
fs.mkdirSync(audioDir, { recursive: true });

const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const lines = script.lines ?? [];

if (lines.length === 0) {
  console.error(`No lines found in ${scriptPath}`);
  process.exit(1);
}

function resolveSpeakerConfig(role) {
  const voiceCfg = config.voices?.[role];
  if (!voiceCfg || !voiceCfg.voiceId || voiceCfg.voiceId.startsWith('REPLACE_')) {
    throw new Error(`Configure a valid voiceId for speaker "${role}" in config/elevenlabs.config.json`);
  }
  return voiceCfg;
}

function probeDurationSec(filePath) {
  try {
    const out = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        filePath,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    const val = Number(out);
    return Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

async function synthesizeTts({ text, voiceCfg, outPath }) {
  const res = await fetch(
    `${config.apiBaseUrl}/text-to-speech/${voiceCfg.voiceId}?output_format=${encodeURIComponent(config.outputFormat)}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: config.modelId,
        language_code: config.languageCode,
        voice_settings: {
          stability: voiceCfg.voiceSettings?.stability ?? 0.45,
          similarity_boost: voiceCfg.voiceSettings?.similarity_boost ?? 0.8,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs API error (${res.status}): ${errText}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

const enrichedLines = lines.map((line, index) => {
  const role = line.speaker || 'narrator';
  const voiceCfg = resolveSpeakerConfig(role);
  return {
    index,
    speaker: role,
    voiceId: voiceCfg.voiceId,
    voiceCfg,
    text: line.text ?? '',
    audioText: line.audioText || line.text || '',
  };
});

const uniqueVoiceIds = [...new Set(enrichedLines.map((l) => l.voiceId))];
const isNarratorOnly =
  script.mode === 'narrator_only' ||
  (uniqueVoiceIds.length === 1 && enrichedLines.every((l) => l.speaker === 'narrator'));

let manifest;

if (isNarratorOnly) {
  const voiceCfg = resolveSpeakerConfig('narrator');
  const fullText = enrichedLines.map((l) => l.audioText).join('\n');
  const outFile = path.join(audioDir, 'narration_full.mp3');
  const bytes = await synthesizeTts({ text: fullText, voiceCfg, outPath: outFile });
  const durationSec = probeDurationSec(outFile);

  console.log(`Generated narrator audio (${config.modelId}): ${outFile} (${bytes} bytes)`);

  manifest = {
    modelId: config.modelId,
    mode: 'narrator_only',
    generatedAt: new Date().toISOString(),
    file: 'narration_full.mp3',
    durationSec,
    speakerCount: 1,
    voiceIdCount: 1,
  };
} else {
  // Group consecutive lines sharing the same voiceId into ordered segments
  const groups = [];
  for (const line of enrichedLines) {
    const last = groups[groups.length - 1];
    if (last && last.voiceId === line.voiceId) {
      last.lines.push(line);
    } else {
      groups.push({
        partIndex: groups.length,
        speaker: line.speaker,
        voiceId: line.voiceId,
        voiceCfg: line.voiceCfg,
        lines: [line],
      });
    }
  }

  let cursorSec = 0;
  const parts = [];

  for (const group of groups) {
    const safeSpeaker = group.speaker.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `part-${String(group.partIndex).padStart(2, '0')}-${safeSpeaker}.mp3`;
    const outFile = path.join(audioDir, fileName);
    const mergedText = group.lines.map((l) => l.audioText).join('\n');

    const bytes = await synthesizeTts({
      text: mergedText,
      voiceCfg: group.voiceCfg,
      outPath: outFile,
    });

    const durationSec = probeDurationSec(outFile);
    const startSec = cursorSec;
    const endSec = durationSec !== null ? cursorSec + durationSec : null;
    if (durationSec !== null) {
      cursorSec = endSec;
    }

    console.log(
      `Generated segment ${fileName} [voiceId=${group.voiceId}, lines=${group.lines.length}]: ${bytes} bytes`
    );

    parts.push({
      partIndex: group.partIndex,
      file: fileName,
      speaker: group.speaker,
      voiceId: group.voiceId,
      lineIndices: group.lines.map((l) => l.index),
      bytes,
      durationSec,
      estimatedStartSec: startSec,
      estimatedEndSec: endSec,
    });
  }

  manifest = {
    modelId: config.modelId,
    mode: 'segmented_by_voice_id',
    generatedAt: new Date().toISOString(),
    speakerCount: [...new Set(enrichedLines.map((l) => l.speaker))].length,
    voiceIdCount: uniqueVoiceIds.length,
    totalDurationSec: parts.every((p) => p.durationSec !== null) ? cursorSec : null,
    parts,
  };
}

fs.writeFileSync(path.join(audioDir, 'audio_manifest.json'), JSON.stringify(manifest, null, 2));
