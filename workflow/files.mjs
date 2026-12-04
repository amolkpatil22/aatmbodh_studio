import fs from 'node:fs';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function fileHash(file) {
  const digest = createHash('sha256');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  const fd = fs.openSync(file, 'r');
  try {
    let bytes;
    while ((bytes = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
      digest.update(buffer.subarray(0, bytes));
    }
    return digest.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n');
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, {force: true});
  }
}

export function within(base, relative) {
  assert(typeof relative === 'string' && relative.length && !path.isAbsolute(relative),
    'Expected a relative path');
  const target = path.resolve(base, relative);
  assert(target.startsWith(path.resolve(base) + path.sep), 'Path escapes its folder');
  for (let entry = target; entry !== path.resolve(base); entry = path.dirname(entry)) {
    const stat = fs.lstatSync(entry, {throwIfNoEntry: false});
    assert(!stat?.isSymbolicLink(), 'Symbolic links are unsupported in production paths');
  }
  return target;
}

export function videoFolder(argument) {
  const expected = 'Supply playlists/<playlist>/<story>/ followed by short, video, or videos/<name>';
  assert(argument, expected);
  const relative = path.relative(root, path.resolve(argument));
  assert(/^playlists\/[^/]+\/[^/]+\/(?:short|video|videos\/[^/]+)$/.test(relative), expected);
  const video = within(root, relative);
  assert(fs.statSync(video, {throwIfNoEntry: false})?.isDirectory(), 'Video folder does not exist');
  return video;
}

export function folderFormat(video) {
  const parts = path.relative(root, video).split(path.sep);
  if (parts.length !== 4) return undefined;
  if (parts[3] === 'short') return 'short';
  if (parts[3] === 'video') return 'long';
}

export function storyFolder(video) {
  return folderFormat(video) ? path.dirname(video) : path.dirname(path.dirname(video));
}

export const id = (value) => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9_-]*$/.test(value);
export const text = (value) => typeof value === 'string' && value.trim().length > 0;
export const ms = (value) => Number.isInteger(value) && value >= 0;
