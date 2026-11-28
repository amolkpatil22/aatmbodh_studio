import fs from 'node:fs';
import path from 'node:path';
import {assert, fileHash, hash, id, json, ms, root, storyFolder, text, within} from './files.mjs';

export const production = ['scriptor', 'storyboarder', 'audio', 'animator', 'qa'];
export const finalVideoPath = 'export/video.mp4';
export const outputs = {
  scriptor: 'script.json',
  storyboarder: 'storyboard.json',
  audio: 'audio',
  animator: 'animation',
  qa: 'qa.json',
  publisher: 'publish',
};

function unique(items, label) {
  assert(Array.isArray(items) && items.length, 'Missing ' + label);
  assert(items.every((item) => item && id(item.id)), 'Invalid ID in ' + label);
  assert(new Set(items.map((item) => item.id)).size === items.length, 'Duplicate ID in ' + label);
}

export function scriptFor(video) {
  const script = json(within(video, 'script.json'));
  const catalog = json(within(root, 'config/elevenlabs.json'));
  unique(script.cast, 'script cast');
  assert(script.cast[0].id === 'narrator' && script.cast[0].voiceSlot === 'narrator',
    'First cast member must be the narrator');
  for (const member of script.cast) {
    const narrator = member.id === 'narrator';
    const slot = narrator ? catalog.narrator : catalog.characters[member.voiceSlot];
    assert(text(member.name) && text(member.voiceId) && member.voiceId === slot?.voiceId,
      'Fill and resolve the ElevenLabs voice ID for ' + member.id);
  }
  assert(['short', 'long'].includes(script.format), 'Specify short or long format');
  assert(text(script.hook) && ms(script.estimatedDurationMs) && script.estimatedDurationMs > 0,
    'Script needs an opening hook and runtime estimate');
  unique(script.lines, 'script lines');
  assert(script.lines[0].text === script.hook, 'Hook must be the first spoken line');
  assert(script.lines.every((line) => text(line.text) && !/[\[\]]/.test(line.text) &&
    text(line.delivery) && text(line.performance) &&
    line.performance.replace(/\[[^\[\]]+\]/g, '').replace(/\s+/g, ' ').trim() ===
      line.text.replace(/\s+/g, ' ').trim() &&
    script.cast.some((member) => member.id === line.speakerId)), 'Invalid dialogue line');
  return script;
}

export function captionThemeFor(video) {
  const file = within(storyFolder(video), 'assets/caption-theme.json');
  if (!fs.existsSync(file)) return undefined;
  const theme = json(file);
  const fields = ['narrationText', 'narrationOutline', 'dialogueText', 'dialogueFill'];
  for (const field of fields) {
    assert(typeof theme?.[field] === 'string' && /^#[0-9a-f]{6}$/i.test(theme[field]),
      'Invalid caption theme color for ' + field + ' in ' + file);
  }
  const {fontFamily} = theme;
  assert(fontFamily === undefined || ['serif', 'sans-serif', 'monospace', 'system-ui'].includes(fontFamily),
    'Invalid caption theme fontFamily in ' + file);
  return {...Object.fromEntries(fields.map((field) => [field, theme[field]])), fontFamily};
}

export function boardFor(video, script = scriptFor(video)) {
  const board = json(within(video, 'storyboard.json'));
  assert(board.script === 'script.json' && board.scriptHash === hash(script),
    'Storyboard must reference the current script');
  unique(board.scenes, 'scenes');
  const shots = board.scenes.flatMap((scene) => {
    assert(text(scene.objective) && Array.isArray(scene.shots) && scene.shots.length,
      'Scene needs an objective and shots');
    return scene.shots;
  });
  unique(shots, 'shots');
  for (const shot of shots) {
    assert([shot.camera, shot.action, shot.blocking, shot.transition].every(text) &&
      Array.isArray(shot.background) && shot.background.length &&
      shot.background.every((layer) => [layer.layer, layer.detail, layer.purpose].every(text)) &&
      ms(shot.leadMs) && ms(shot.tailMs) && Array.isArray(shot.lines), 'Invalid shot ' + shot.id);
    assert(shot.lines.length || shot.leadMs + shot.tailMs > 0, 'Silent shot needs a duration');
    assert(shot.lines.every((cue) => id(cue.lineId) && ms(cue.afterMs)), 'Invalid line cue');
  }
  assert(JSON.stringify(shots.flatMap((shot) => shot.lines.map((cue) => cue.lineId))) ===
    JSON.stringify(script.lines.map((line) => line.id)), 'Board must cue every script line in order');
  return board;
}

export function audioInput(video) {
  const script = scriptFor(video);
  const board = boardFor(video, script);
  return {
    modelId: json(within(root, 'config/elevenlabs.json')).modelId,
    lines: script.lines.map((line) => ({
      ...line, voiceId: script.cast.find((member) => member.id === line.speakerId).voiceId,
    })),
    scenes: board.scenes.map((scene) => ({
      id: scene.id,
      shots: scene.shots.map(({id, leadMs, tailMs, lines}) => ({id, leadMs, tailMs, lines})),
    })),
  };
}

function nonempty(file) {
  const stat = fs.statSync(file, {throwIfNoEntry: false});
  assert(stat?.isFile() && stat.size > 0, 'Missing output ' + file);
}

export function validWordTimings(words, duration) {
  return ms(duration) && duration > 0 && Array.isArray(words) && words.length > 0 &&
    words.every((word, index) => text(word?.text) && ms(word.startMs) && ms(word.endMs) &&
      word.endMs > word.startMs && word.endMs <= duration &&
      (index === 0 || word.startMs >= words[index - 1].startMs));
}

export function audioFor(video) {
  const input = audioInput(video);
  const audio = json(within(video, 'audio/timeline.json'));
  assert(audio.inputHash === hash(input), 'Audio must match the current script and storyboard timing');
  assert(Array.isArray(audio.scenes), 'Missing audio timeline');
  assert(audio.scenes.map((scene) => scene.id).join() === input.scenes.map((scene) => scene.id).join(),
    'Audio scenes differ from storyboard');
  const scenes = audio.scenes.map((scene, index) => {
    assert(ms(scene.durationMs) && scene.durationMs > 0 &&
      Array.isArray(scene.shots) && Array.isArray(scene.clips), 'Invalid scene timeline');
    const source = input.scenes[index];
    assert(scene.shots.map((shot) => shot.id).join() === source.shots.map((shot) => shot.id).join(),
      'Audio shots differ from storyboard');
    let end = 0;
    for (const shot of scene.shots) {
      assert(shot.startMs === end && ms(shot.endMs) && shot.endMs > end, 'Invalid shot timing');
      end = shot.endMs;
    }
    assert(end === scene.durationMs, 'Shot timing differs from scene duration');
    const cues = source.shots.flatMap((shot) => shot.lines);
    assert(scene.clips.map((clip) => clip.lineId).join() === cues.map((cue) => cue.lineId).join(),
      'Audio clips differ from storyboard cues');
    const clips = scene.clips.map((clip) => {
      const line = input.lines.find((entry) => entry.id === clip.lineId);
      assert(clip.speakerId === line.speakerId && ms(clip.startMs) && ms(clip.endMs) &&
        clip.endMs > clip.startMs && clip.endMs <= scene.durationMs &&
        clip.file.startsWith('audio/clips/') && text(clip.contentHash), 'Invalid audio clip');
      const file = within(video, clip.file);
      nonempty(file);
      assert(fileHash(file) === clip.contentHash, 'Recording changed for ' + clip.lineId);
      const record = json(within(video, 'audio/clips/' + clip.lineId + '.json'));
      const duration = clip.endMs - clip.startMs;
      assert(record.file === clip.file && record.contentHash === clip.contentHash &&
        record.durationMs === duration, 'Alignment does not match the recording for ' + clip.lineId);
      assert(validWordTimings(record.words, duration), 'Invalid word timings for ' + clip.lineId);
      return {...clip, words: record.words};
    });
    return {...scene, clips};
  });
  return {audio, scenes};
}

export function legacyRenderMatches(video) {
  const manifest = json(within(video, 'animation/render.json'));
  if (manifest.video !== 'animation/rendered/video.mp4') return false;
  const {audio, scenes} = audioFor(video);
  const words = scenes.flatMap((scene) => scene.clips.flatMap((clip) =>
    clip.words.map((word) => ({
      lineId: clip.lineId, speakerId: clip.speakerId, sceneId: scene.id, text: word.text,
      startMs: clip.startMs + word.startMs, endMs: clip.startMs + word.endMs,
    }))));
  return manifest.inputHash === hash({
    audio, captions: {inputHash: audio.inputHash, words}, board: boardFor(video),
  });
}

export function validate(stage, video) {
  switch (stage) {
    case 'scriptor': return scriptFor(video);
    case 'storyboarder': return boardFor(video);
    case 'audio': return audioFor(video);
    case 'animator': {
      const {scenes} = audioFor(video);
      const manifest = json(within(video, 'animation/render.json'));
      assert(manifest.scenes.map((scene) => scene.id).join() === scenes.map((scene) => scene.id).join(),
        'Render manifest differs from audio scenes');
      assert(manifest.video === finalVideoPath, 'Invalid final video path');
      assert(manifest.inputHash === hash({scenes, board: boardFor(video), captionTheme: captionThemeFor(video)}),
        'Render does not match current production inputs');
      const final = within(video, manifest.video);
      nonempty(final);
      assert(fileHash(final) === manifest.outputHash, 'Final render changed');
      assert(manifest.sequenceHash === hash(manifest.scenes), 'Invalid scene manifest');
      for (const scene of manifest.scenes) {
        assert(scene.file === 'animation/rendered/' + scene.id + '.mp4', 'Invalid scene render path');
        const file = within(video, scene.file);
        const stamp = json(within(video, 'animation/rendered/' + scene.id + '.json'));
        nonempty(file);
        assert(stamp.hash === scene.hash && fileHash(file) === stamp.fileHash,
          'Scene render changed for ' + scene.id);
      }
      return manifest;
    }
    case 'qa': {
      const report = json(within(video, 'qa.json'));
      assert(['passed', 'failed'].includes(report.verdict), 'Missing QA verdict');
      if (report.verdict === 'failed') {
        assert((production.slice(0, -1).includes(report.repairStage) || report.repairStage === null) &&
          text(report.issue), 'QA failure needs an issue and a known repair stage or null');
        if (report.sceneId != null) assert(id(report.sceneId), 'Invalid QA scene ID');
        if (report.lineId != null) assert(id(report.lineId), 'Invalid QA line ID');
        if (report.timeMs != null) assert(ms(report.timeMs), 'Invalid QA timecode');
      }
      return report;
    }
    case 'publisher': {
      nonempty(within(video, 'publish/metadata.md'));
      nonempty(within(video, 'publish/research.md'));
      nonempty(within(video, 'publish/thumbnail.png'));
      break;
    }
    default: throw new Error('Unknown stage ' + stage);
  }
}
