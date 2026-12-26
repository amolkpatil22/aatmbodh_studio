import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STRIP_MATCH_RE = /[\s.,!?;:…।॥'"“”‘’—–\-()[\]{}]/g;

function normalizeForAlign(text) {
  return String(text ?? '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(STRIP_MATCH_RE, '')
    .toLowerCase();
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

/**
 * Align AI-authored script lines to ElevenLabs /with-timestamps alignment.
 * Always preserves line.text verbatim (captions remain AI-generated only).
 */
export function alignLinesToTimestamps({
  groupLines,
  alignment,
  offsetSec = 0,
  totalPartDurationSec = null,
  fps = 30,
}) {
  const chars = Array.isArray(alignment?.characters) ? alignment.characters : [];
  const startTimes = Array.isArray(alignment?.character_start_times_seconds)
    ? alignment.character_start_times_seconds
    : [];
  const endTimes = Array.isArray(alignment?.character_end_times_seconds)
    ? alignment.character_end_times_seconds
    : [];

  const hasAlignment =
    chars.length > 0 && startTimes.length === chars.length && endTimes.length === chars.length;

  let normAligned = '';
  const origIndices = [];
  if (hasAlignment) {
    let bracketDepth = 0;
    for (let i = 0; i < chars.length; i += 1) {
      const ch = String(chars[i] ?? '');
      if (ch === '[') {
        bracketDepth += 1;
        continue;
      }
      if (ch === ']') {
        bracketDepth = Math.max(0, bracketDepth - 1);
        continue;
      }
      if (bracketDepth > 0) continue;
      const cleaned = ch.replace(STRIP_MATCH_RE, '').toLowerCase();
      for (const c of cleaned) {
        normAligned += c;
        origIndices.push(i);
      }
    }
  }

  let cursor = 0;
  const matched = groupLines.map((line) => {
    const normLine = normalizeForAlign(line.audioText || line.text);
    const weight = Math.max(1, normLine.length || String(line.text ?? '').length);

    if (!hasAlignment || normLine.length === 0 || normAligned.length === 0) {
      return { line, weight, startSec: null, endSec: null, timingSource: 'estimated_proportional' };
    }

    let startNormIdx = normAligned.indexOf(normLine, cursor);
    let endNormIdx = startNormIdx >= 0 ? startNormIdx + normLine.length - 1 : -1;

    if (startNormIdx < 0 && normLine.length >= 6) {
      const head = normLine.slice(0, Math.min(8, normLine.length));
      const tail = normLine.slice(Math.max(0, normLine.length - Math.min(8, normLine.length)));
      const headIdx = normAligned.indexOf(head, cursor);
      if (headIdx >= 0) {
        const tailSearchFrom = Math.max(headIdx, headIdx + normLine.length - tail.length - 12);
        const tailIdx = normAligned.indexOf(tail, tailSearchFrom);
        if (tailIdx >= headIdx) {
          startNormIdx = headIdx;
          endNormIdx = tailIdx + tail.length - 1;
        }
      }
    }

    if (startNormIdx >= 0 && endNormIdx >= startNormIdx && endNormIdx < origIndices.length) {
      const startSec = offsetSec + startTimes[origIndices[startNormIdx]];
      const endSec = offsetSec + endTimes[origIndices[endNormIdx]];
      cursor = endNormIdx + 1;
      return {
        line,
        weight,
        startSec: round3(startSec),
        endSec: round3(Math.max(startSec, endSec)),
        timingSource: 'elevenlabs_alignment',
      };
    }

    return { line, weight, startSec: null, endSec: null, timingSource: 'estimated_proportional' };
  });

  // Fill any unmatched gaps proportionally using probed segment duration.
  const segmentEnd =
    totalPartDurationSec !== null
      ? offsetSec + totalPartDurationSec
      : hasAlignment && endTimes.length > 0
        ? offsetSec + endTimes[endTimes.length - 1]
        : offsetSec;

  let i = 0;
  while (i < matched.length) {
    if (matched[i].startSec !== null) {
      i += 1;
      continue;
    }
    const gapStartIdx = i;
    while (i < matched.length && matched[i].startSec === null) {
      i += 1;
    }
    const gapEndIdx = i;
    const windowStart = gapStartIdx > 0 && matched[gapStartIdx - 1].endSec !== null
      ? matched[gapStartIdx - 1].endSec
      : offsetSec;
    const windowEnd = gapEndIdx < matched.length && matched[gapEndIdx].startSec !== null
      ? matched[gapEndIdx].startSec
      : Math.max(windowStart, segmentEnd);

    const totalWeight = matched
      .slice(gapStartIdx, gapEndIdx)
      .reduce((sum, item) => sum + item.weight, 0);
    let gapCursor = windowStart;
    for (let j = gapStartIdx; j < gapEndIdx; j += 1) {
      const share = totalWeight > 0 ? (matched[j].weight / totalWeight) * (windowEnd - windowStart) : 0;
      matched[j].startSec = round3(gapCursor);
      gapCursor += share;
      matched[j].endSec = round3(j === gapEndIdx - 1 ? windowEnd : gapCursor);
    }
  }

  return matched.map((item) => ({
    index: item.line.index,
    speaker: item.line.speaker,
    text: item.line.text,
    startSec: item.startSec,
    endSec: item.endSec,
    startFrame: Math.round(item.startSec * fps),
    durationInFrames: Math.max(1, Math.ceil((item.endSec - item.startSec) * fps)),
    timingSource: item.timingSource,
  }));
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

async function callTtsWithTimestamps({ text, voiceCfg, config, modelId, apiKey }) {
  const url = `${config.apiBaseUrl}/text-to-speech/${voiceCfg.voiceId}/with-timestamps?output_format=${encodeURIComponent(config.outputFormat)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      language_code: config.languageCode,
      voice_settings: {
        stability: voiceCfg.voiceSettings?.stability ?? 0.45,
        similarity_boost: voiceCfg.voiceSettings?.similarity_boost ?? 0.8,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    const err = new Error(`ElevenLabs API error (${res.status}): ${errText}`);
    err.status = res.status;
    err.body = errText;
    throw err;
  }

  return res.json();
}

async function synthesizeTts({ text, voiceCfg, config, apiKey, outPath }) {
  let usedModelId = config.modelId;
  let data;
  try {
    data = await callTtsWithTimestamps({
      text,
      voiceCfg,
      config,
      modelId: usedModelId,
      apiKey,
    });
  } catch (err) {
    const canFallback =
      Boolean(config.fallbackModelId) &&
      config.fallbackModelId !== config.modelId &&
      [400, 404, 422].includes(err.status) &&
      /model/i.test(String(err.body ?? err.message));
    if (!canFallback) throw err;

    console.warn(
      `Primary model "${config.modelId}" rejected (${err.status}); retrying with fallbackModelId "${config.fallbackModelId}".`
    );
    usedModelId = config.fallbackModelId;
    data = await callTtsWithTimestamps({
      text,
      voiceCfg,
      config,
      modelId: usedModelId,
      apiKey,
    });
  }

  if (!data?.audio_base64) {
    throw new Error('ElevenLabs /with-timestamps response did not include audio_base64');
  }

  const buf = Buffer.from(data.audio_base64, 'base64');
  fs.writeFileSync(outPath, buf);
  return {
    bytes: buf.length,
    alignment: data.alignment ?? data.normalized_alignment ?? null,
    usedModelId,
  };
}

async function main() {
  dotenv.config({ path: path.join(REPO_ROOT, '.env') });

  const rawArgs = process.argv.slice(2);
  const dryRun = rawArgs.includes('--dry-run');
  const slug = rawArgs.find((arg) => !arg.startsWith('--'));

  if (!slug) {
    console.error('Usage: npm run audio -- <story-slug> [--dry-run]');
    process.exit(1);
  }

  const configPath = path.join(REPO_ROOT, 'config', 'elevenlabs.config.json');
  const videoConfigPath = path.join(REPO_ROOT, 'config', 'video.config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const videoConfig = JSON.parse(fs.readFileSync(videoConfigPath, 'utf8'));
  const fps = Number(videoConfig.fps ?? 30);

  const storyDir = path.join(REPO_ROOT, 'stories', slug);
  const scriptPath = path.join(storyDir, 'script.json');
  if (!fs.existsSync(scriptPath)) {
    console.error(`Missing script file: ${scriptPath}`);
    process.exit(1);
  }

  const audioDir = path.join(storyDir, 'audio');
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

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!dryRun && !apiKey) {
    console.error('Missing ELEVENLABS_API_KEY in .env');
    process.exit(1);
  }

  const enrichedLines = lines.map((line, index) => {
    const role = line.speaker || 'narrator';
    const voiceCfg = dryRun
      ? config.voices?.[role] ?? { voiceId: 'UNCONFIGURED', voiceSettings: {} }
      : config.voices?.[role];
    return {
      index,
      speaker: role,
      voiceId: voiceCfg?.voiceId ?? 'UNCONFIGURED',
      voiceCfg: voiceCfg ?? { voiceId: 'UNCONFIGURED', voiceSettings: {} },
      text: line.text ?? '',
      audioText: line.audioText || line.text || '',
    };
  });

  const declaredRoles = [...new Set(enrichedLines.map((l) => l.speaker))];
  const uniqueVoiceIds = [...new Set(enrichedLines.map((l) => l.voiceId))];
  const isNarratorOnly =
    script.mode === 'narrator_only' ||
    (uniqueVoiceIds.length === 1 && enrichedLines.every((l) => l.speaker === 'narrator'));
  const effectiveRoles = isNarratorOnly ? ['narrator'] : declaredRoles;
  const warnings = [];
  if (isNarratorOnly && declaredRoles.some((r) => r !== 'narrator')) {
    warnings.push(
      `script.mode is "narrator_only", so non-narrator speaker labels (${declaredRoles
        .filter((r) => r !== 'narrator')
        .join(', ')}) will use the narrator voice.`
    );
  }

  const totalCharacters = enrichedLines.reduce((sum, l) => sum + l.audioText.length, 0);

  if (dryRun) {
    const missingVoices = effectiveRoles.filter((role) => {
      const id = config.voices?.[role]?.voiceId;
      return !id || id.startsWith('REPLACE_');
    });
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          slug,
          endpoint: '/with-timestamps',
          modelId: config.modelId,
          fallbackModelId: config.fallbackModelId ?? null,
          mode: isNarratorOnly ? 'narrator_only' : 'segmented_by_voice_id',
          lineCount: enrichedLines.length,
          speakers: effectiveRoles,
          totalCharacters,
          hasApiKey: Boolean(apiKey),
          missingVoiceIds: missingVoices,
          warnings,
          apiBaseUrl: config.apiBaseUrl,
        },
        null,
        2
      )
    );
    if (missingVoices.length > 0 || !apiKey) {
      console.error(
        'Dry run found missing configuration (API key or voiceId placeholders). Fill .env and config/elevenlabs.config.json before live TTS.'
      );
      process.exit(1);
    }
    process.exit(0);
  }

  for (const warn of warnings) {
    console.warn(`Warning: ${warn}`);
  }

  fs.mkdirSync(audioDir, { recursive: true });

  let manifest;
  const lineTimings = [];
  const usedModels = new Set();

  if (isNarratorOnly) {
    const voiceCfg = resolveSpeakerConfig('narrator');
    const fullText = enrichedLines.map((l) => l.audioText).join('\n');
    const outFile = path.join(audioDir, 'narration_full.mp3');
    const { bytes, alignment, usedModelId } = await synthesizeTts({
      text: fullText,
      voiceCfg,
      config,
      apiKey,
      outPath: outFile,
    });
    usedModels.add(usedModelId);
    const durationSec = probeDurationSec(outFile);
    const totalDurationInFrames = durationSec !== null ? Math.ceil(durationSec * fps) : null;

    lineTimings.push(
      ...alignLinesToTimestamps({
        groupLines: enrichedLines,
        alignment,
        offsetSec: 0,
        totalPartDurationSec: durationSec,
        fps,
      })
    );

    console.log(`Generated narrator audio (${usedModelId}): ${outFile} (${bytes} bytes)`);

    manifest = {
      modelId: usedModelId,
      mode: 'narrator_only',
      fps,
      generatedAt: new Date().toISOString(),
      file: 'narration_full.mp3',
      durationSec,
      totalDurationSec: durationSec,
      totalDurationInFrames,
      totalCharacters,
      speakerCount: 1,
      voiceIdCount: 1,
      parts: [
        {
          partIndex: 0,
          file: 'narration_full.mp3',
          speaker: 'narrator',
          voiceId: voiceCfg.voiceId,
          lineIndices: enrichedLines.map((l) => l.index),
          bytes,
          durationSec,
          estimatedStartSec: 0,
          estimatedEndSec: durationSec,
          startFrame: 0,
          durationInFrames: totalDurationInFrames,
        },
      ],
      lineTimings,
    };
  } else {
    for (const role of effectiveRoles) {
      resolveSpeakerConfig(role);
    }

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
          voiceCfg: resolveSpeakerConfig(line.speaker),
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

      const { bytes, alignment, usedModelId } = await synthesizeTts({
        text: mergedText,
        voiceCfg: group.voiceCfg,
        config,
        apiKey,
        outPath: outFile,
      });
      usedModels.add(usedModelId);

      const durationSec = probeDurationSec(outFile);
      const startSec = cursorSec;
      const endSec = durationSec !== null ? cursorSec + durationSec : null;

      lineTimings.push(
        ...alignLinesToTimestamps({
          groupLines: group.lines,
          alignment,
          offsetSec: startSec,
          totalPartDurationSec: durationSec,
          fps,
        })
      );

      if (durationSec !== null) {
        cursorSec = endSec;
      }

      console.log(
        `Generated segment ${fileName} [${usedModelId}, voiceId=${group.voiceId}, lines=${group.lines.length}]: ${bytes} bytes`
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
        startFrame: Math.round(startSec * fps),
        durationInFrames: durationSec !== null ? Math.ceil(durationSec * fps) : null,
      });
    }

    const allProbed = parts.every((p) => p.durationSec !== null);
    manifest = {
      modelId: [...usedModels].join(','),
      mode: 'segmented_by_voice_id',
      fps,
      generatedAt: new Date().toISOString(),
      totalCharacters,
      speakerCount: effectiveRoles.length,
      voiceIdCount: new Set(parts.map((p) => p.voiceId)).size,
      totalDurationSec: allProbed ? round3(cursorSec) : null,
      totalDurationInFrames: allProbed ? Math.ceil(cursorSec * fps) : null,
      parts,
      lineTimings,
    };
  }

  // Sync only startSec/endSec onto script.json lines; keep AI-authored caption text untouched.
  for (const timing of lineTimings) {
    if (script.lines[timing.index]) {
      script.lines[timing.index].startSec = timing.startSec;
      script.lines[timing.index].endSec = timing.endSec;
    }
  }
  fs.writeFileSync(scriptPath, JSON.stringify(script, null, 2) + '\n');
  fs.writeFileSync(path.join(audioDir, 'audio_manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Synced line timings to ${scriptPath} and wrote ${path.join(audioDir, 'audio_manifest.json')}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await main();
}
