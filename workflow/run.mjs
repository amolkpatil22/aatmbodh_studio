import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { assert, folderFormat, hash, json, root, storyFolder, videoFolder, within, writeJson } from './files.mjs';
import { boardFor, finalVideoPath, legacyRenderMatches, outputs, production, scriptFor, validate } from './contracts.mjs';

const [command, argument, ...flags] = process.argv.slice(2);
const background = flags.includes('--background');
const detached = flags.includes('--detached-run');
const commandOptions = flags.filter((flag) => !['--background', '--detached-run'].includes(flag));
const [option] = commandOptions;
let child;
let interrupted = false;
let activeStage = command;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    interrupted = true;
    child?.kill(signal);
  });
}

function withLock(folder, work) {
  const lock = path.join(folder, '.animator-lock');
  const owner = String(process.pid);
  try {
    fs.symlinkSync(owner, lock);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const pid = Number(fs.readlinkSync(lock));
    assert(Number.isInteger(pid) && pid > 0, 'Invalid lock at ' + lock);
    try {
      process.kill(pid, 0);
    } catch (failure) {
      if (failure.code !== 'ESRCH') throw failure;
      throw new Error('Previous process exited unexpectedly. Verify its worker has stopped and remove ' + lock);
    }
    throw new Error('Workflow is already running in ' + folder);
  }
  return Promise.resolve().then(work).finally(() => {
    if (fs.readlinkSync(lock) === owner) fs.unlinkSync(lock);
  });
}

async function launchBackground(video) {
  if (chatThread()) {
    const daemon = spawnSync('codex', ['app-server', 'daemon', 'version'], {
      cwd: root, encoding: 'utf8', timeout: 10000,
    });
    assert(daemon.status === 0, 'Cannot reach the local Codex daemon for chat notifications. ' +
      (daemon.stderr?.trim() || daemon.error?.message || 'Check daemon access.'));
  }
  const attempts = within(video, '.attempt');
  fs.mkdirSync(attempts, { recursive: true });
  const folder = fs.mkdtempSync(path.join(attempts, 'background-'));
  const logFile = path.join(folder, 'runner.log');
  const log = fs.openSync(logFile, 'w');
  const args = [
    within(root, 'workflow/run.mjs'), command, video, ...commandOptions, '--detached-run',
  ];
  const runner = spawn(process.execPath, args, {
    cwd: root, detached: true, stdio: ['ignore', log, log, 'ipc'],
  });
  fs.closeSync(log);
  await new Promise((resolve, reject) => {
    runner.once('message', (message) => {
      if (message === 'started') resolve();
      else reject(new Error('Unexpected response from background runner'));
    });
    runner.once('error', reject);
    runner.once('close', () => reject(new Error('Run did not start. See ' + logFile)));
  });
  runner.unref();
  console.log('Started ' + command + ' for ' + path.relative(root, video));
}

function chatThread() {
  const thread = process.env.CODEX_THREAD_ID;
  return thread && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(thread) ? thread : null;
}

function notifyChat(video, { artifact, thumbnail, ...event }) {
  const thread = chatThread();
  if (!thread) {
    console.log('No Codex thread for notification. The result is available via status.');
    return;
  }
  const message = 'Animator V2 runner event\n' + JSON.stringify({
    ...event, video: path.relative(root, video), path: path.relative(root, within(video, artifact)),
    ...(thumbnail ? { thumbnail: path.relative(root, within(video, thumbnail)) } : {}),
  });
  const env = { ...process.env };
  delete env.ELEVENLABS_API_KEY;
  const result = spawnSync('codex', ['queue', '-C', root, '--thread', thread,
    '--message', message, '--resume'], { cwd: root, env, stdio: 'inherit', timeout: 15000 });
  if (result.error || result.status !== 0) {
    console.error('Could not queue the chat notification. The result is available via status.');
  }
}

function agentSettings(stage) {
  const config = json(within(root, 'config/agents.json'))[stage];
  assert(typeof config?.model === 'string' && config.model.trim() === config.model &&
    config.model.length > 0 &&
    ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'].includes(config.reasoningEffort),
    'Set a model and reasoningEffort for ' + stage + ' in config/agents.json');
  return config;
}

function tokenCounts(event) {
  if (event?.type !== 'turn.completed') return null;
  const { input_tokens, cached_input_tokens, output_tokens } = event.usage ?? {};
  if (![input_tokens, output_tokens].every((count) => Number.isSafeInteger(count) && count >= 0)) {
    return null;
  }
  const cached = Number.isSafeInteger(cached_input_tokens) && cached_input_tokens >= 0 &&
    cached_input_tokens <= input_tokens ? cached_input_tokens : null;
  return { input: input_tokens, cached, output: output_tokens };
}

function formatUsage(usage) {
  if (!usage) return 'token usage unavailable';
  const cached = usage.cached === null ? '' : ' (' + usage.cached + ' cached)';
  return usage.input + ' input tokens' + cached + ', ' + usage.output + ' output tokens';
}

function showTotals(video) {
  const attempts = within(video, '.attempt');
  if (!fs.existsSync(attempts)) return;
  const totals = { input: 0, cached: 0, output: 0 };
  let counted = 0;
  let missing = 0;
  for (const entry of fs.readdirSync(attempts, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const [stage] = entry.name.split('-');
    if (!Object.hasOwn(outputs, stage) || !fs.existsSync(within(attempts, entry.name + '/worker.log'))) continue;
    const report = within(attempts, entry.name + '/usage.json');
    const usage = fs.existsSync(report) ? json(report).usage : null;
    if (!usage) {
      missing++;
      continue;
    }
    counted++;
    totals.input += usage.input;
    totals.output += usage.output;
    totals.cached = totals.cached === null || usage.cached === null ? null :
      totals.cached + usage.cached;
  }
  if (!counted && !missing) return;
  console.log('Worker tokens · ' + formatUsage(counted ? totals : null) + ' · ' + counted +
    ' measured attempt(s)' + (missing ? ', ' + missing + ' without counts' : ''));
}

function runProcess(executable, args, env, log, onEvent) {
  return new Promise((resolve, reject) => {
    child = spawn(executable, args, { cwd: root, env, stdio: ['ignore', onEvent ? 'pipe' : log, log] });
    if (onEvent) {
      const events = createInterface({ input: child.stdout, crlfDelay: Infinity });
      events.on('line', (line) => {
        fs.writeSync(log, line + '\n');
        if (!line.includes('"turn.completed"')) return;
        let event;
        try {
          event = JSON.parse(line);
        } catch {
          return;
        }
        onEvent(event);
      });
    }
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0 && !interrupted) resolve();
      else reject(new Error(path.basename(executable) + ' exited with ' + (signal ?? code)));
    });
  });
}

async function runRender(video, log, thumbnail = false) {
  const args = [within(root, 'workflow/render.mjs'), video];
  if (thumbnail) args.push('--thumbnail');
  const env = { ...process.env };
  delete env.ELEVENLABS_API_KEY;
  try {
    await runProcess(process.execPath, args, env, log);
  } catch (error) {
    throw new Error((thumbnail ? 'Thumbnail' : 'Video') + ' render failed: ' + error.message);
  }
}

async function refreshLegacyExport(video) {
  const attempts = within(video, '.attempt');
  fs.mkdirSync(attempts, { recursive: true });
  const folder = fs.mkdtempSync(path.join(attempts, 'render-upgrade-'));
  const logFile = path.join(folder, 'render.log');
  const log = fs.openSync(logFile, 'w');
  console.log('Refreshing captions and export with existing scene sources');
  try {
    await runRender(video, log);
    return validate('animator', video);
  } catch (error) {
    throw new Error(error.message + '\nRender log: ' + logFile);
  } finally {
    child = undefined;
    fs.closeSync(log);
  }
}

async function dispatch(stage, video, entry, save, accept) {
  const { model, reasoningEffort } = agentSettings(stage);
  const id = randomUUID();
  const attempt = within(video, '.attempt/' + stage + '-' + id);
  fs.mkdirSync(attempt, { recursive: true });
  const result = path.join(attempt, 'result.json');
  const failure = path.join(attempt, 'failure.json');
  const job = entry.job;
  const staged = ['scriptor', 'storyboarder'].includes(stage);
  const output = staged ? path.relative(video, path.join(attempt, 'candidate.json')) : outputs[stage];
  const context = job ? {
    mode: job.mode,
    format: stage === 'scriptor' ? folderFormat(video) : undefined,
    instruction: job.instruction,
    affectedSceneIds: job.sceneIds,
    changedLineIds: job.lineIds,
  } : undefined;
  if (stage === 'storyboarder' && job.mode === 'revise') {
    const board = json(within(video, 'storyboard.json'));
    context.sceneIndex = board.scenes.map(({ id, objective, shots }) => ({ id, objective,
      shots: shots.map((shot) => shot.id),
    }));
  }
  const prompt = fs.readFileSync(within(root, 'agents/' + stage + '.md'), 'utf8') +
    '\nVideo folder: ' + video + '\nExpected output relative to video folder: ' + output +
    (context ? '\nStage context: ' + JSON.stringify(context) : '') +
    '\nIf blocked, write a short report at ' + failure +
    ' and return its path relative to the video folder with status failed.';

  entry.status = 'in_progress';
  entry.attempt = (entry.attempt ?? 0) + 1;
  delete entry.path;
  save();
  console.log('Running ' + stage + ' (attempt ' + entry.attempt + ')');

  const logFile = path.join(attempt, 'worker.log');
  const log = fs.openSync(logFile, 'w');
  let usage = null;
  let reportedFailure = false;
  try {
    const args = [
      'exec', '--ephemeral', '-C', root, '--sandbox', 'workspace-write',
      '--json', '--model', model, '-c', 'model_reasoning_effort=' + JSON.stringify(reasoningEffort),
      '-c', 'approval_policy="never"', '-c', 'web_search="disabled"',
      '--output-schema', within(root, 'workflow/result.schema.json'),
      '--output-last-message', result, prompt,
    ];
    const env = { ...process.env };
    delete env.CODEX_THREAD_ID;
    delete env.ELEVENLABS_API_KEY;
    await runProcess('codex', args, env, log, (event) => {
      usage = tokenCounts(event) ?? usage;
    });
    const answer = json(result);
    if (answer.status === 'failed') {
      assert(within(video, answer.path) === failure, 'Unexpected worker failure report path');
      const details = fs.readFileSync(failure, 'utf8').trim();
      reportedFailure = true;
      throw new Error(details.replace(/\s+/g, ' ').slice(0, 350) || 'Worker reported a failure');
    }
    assert(answer.status === 'completed' && within(video, answer.path) === within(video, output),
      'Worker did not return the expected output path');
    return await accept(output, log);
  } catch (error) {
    if (!reportedFailure) writeJson(failure, { issue: error.message });
    entry.status = 'failed';
    entry.path = path.relative(video, failure);
    save();
    throw new Error(stage + ' failed: ' + error.message + '\n' + failure +
      '\nWorker/tool log: ' + path.join(attempt, 'worker.log'));
  } finally {
    child = undefined;
    fs.closeSync(log);
    writeJson(path.join(attempt, 'usage.json'), {
      stage, attempt: entry.attempt, status: entry.status, model, reasoningEffort, usage,
      artifact: entry.path, log: path.relative(video, logFile),
    });
    console.log(stage + ' ' + entry.status + ' (attempt ' + entry.attempt + ') · ' +
      formatUsage(usage) + ' · ' + entry.path + ' · log ' + path.relative(video, logFile));
  }
}

async function main() {
  assert([...production, 'status', 'approve', 'publish'].includes(command), 'Unknown command');
  assert(!background || !detached, 'Choose one launch mode');
  assert(!detached || process.connected, 'Detached runs must be launched by the runner');
  const maxOptions = Number([...production, 'approve'].includes(command));
  assert(commandOptions.length <= maxOptions, 'Unexpected command option');
  assert(command !== 'status' || (!background && !detached), 'Status runs in the foreground');
  const video = videoFolder(argument);
  if (background) {
    await launchBackground(video);
    return;
  }
  const file = within(video, 'checkpoint.json');
  const failureFile = within(video, '.attempt/background-failure.json');
  const read = () => fs.existsSync(file) ? json(file) : { stages: {} };
  if (command === 'status') {
    const state = read();
    for (const [stage, entry] of Object.entries(state.stages)) {
      console.log(stage + ' ' + entry.status + (entry.path ? ' ' + entry.path : ''));
    }
    if (fs.existsSync(failureFile)) console.log('Last background run failed. ' + json(failureFile).issue);
    else if (state.gate) {
      const { hook, runtimeMs } = approvalEvent(state.gate, video);
      console.log('Script approval required\nHook: ' + hook + '\nEstimated runtime: ' + (runtimeMs / 1000).toFixed(1) + ' seconds');
    }
    else if (production.every((stage) => state.stages[stage]?.status === 'completed') &&
      fs.existsSync(within(video, finalVideoPath))) console.log(within(video, finalVideoPath));
    showTotals(video);
    return;
  }
  let started = false;
  let event;
  try {
    event = await withLock(video, async () => {
      if (detached) {
        process.send('started');
        process.disconnect();
        started = true;
      }
      try {
        fs.rmSync(failureFile, { force: true });
        const result = await runCommand(video, file, read());
        console.log(JSON.stringify(result));
        return result;
      } catch (error) {
        if (started) {
          const issue = error.message.split('\n')[0].slice(0, 400);
          writeJson(failureFile, { stage: activeStage, issue });
          event = { status: 'failed', stage: activeStage, issue, artifact: path.relative(video, failureFile) };
        }
        throw error;
      }
    });
  } finally {
    if (started && event) notifyChat(video, event);
  }
}

function existing(video, relative) {
  const file = within(video, relative);
  return fs.existsSync(file) ? json(file) : undefined;
}

function instructions(video, file, stage) {
  const absolute = within(video, file);
  if (!fs.existsSync(absolute)) return undefined;
  let matching = false;
  const lines = [];
  for (const line of fs.readFileSync(absolute, 'utf8').split(/\r?\n/)) {
    const heading = line.match(/^##[ \t]+(.+?)\s*#*\s*$/);
    if (heading) {
      if (matching) break;
      matching = heading[1].toLowerCase() === stage;
    } else if (matching) {
      lines.push(line);
    }
  }
  return lines.join('\n').trim() || undefined;
}

function changedIds(before, after) {
  const previous = new Map((before ?? []).map((item) => [item.id, hash(item)]));
  const current = new Map((after ?? []).map((item) => [item.id, hash(item)]));
  return [...new Set([...previous.keys(), ...current.keys()])]
    .filter((id) => previous.get(id) !== current.get(id));
}

function setJob(state, stage, job) {
  const previous = state.stages[stage];
  state.stages[stage] = { status: 'pending', attempt: previous?.attempt, job };
  return state.stages[stage];
}

function complete(entry, stage) {
  entry.status = 'completed';
  entry.path = outputs[stage];
  delete entry.job;
  delete entry.render;
}

function approvedScript(video, state) {
  const script = scriptFor(video);
  assert(!state.stages.scriptor?.job && !state.gate && state.approvedScript === hash(script),
    'Approve the current script first');
  return script;
}

function currentOutput(stage, video, state) {
  if (state.stages[stage]?.job) return false;
  try {
    validate(stage, video);
    return true;
  } catch {
    return false;
  }
}

function scriptHook(script) {
  return script.lines[0]?.text.slice(0, 400) ?? 'Silent short';
}

function approvalEvent(gate, video) {
  const script = gate.hook === undefined ? scriptFor(video) : undefined;
  return { status: 'script_approval', stage: 'scriptor', artifact: 'script.json',
    hook: gate.hook ?? scriptHook(script), runtimeMs: gate.runtimeMs ?? script.estimatedDurationMs };
}

function nextEvent(stage, artifact, next) {
  return { status: next ? 'stage_completed' : 'completed', stage, artifact,
    ...(next ? { next } : {}) };
}

function planAnimator(video, state, sceneIds, instruction) {
  if (!fs.existsSync(within(video, 'animation/render.json')) && state.stages.animator?.status !== 'completed') return;
  const existingJob = state.stages.animator?.job;
  const combined = [...new Set([...(existingJob?.sceneIds ?? []), ...sceneIds])];
  const entry = setJob(state, 'animator', { mode: 'revise',
    instruction: [existingJob?.instruction, instruction].filter(Boolean).join(' '),
    sceneIds: existingJob && !existingJob.sceneIds ? undefined : combined,
  });
  if (entry.job.sceneIds?.length === 0) entry.render = true;
}

function patchedBoard(video, previous, patch, script) {
  assert(Array.isArray(patch.scenes) && patch.scenes.every((scene) => typeof scene?.id === 'string'),
    'Return a scenes array containing the changed scenes');
  const replacements = new Map(patch.scenes.map((scene) => [scene.id, scene]));
  assert(replacements.size === patch.scenes.length, 'Duplicate revised scene IDs');
  const byId = new Map(previous.scenes.map((scene) => [scene.id, scene]));
  for (const [id, scene] of replacements) byId.set(id, scene);
  const order = patch.sceneOrder ?? [...byId.keys()];
  assert(Array.isArray(order) && new Set(order).size === order.length && order.every((id) => byId.has(id)) &&
    [...replacements.keys()].every((id) => order.includes(id)), 'Invalid revised scene order');
  return boardFor(video, script, { ...previous, scriptHash: hash(script), scenes: order.map((id) => byId.get(id)) });
}

function withStageLog(video, stage, work) {
  const attempts = within(video, '.attempt');
  fs.mkdirSync(attempts, { recursive: true });
  const folder = fs.mkdtempSync(path.join(attempts, 'tool-' + stage + '-'));
  const file = path.join(folder, 'tool.log');
  const fd = fs.openSync(file, 'w');
  return Promise.resolve().then(() => work(fd, file)).catch((error) => {
    throw new Error(error.message + '\nTool log: ' + file);
  }).finally(() => {
    child = undefined;
    fs.closeSync(fd);
  });
}

async function generateAudio(video, log, file) {
  const env = { ...process.env };
  const localEnv = within(root, '.env');
  const args = fs.existsSync(localEnv) ? ['--env-file=' + localEnv] : [];
  args.push(within(root, 'workflow/audio.mjs'), video);
  try {
    await runProcess(process.execPath, args, env, log);
  } catch (error) {
    const issue = fs.readFileSync(file, 'utf8').trim().split('\n').at(-1);
    throw new Error(issue || error.message);
  }
  validate('audio', video);
}

async function runStage(video, state, save, stage, mode) {
  assert(!interrupted, 'Interrupted');
  activeStage = stage;
  const script = stage === 'scriptor' ? undefined : approvedScript(video, state);
  if (['audio', 'animator'].includes(stage)) {
    assert(!state.stages.storyboarder?.job, 'Finish the pending storyboarder stage first');
    boardFor(video, script);
  }
  if (stage === 'animator') {
    assert(!state.stages.audio?.job, 'Finish the pending audio stage first');
    validate('audio', video);
  }

  let entry = state.stages[stage];
  if (mode === 'revise') {
    assert(stage !== 'audio', 'Use audio create to sync recordings');
    const instruction = instructions(video, 'revise.md', stage);
    assert(instruction, 'Add a ## ' + stage + ' section with instructions in revise.md');
    const artifact = stage === 'animator' ? 'animation/render.json' : outputs[stage];
    assert(fs.existsSync(within(video, artifact)), 'Create the ' + stage + ' artifact first');
    const planned = entry?.job;
    entry = setJob(state, stage, { mode,
      instruction: [planned?.instruction, planned?.sceneIds?.length &&
        'Also apply the pending upstream changes to scenes ' + planned.sceneIds.join(', ') + '.', instruction]
        .filter(Boolean).join(' '),
      lineIds: planned?.lineIds,
    });
    save();
  } else if (!entry?.job && !currentOutput(stage, video, state)) {
    const hasBoard = stage === 'storyboarder' && fs.existsSync(within(video, 'storyboard.json'));
    const hasAnimation = stage === 'animator' && fs.existsSync(within(video, 'animation/render.json'));
    const job = hasBoard || hasAnimation
      ? { mode: 'revise', instruction: 'Update existing work to match the current upstream artifacts.' }
      : { mode: 'create', instruction: stage === 'audio' ? undefined : instructions(video, 'brief.md', stage) };
    if (hasAnimation && legacyRenderMatches(video)) {
      await refreshLegacyExport(video);
    } else {
      entry = setJob(state, stage, job);
      save();
    }
  }

  if (entry?.job) {
    if (stage === 'audio') {
      const before = existing(video, 'audio/timeline.json');
      entry.status = 'in_progress';
      entry.attempt = (entry.attempt ?? 0) + 1;
      save();
      try {
        await withStageLog(video, stage, (log, file) => generateAudio(video, log, file));
        const after = existing(video, 'audio/timeline.json');
        const scenes = changedIds(before?.scenes, after.scenes);
        if (scenes.length) planAnimator(video, state, scenes, 'Update animation for the changed audio or timing.');
        complete(entry, stage);
        save();
      } catch (error) {
        entry.status = 'failed';
        save();
        throw error;
      }
    } else if (stage === 'animator' && entry.render) {
      try {
        await withStageLog(video, stage, (log) => runRender(video, log));
        validate(stage, video);
        complete(entry, stage);
        save();
      } catch (error) {
        entry.status = 'failed';
        save();
        throw error;
      }
    } else {
      const previous = stage === 'animator' ? undefined : existing(video, outputs[stage]);
      const accept = async (output, log) => {
        if (stage === 'scriptor') {
          const updated = scriptFor(video, json(within(video, output)));
          writeJson(within(video, outputs[stage]), updated);
          if (state.approvedScript !== hash(updated)) {
            state.gate = { kind: 'script', hash: hash(updated), hook: scriptHook(updated),
              runtimeMs: updated.estimatedDurationMs };
            const board = existing(video, 'storyboard.json');
            if (board && board.scriptHash !== hash(updated)) {
              const speech = ({ id, speakerId, text }) => ({ id, speakerId, text });
              const lineIds = changedIds(previous?.lines.map(speech), updated.lines.map(speech));
              const changedCast = changedIds(previous?.cast, updated.cast).length > 0;
              const sceneIds = board.scenes.filter((scene) => changedCast || previous?.format !== updated.format ||
                scene.shots.some((shot) => shot.lines.some(({ lineId }) => lineIds.includes(lineId))))
                .map(({ id }) => id);
              setJob(state, 'storyboarder', { mode: 'revise', lineIds, sceneIds,
                instruction: 'Bring the existing board into line with the approved script. Preserve unaffected scenes and shots.' });
              if (sceneIds.length) planAnimator(video, state, sceneIds, 'Reflect the approved script changes.');
            }
          } else {
            delete state.gate;
          }
        } else if (stage === 'storyboarder') {
          const candidate = json(within(video, output));
          const updated = entry.job.mode === 'create' ? boardFor(video, script, candidate) :
            patchedBoard(video, previous, candidate, script);
          writeJson(within(video, outputs[stage]), updated);
          if (!previous || hash(previous) !== hash(updated)) {
            if (!state.stages.audio?.job && !currentOutput('audio', video, state)) {
              setJob(state, 'audio', { mode: 'create' });
            }
            const changed = new Set(changedIds(previous?.scenes, updated.scenes));
            const scenes = updated.scenes.filter(({ id }) => changed.has(id)).map(({ id }) => id);
            planAnimator(video, state, scenes, 'Implement the changed storyboard scenes.');
          }
        } else {
          entry.render = true;
          save();
          await runRender(video, log);
          validate(stage, video);
        }
        complete(entry, stage);
        save();
      };
      const work = () => dispatch(stage, video, entry, save, accept);
      if (stage === 'scriptor') await withLock(storyFolder(video), work);
      else await work();
    }
  } else if (entry?.status !== 'completed') {
    entry = state.stages[stage] = { attempt: entry?.attempt };
    complete(entry, stage);
    save();
  }

  if (stage === 'scriptor') {
    const current = scriptFor(video);
    if (state.approvedScript !== hash(current)) {
      state.gate = { kind: 'script', hash: hash(current), hook: scriptHook(current),
        runtimeMs: current.estimatedDurationMs };
      save();
      return approvalEvent(state.gate, video);
    }
  }
  const next = production.slice(production.indexOf(stage) + 1)
    .find((candidate) => !currentOutput(candidate, video, state));
  return nextEvent(stage, next ? outputs[stage] : finalVideoPath, next);
}

async function runCommand(video, file, state) {
  const save = () => writeJson(file, state);
  if (command === 'publish') {
    const thumbnail = 'publish/thumbnail.png';
    const entry = setJob(state, 'publisher', { mode: 'create', instruction: instructions(video, 'brief.md', 'publisher') });
    await dispatch('publisher', video, entry, save, async (_output, log) => {
      validate('publisher', video);
      await runRender(video, log, true);
      const image = fs.statSync(within(video, thumbnail), { throwIfNoEntry: false });
      assert(image?.isFile() && image.size > 0, 'Missing rendered thumbnail');
      complete(entry, 'publisher');
      save();
    });
    return { status: 'package_ready', stage: 'publisher', artifact: outputs.publisher, thumbnail };
  }
  if (command === 'approve') {
    assert(option === '--script' && state.gate?.kind === 'script' && !state.stages.scriptor?.job,
      'No completed script is awaiting approval');
    assert(hash(scriptFor(video)) === state.gate.hash, 'Script changed after review. Run scriptor create to review it again.');
    state.approvedScript = state.gate.hash;
    delete state.gate;
    save();
    const next = production.slice(1).find((stage) => !currentOutput(stage, video, state));
    return nextEvent('scriptor', next ? 'script.json' : finalVideoPath, next);
  }
  const mode = option ?? 'create';
  assert(['create', 'revise'].includes(mode), 'Use create or revise');
  return runStage(video, state, save, command, mode);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = interrupted ? 130 : 1;
});
