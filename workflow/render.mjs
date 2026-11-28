import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {audioFor, boardFor, captionThemeFor, finalVideoPath, scriptFor} from './contracts.mjs';
import {assert, fileHash, hash, json, root, storyFolder, videoFolder, within, writeJson} from './files.mjs';

const fps = 30;
const [argument, mode] = process.argv.slice(2);

function tree(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const target = within(folder, entry.name);
      if (entry.isDirectory()) return tree(target).map(([name, digest]) => [entry.name + '/' + name, digest]);
      assert(entry.isFile(), 'Unsupported asset ' + target);
      return [[entry.name, fileHash(target)]];
    });
}

function runFfmpeg(args) {
  const process = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args],
    {encoding: 'utf8'});
  assert(process.status === 0, 'ffmpeg failed: ' + (process.stderr || process.error?.message));
}

async function withBrowser(render) {
  const browserExecutable = process.env.ANIMATOR_BROWSER_EXECUTABLE || undefined;
  if (browserExecutable) {
    const executablePath = fs.realpathSync(browserExecutable);
    assert(!/(?:^|\/)Google Chrome(?: (?:Beta|Dev|Canary))?\.app\//i.test(executablePath),
      'ANIMATOR_BROWSER_EXECUTABLE must point to a dedicated render browser. Unset it to use Remotion’s Chrome Headless Shell.');
  }
  const browser = await openBrowser('chrome', {
    chromeMode: 'headless-shell',
    browserExecutable,
  });
  try {
    return await render(browser);
  } finally {
    await browser.close({silent: true});
  }
}

async function prepare(video, work, source, clips = [], useVideoAssets = true) {
  const publicDir = path.join(work, 'public');
  fs.mkdirSync(publicDir);
  const assetFolders = [[within(storyFolder(video), 'assets'), 'assets']];
  if (useVideoAssets) assetFolders.push([within(video, 'animation/assets'), 'video-assets']);
  else assetFolders.push([within(video, 'publish/assets'), 'thumbnail-assets']);
  for (const [from, name] of assetFolders) {
    if (fs.existsSync(from)) {
      tree(from);
      fs.cpSync(from, path.join(publicDir, name), {recursive: true});
    }
  }
  for (const clip of new Set(clips)) {
    const destination = within(publicDir, clip);
    fs.mkdirSync(path.dirname(destination), {recursive: true});
    fs.copyFileSync(within(video, clip), destination);
  }
  const entryPoint = path.join(work, 'entry.tsx');
  fs.writeFileSync(entryPoint, source);
  return bundle({entryPoint, publicDir, outDir: path.join(work, 'bundle'), onProgress: () => {}});
}

async function thumbnail(video, work) {
  const sourceFile = within(video, 'publish/Thumbnail.tsx');
  const {width, height} = json(within(video, 'publish/thumbnail.json'));
  assert(Number.isInteger(width) && Number.isInteger(height) &&
    width > 0 && height > 0 && width <= 4096 && height <= 4096, 'Invalid thumbnail size');
  const serveUrl = await prepare(video, work, `
    import React from 'react';
    import {registerRoot, Still} from 'remotion';
    import Thumbnail from ${JSON.stringify(sourceFile)};
    registerRoot(() => <Still id="Thumbnail" component={Thumbnail} width={${width}} height={${height}} />);
  `, [], false);
  const output = path.join(work, 'thumbnail.png');
  await withBrowser(async (puppeteerInstance) => {
    const composition = await selectComposition({serveUrl, id: 'Thumbnail', puppeteerInstance});
    await renderStill({serveUrl, composition, output, imageFormat: 'png', puppeteerInstance});
  });
  fs.renameSync(output, within(video, 'publish/thumbnail.png'));
}

function joinScenes(rendered, scenes, work, output) {
  const final = path.join(work, 'video.mp4');
  // Cut each decoded audio track to the exact sample duration of its video frames.
  // Joining these PCM tracks keeps encoder padding from accumulating between scenes.
  const videoList = path.join(rendered, 'concat-video.txt');
  const audioList = path.join(work, 'concat-audio.txt');
  const videoEntries = [];
  const audioEntries = [];
  for (const scene of scenes) {
    const file = scene.id + '.mp4';
    const wav = scene.id + '.wav';
    const samples = scene.frames * 48000 / fps;
    runFfmpeg(['-i', path.join(rendered, file), '-vn', '-af',
      'aresample=48000,apad,atrim=end_sample=' + samples, '-ac', '2', path.join(work, wav)]);
    videoEntries.push("file '" + file + "'\nduration " + (scene.frames / fps).toFixed(9));
    audioEntries.push("file '" + wav + "'");
  }
  try {
    fs.writeFileSync(videoList, videoEntries.join('\n') + '\n');
    fs.writeFileSync(audioList, audioEntries.join('\n') + '\n');
    runFfmpeg(['-f', 'concat', '-i', videoList, '-f', 'concat', '-i', audioList,
      '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac',
      '-movflags', '+faststart', final]);
  } finally {
    fs.rmSync(videoList, {force: true});
  }
  fs.mkdirSync(path.dirname(output), {recursive: true});
  fs.renameSync(final, output);
}

async function videoRender(video, work) {
  const script = scriptFor(video);
  const {scenes: timedScenes} = audioFor(video);
  const board = boardFor(video, script);
  const captionTheme = captionThemeFor(video);
  const captionOptionsFile = within(video, 'animation/captions.json');
  const captionOptions = fs.existsSync(captionOptionsFile) ? json(captionOptionsFile) : {};
  const [width, height] = script.format === 'short' ? [1080, 1920] : [1920, 1080];
  const rendered = within(video, 'animation/rendered');
  fs.mkdirSync(rendered, {recursive: true});

  const shared = hash([
    tree(within(storyFolder(video), 'assets')),
    tree(within(video, 'animation/assets')),
    tree(within(video, 'animation/shared')),
    tree(within(root, 'remotion')),
    fileHash(fileURLToPath(import.meta.url)), width, height, fps,
  ]);
  const scenes = timedScenes.map((scene) => {
    const input = {
      shots: scene.shots,
      clips: scene.clips,
    };
    const file = within(video, 'animation/scenes/' + scene.id + '.tsx');
    const frames = Math.ceil(scene.durationMs * fps / 1000);
    return {...input, id: scene.id, file, frames,
      hash: hash([shared, frames, input, captionOptions, fileHash(file), board.scenes.find((entry) => entry.id === scene.id)])};
  });
  const manifest = within(video, 'animation/render.json');
  const previous = fs.existsSync(manifest) ? json(manifest) : null;
  const pending = scenes.filter((scene) => {
    const cached = path.join(rendered, scene.id + '.mp4');
    const stamp = path.join(rendered, scene.id + '.json');
    return !fs.existsSync(cached) || !fs.existsSync(stamp) ||
      json(stamp).hash !== scene.hash || fileHash(cached) !== json(stamp).fileHash;
  });
  if (pending.length) {
    const imports = pending.map((scene, index) =>
      'import Art' + index + ', {anchors as anchors' + index + '} from ' + JSON.stringify(scene.file) + ';');
    const compositions = pending.map((scene, index) => `
      <Composition id="Scene-${index}"
        component={() => <Scene Art={Art${index}} anchors={anchors${index}}
          shots={${JSON.stringify(scene.shots)}} clips={${JSON.stringify(scene.clips)}}
          captionTheme={${JSON.stringify(captionTheme)}} captionOptions={${JSON.stringify(captionOptions)}} />}
        fps={${fps}} width={${width}} height={${height}} durationInFrames={${scene.frames}} />
    `);
    const serveUrl = await prepare(video, work, `
      import React from 'react';
      import {Composition, registerRoot} from 'remotion';
      import {Scene} from ${JSON.stringify(within(root, 'remotion/Scene.tsx'))};
      ${imports.join('\n')}
      registerRoot(() => <>${compositions.join('\n')}</>);
    `, pending.flatMap((scene) => scene.clips.map((clip) => clip.file)));
    await withBrowser(async (puppeteerInstance) => {
      for (const [index, scene] of pending.entries()) {
        console.log('Rendering ' + scene.id);
        const composition = await selectComposition({serveUrl, id: 'Scene-' + index, puppeteerInstance});
        const outputLocation = path.join(work, scene.id + '.mp4');
        await renderMedia({serveUrl, composition, outputLocation, codec: 'h264', audioCodec: 'aac',
          enforceAudioTrack: true, concurrency: 2, puppeteerInstance});
        fs.renameSync(outputLocation, path.join(rendered, scene.id + '.mp4'));
        writeJson(path.join(rendered, scene.id + '.json'), {hash: scene.hash,
          fileHash: fileHash(path.join(rendered, scene.id + '.mp4'))});
      }
    });
  }
  const sequence = scenes.map((scene) => ({id: scene.id, hash: scene.hash, frames: scene.frames,
    file: 'animation/rendered/' + scene.id + '.mp4'}));
  const absolute = within(video, finalVideoPath);
  if (pending.length || !fs.existsSync(absolute) || previous?.sequenceHash !== hash(sequence) ||
      previous.outputHash !== fileHash(absolute)) {
    joinScenes(rendered, scenes, work, absolute);
  }
  writeJson(manifest, {fps, width, height, video: finalVideoPath, sequenceHash: hash(sequence),
    inputHash: hash({scenes: timedScenes, board, captionTheme}),
    outputHash: fileHash(absolute), scenes: sequence});
}

async function main() {
  assert(!mode || mode === '--thumbnail', 'Unknown render option');
  const video = videoFolder(argument);
  const attempts = within(video, '.attempt');
  fs.mkdirSync(attempts, {recursive: true});
  const work = fs.mkdtempSync(path.join(attempts, 'render-'));
  try {
    if (mode === '--thumbnail') await thumbnail(video, work);
    else await videoRender(video, work);
  } finally {
    fs.rmSync(work, {recursive: true, force: true});
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
