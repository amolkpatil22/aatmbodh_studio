import fs from 'node:fs';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createInterface} from 'node:readline';
import {assert, hash, json, root, storyFolder, videoFolder, within, writeJson} from './files.mjs';
import {finalVideoPath, legacyRenderMatches, outputs, production, validate} from './contracts.mjs';

const [command, argument, ...flags] = process.argv.slice(2);
const background = flags.includes('--background');
const detached = flags.includes('--detached-run');
const commandOptions = flags.filter((flag) => !['--background', '--detached-run'].includes(flag));
const [option] = commandOptions;
let child;
let interrupted = false;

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
  fs.mkdirSync(attempts, {recursive: true});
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

function notifyChat(video, {status, artifact}) {
  const thread = chatThread();
  if (!thread) {
    console.log('No Codex thread for notification. The result is available via status.');
    return;
  }
  const message = 'Animator V2 runner event\n' + JSON.stringify({
    status, video: path.relative(root, video), path: path.relative(root, within(video, artifact)),
  });
  const env = {...process.env};
  delete env.ELEVENLABS_API_KEY;
  const result = spawnSync('codex', ['queue', '-C', root, '--thread', thread,
    '--message', message, '--resume'], {cwd: root, env, stdio: 'inherit', timeout: 15000});
  if (result.error || result.status !== 0) {
    console.error('Could not queue the chat notification. The result is available via status.');
  }
}

function runResult(state) {
  if (state.gate?.kind === 'script') return {status: 'script_approval', artifact: 'script.json'};
  if (state.gate?.kind === 'repair') return {status: 'repair_approval', artifact: state.gate.path};
  return {status: 'completed', artifact: finalVideoPath};
}

function priorArtifact(stage, video) {
  const index = production.indexOf(stage);
  return index > 0 ? within(video, outputs[production[index - 1]]) : undefined;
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
  const {input_tokens, cached_input_tokens, output_tokens} = event.usage ?? {};
  if (![input_tokens, output_tokens].every((count) => Number.isSafeInteger(count) && count >= 0)) {
    return null;
  }
  const cached = Number.isSafeInteger(cached_input_tokens) && cached_input_tokens >= 0 &&
    cached_input_tokens <= input_tokens ? cached_input_tokens : null;
  return {input: input_tokens, cached, output: output_tokens};
}

function formatUsage(usage) {
  if (!usage) return 'token usage unavailable';
  const cached = usage.cached === null ? '' : ' (' + usage.cached + ' cached)';
  return usage.input + ' input tokens' + cached + ', ' + usage.output + ' output tokens';
}

function showTotals(video) {
  const attempts = within(video, '.attempt');
  if (!fs.existsSync(attempts)) return;
  const totals = {input: 0, cached: 0, output: 0};
  let counted = 0;
  let missing = 0;
  for (const entry of fs.readdirSync(attempts, {withFileTypes: true})) {
    if (!entry.isDirectory()) continue;
    const [stage] = entry.name.split('-');
    if (!Object.hasOwn(outputs, stage)) continue;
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
    child = spawn(executable, args, {cwd: root, env, stdio: ['ignore', onEvent ? 'pipe' : log, log]});
    if (onEvent) {
      const events = createInterface({input: child.stdout, crlfDelay: Infinity});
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

function runRender(video, log, thumbnail = false) {
  const args = [within(root, 'workflow/render.mjs'), video];
  if (thumbnail) args.push('--thumbnail');
  const env = {...process.env};
  delete env.ELEVENLABS_API_KEY;
  return runProcess(process.execPath, args, env, log);
}

async function refreshLegacyExport(video) {
  const attempts = within(video, '.attempt');
  fs.mkdirSync(attempts, {recursive: true});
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

async function dispatch(stage, video, checkpoint, save) {
  const {model, reasoningEffort} = agentSettings(stage);
  const id = randomUUID();
  const attempt = within(video, '.attempt/' + stage + '-' + id);
  fs.mkdirSync(attempt, {recursive: true});
  const result = path.join(attempt, 'result.json');
  const failure = path.join(attempt, 'failure.json');
  const output = outputs[stage];
  const previous = priorArtifact(stage, video);
  const repair = checkpoint.repair;
  const revisionBrief = repair?.brief && ['animator', 'qa'].includes(stage)
    ? within(video, repair.brief) : undefined;
  const repairPath = repair && (repair.stage === stage || (stage === 'qa' && !revisionBrief))
    ? within(video, repair.path) : undefined;
  const prompt = fs.readFileSync(within(root, 'agents/' + stage + '.md'), 'utf8') +
    '\nVideo folder: ' + video + '\nExpected output relative to video folder: ' + output +
    (previous ? '\nUpstream artifact: ' + previous : '') +
    (repairPath ? (repair.path === 'brief.md' ? '\nApproved revision brief: ' :
      '\nApproved repair report: ') + repairPath : '') +
    (revisionBrief ? '\nApproved revision brief: ' + revisionBrief : '') +
    '\nIf blocked, write a short report at ' + failure +
    ' and return its path relative to the video folder with status failed.';

  const entry = checkpoint.stages[stage] ?? {};
  entry.status = 'in_progress';
  entry.attempt = (entry.attempt ?? 0) + 1;
  delete entry.path;
  checkpoint.stages[stage] = entry;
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
      '-c', 'approval_policy="never"', '-c',
      'web_search="' + (stage === 'publisher' ? 'live' : 'disabled') + '"',
      '--output-schema', within(root, 'workflow/result.schema.json'),
      '--output-last-message', result, prompt,
    ];
    if (stage === 'audio') {
      args.splice(4, 0, '-c', 'sandbox_workspace_write.network_access=true',
        '-c', 'shell_environment_policy.ignore_default_excludes=true',
        '-c', 'shell_environment_policy.include_only=["PATH","HOME","TMPDIR","TMP","TEMP","LANG","LC_*","TERM","ELEVENLABS_API_KEY"]');
    }
    const env = {...process.env};
    delete env.CODEX_THREAD_ID;
    if (stage !== 'audio') delete env.ELEVENLABS_API_KEY;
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
    if (stage === 'animator' || stage === 'publisher') {
      await runRender(video, log, stage === 'publisher');
    }
    const artifact = validate(stage, video);
    entry.status = 'completed';
    entry.path = output;
    save();
    return artifact;
  } catch (error) {
    if (!reportedFailure) writeJson(failure, {issue: error.message});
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

function resetFrom(checkpoint, stage) {
  for (const name of production.slice(production.indexOf(stage))) {
    const entry = checkpoint.stages[name];
    if (entry) checkpoint.stages[name] = {status: 'pending', attempt: entry.attempt};
  }
  delete checkpoint.gate;
}

function showGate(video, gate) {
  if (gate.kind === 'script') {
    const script = validate('scriptor', video);
    console.log(
      'Script approval required\nHook: ' + script.hook +
      '\nEstimated runtime: ' + (script.estimatedDurationMs / 1000).toFixed(1) + ' seconds\n' +
      within(video, 'script.json'),
    );
    console.log('Approve with npm run approve -- ' + JSON.stringify(path.relative(root, video)) +
      ' --script');
    return;
  }
  const report = json(within(video, gate.path));
  const stage = gate.stage ?? 'stage undetermined';
  const where = [report.sceneId, report.lineId,
    report.timeMs == null ? null : report.timeMs + ' ms'].filter(Boolean).join(', ');
  console.log('Repair approval required\n' + stage + (where ? ' (' + where + ')' : '') +
    '\n' + report.issue + '\n' + within(video, gate.path));
  console.log('Approve with npm run approve -- ' + JSON.stringify(path.relative(root, video)) +
    ' --repair' + (gate.stage ? '' : '=STAGE'));
}

async function produce(video, state, save) {
  if (state.gate) {
    showGate(video, state.gate);
    return;
  }
  for (const stage of production) {
    assert(!interrupted, 'Interrupted');
    const completed = state.stages[stage]?.status === 'completed';
    const directlyRepairing = state.repair?.stage === stage;
    let artifact;
    let refreshExport = false;
    if (completed || (stage === 'audio' && !directlyRepairing)) {
      try {
        refreshExport = stage === 'animator' && legacyRenderMatches(video);
        if (!refreshExport) artifact = validate(stage, video);
      } catch {
        if (completed) resetFrom(state, stage);
      }
    }
    if (refreshExport) {
      resetFrom(state, 'qa');
      save();
      artifact = await refreshLegacyExport(video);
    }
    if (stage === 'scriptor' && artifact && state.approvedScript !== hash(artifact)) {
      resetFrom(state, stage);
      state.stages.scriptor = {status: 'completed', path: outputs.scriptor,
        attempt: state.stages.scriptor?.attempt};
    }
    if (!artifact) {
      const work = () => dispatch(stage, video, state, save);
      artifact = stage === 'scriptor' ? await withLock(storyFolder(video), work) : await work();
    } else if (!completed) {
      state.stages[stage] = {status: 'completed', path: outputs[stage],
        attempt: state.stages[stage]?.attempt ?? 0};
      save();
    }

    if (stage === 'scriptor' && state.approvedScript !== hash(artifact)) {
      state.gate = {kind: 'script', hash: hash(artifact)};
      save();
      showGate(video, state.gate);
      return;
    }
    if (stage === 'qa' && artifact.verdict === 'failed') {
      const report = '.attempt/qa-repair-' + randomUUID() + '.json';
      writeJson(within(video, report), artifact);
      state.gate = {kind: 'repair', stage: artifact.repairStage, path: report, hash: hash(artifact)};
      delete state.repair;
      save();
      showGate(video, state.gate);
      return;
    }
  }
  delete state.repair;
  save();
  console.log(within(video, finalVideoPath));
}

async function main() {
  assert(['produce', 'status', 'approve', 'revise', 'publish'].includes(command), 'Unknown command');
  assert(!background || !detached, 'Choose one launch mode');
  assert(!detached || process.connected, 'Detached runs must be launched by the runner');
  assert(commandOptions.length <= Number(command === 'approve' || command === 'revise'),
    'Unexpected command option');
  assert(command !== 'status' || (!background && !detached), 'Status runs in the foreground');
  const video = videoFolder(argument);
  if (background) {
    await launchBackground(video);
    return;
  }
  const file = within(video, 'checkpoint.json');
  const failureFile = within(video, '.attempt/background-failure.json');
  const read = () => fs.existsSync(file) ? json(file) : {stages: {}};
  if (command === 'status') {
    const state = read();
    for (const [stage, entry] of Object.entries(state.stages)) {
      console.log(stage + ' ' + entry.status + (entry.path ? ' ' + entry.path : ''));
    }
    if (state.gate) showGate(video, state.gate);
    else if (fs.existsSync(failureFile)) console.log('Last background run failed. ' + json(failureFile).issue);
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
        fs.rmSync(failureFile, {force: true});
        return await runCommand(video, file, read());
      } catch (error) {
        if (started) {
          const issue = error.message.split('\n')[0].slice(0, 400);
          writeJson(failureFile, {issue});
          event = {status: 'failed', artifact: path.relative(video, failureFile)};
        }
        throw error;
      }
    });
  } finally {
    if (started && event) notifyChat(video, event);
    showTotals(video);
  }
}

async function runCommand(video, file, state) {
  const save = () => writeJson(file, state);
  if (command === 'publish') {
    await dispatch('publisher', video, state, save);
    console.log(within(video, 'publish'));
    return {status: 'package_ready', artifact: 'publish'};
  }
  if (command === 'revise') {
    if (option === '--hook-audio') {
      assert(state.gate?.kind !== 'script' &&
        ['scriptor', 'storyboarder', 'audio'].every((stage) => state.stages[stage]?.status === 'completed'),
        'Hook revision requires approved script, storyboard, and audio');
      assert(fs.existsSync(within(video, 'brief.md')), 'Write the revision in brief.md');
      const script = validate('scriptor', video);
      assert(state.approvedScript === hash(script), 'Hook revision requires an approved script');
      const line = script.lines[0];
      const report = '.attempt/hook-revision-' + randomUUID() + '.json';
      writeJson(within(video, report), {
        lineId: line.id,
        performance: '[angry, high-pitched, urgent, exclamatory] ' +
          line.text.replace(/\.$/, '!'),
        issue: 'Rerecord the opening hook with the supplied performance and check its delivery.',
      });
      resetFrom(state, 'audio');
      state.repair = {stage: 'audio', path: report, brief: 'brief.md'};
    } else if (option === '--animator') {
      assert((!state.gate || state.gate.kind === 'repair') &&
        production.every((stage) => state.stages[stage]?.status === 'completed'),
        'Animator revision requires completed stages and an approved script');
      assert(fs.existsSync(within(video, 'brief.md')), 'Write the animator revision in brief.md');
      resetFrom(state, 'animator');
      state.repair = {stage: 'animator', path: 'brief.md'};
    } else {
      assert(!option, 'Unexpected revision option');
      assert(state.gate?.kind === 'script', 'Revise is available during script review');
      resetFrom(state, 'scriptor');
      delete state.approvedScript;
    }
    save();
  }
  if (command === 'approve') {
    const gate = state.gate;
    assert(gate, 'No approval is pending');
    if (gate.kind === 'script') {
      assert(option === '--script', 'Use --script to approve the script');
      assert(hash(validate('scriptor', video)) === gate.hash,
        'Script changed after review. Run produce to review it again.');
      state.approvedScript = gate.hash;
      delete state.gate;
    } else {
      const override = option?.match(/^--repair=(\w+)$/)?.[1];
      const stage = gate.stage ?? override;
      assert((option === '--repair' && gate.stage) || (!gate.stage && override),
        gate.stage ? 'Use --repair to approve the repair' : 'Specify --repair=STAGE');
      assert(production.slice(0, -1).includes(stage), 'Unknown repair stage');
      const report = json(within(video, gate.path));
      assert(hash(report) === gate.hash, 'Reviewed QA report changed');
      resetFrom(state, stage);
      state.repair = {stage, path: gate.path};
    }
    save();
  } else if (state.gate?.kind === 'script') {
    const reviewed = hash(validate('scriptor', video));
    if (reviewed !== state.gate.hash) {
      state.gate.hash = reviewed;
      save();
    }
  }
  await produce(video, state, save);
  return runResult(state);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = interrupted ? 130 : 1;
});
