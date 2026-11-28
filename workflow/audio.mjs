import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {audioFor, audioInput, validWordTimings} from './contracts.mjs';
import {assert, fileHash, hash, json, videoFolder, within, writeJson} from './files.mjs';

const [argument, repairPath] = process.argv.slice(2);

function probe(file) {
  const result = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file], {encoding: 'utf8'});
  assert(result.status === 0, 'Cannot read recorded audio duration. Check ffprobe.');
  const duration = Math.ceil(Number(result.stdout.trim()) * 1000);
  assert(Number.isFinite(duration) && duration > 0, 'Invalid recorded duration');
  return duration;
}

async function request(endpoint, body, key) {
  const headers = {'xi-api-key': key};
  if (!(body instanceof FormData)) headers['content-type'] = 'application/json';
  const response = await fetch('https://api.elevenlabs.io/v1/' + endpoint, {
    method: 'POST', headers, body: body instanceof FormData ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(120000),
  });
  assert(response.ok, 'ElevenLabs ' + endpoint.split('/')[0] + ' returned HTTP ' + response.status);
  return response;
}

async function recording(video, line, modelId, force, performance = line.performance) {
  const base = 'audio/clips/' + line.id;
  const recordFile = within(video, base + '.json');
  const inputHash = hash({line, modelId});
  const old = fs.existsSync(recordFile) ? json(recordFile) : null;
  let file = base + '-' + hash([inputHash, force]).slice(0, 16) + '.mp3';
  if (old?.inputHash === inputHash && (!force || old.force === force) && typeof old.file === 'string') {
    const cached = within(video, old.file);
    if (fs.existsSync(cached) && fileHash(cached) === old.contentHash) {
      if (validWordTimings(old.words, old.durationMs)) return old;
      file = old.file;
    }
  }

  const key = process.env.ELEVENLABS_API_KEY;
  assert(key, 'Set ELEVENLABS_API_KEY in the environment');
  const absolute = within(video, file);
  fs.mkdirSync(path.dirname(absolute), {recursive: true});
  if (!fs.existsSync(absolute)) {
    const speech = await request('text-to-speech/' + encodeURIComponent(line.voiceId) +
      '?output_format=mp3_44100_128', {text: performance, model_id: modelId}, key);
    const bytes = Buffer.from(await speech.arrayBuffer());
    assert(bytes.length > 0, 'Empty recording for ' + line.id);
    const partial = absolute + '.tmp';
    fs.writeFileSync(partial, bytes);
    probe(partial);
    fs.renameSync(partial, absolute);
  }
  const durationMs = probe(absolute);
  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(absolute)], {type: 'audio/mpeg'}), line.id + '.mp3');
  form.append('text', line.text);
  const alignment = await (await request('forced-alignment', form, key)).json();
  assert(Array.isArray(alignment.words), 'No alignment for ' + line.id);
  const words = alignment.words.filter((word) => word.text.trim()).map((word) => ({
    text: word.text.trim(),
    startMs: Math.max(0, Math.floor(word.start * 1000)),
    endMs: Math.min(durationMs, Math.ceil(word.end * 1000)),
  }));
  assert(validWordTimings(words, durationMs), 'Unusable alignment for ' + line.id);
  const clip = {inputHash, force, file, contentHash: fileHash(absolute), durationMs, words};
  writeJson(recordFile, clip);
  return clip;
}

async function main() {
  const video = videoFolder(argument);
  const input = audioInput(video);
  assert(input.modelId, 'Configure the ElevenLabs model ID');
  const repair = repairPath ? json(within(video, path.relative(video, path.resolve(repairPath)))) : null;
  const inputHash = hash(input);
  const timeline = {inputHash, scenes: []};

  for (const scene of input.scenes) {
    const entry = {id: scene.id, durationMs: 0, shots: [], clips: []};
    let time = 0;
    for (const shot of scene.shots) {
      const startMs = time;
      time += shot.leadMs;
      for (const cue of shot.lines) {
        const line = input.lines.find((candidate) => candidate.id === cue.lineId);
        const affected = repair && (!repair.sceneId || repair.sceneId === scene.id) &&
          (!repair.lineId || repair.lineId === line.id);
        const clip = await recording(video, line, input.modelId, affected ? repairPath : null,
          affected ? repair.performance : undefined);
        const clock = {lineId: line.id, speakerId: line.speakerId};
        entry.clips.push({...clock, file: clip.file, contentHash: clip.contentHash,
          startMs: time, endMs: time + clip.durationMs});
        time += clip.durationMs + cue.afterMs;
      }
      time += shot.tailMs;
      entry.shots.push({id: shot.id, startMs, endMs: time});
    }
    entry.durationMs = time;
    timeline.scenes.push(entry);
  }
  writeJson(within(video, 'audio/timeline.json'), timeline);
  audioFor(video);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
