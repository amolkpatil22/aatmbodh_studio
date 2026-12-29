import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import {
  extractSlugFromFolder,
  getLatestVersion,
  parseArgs,
  readJson,
  resolveEpisodeDir,
} from './lib/utils';

const MIME_MAP: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
};

/**
 * Uploads approved episode artifacts to Google Drive ONLY (existing Aatmbodh Studio folder).
 * Creates/reuses subfolder named `<timestamp>_<storyname>` and uploads latest `_vN` files
 * without deleting older versions.
 * NEVER uploads to YouTube or Instagram.
 */
async function main() {
  const args = parseArgs();
  if (!args.episode || typeof args.episode !== 'string') {
    throw new Error('Usage: npm run drive:upload -- --episode <folder> [--version <N>]');
  }

  const parentFolderId = process.env.GDRIVE_FOLDER_ID?.trim();
  if (!parentFolderId) throw new Error('GDRIVE_FOLDER_ID is missing in .env');

  const clientPath = path.resolve(
    process.cwd(),
    process.env.GDRIVE_OAUTH_CLIENT_PATH || 'credentials/gdrive-oauth-client.json',
  );
  const tokenPath = path.resolve(
    process.cwd(),
    process.env.GDRIVE_OAUTH_TOKEN_PATH || 'credentials/gdrive-token.json',
  );
  if (!fs.existsSync(clientPath) || !fs.existsSync(tokenPath)) {
    throw new Error('Google Drive OAuth credentials/token missing. Run `npm run drive:auth` first.');
  }

  const episodeDir = resolveEpisodeDir(args.episode);
  const folderName = path.basename(episodeDir);
  const slug = extractSlugFromFolder(folderName);
  const version = args.version
    ? Number(args.version)
    : getLatestVersion(path.join(episodeDir, 'renders'), undefined, '.mp4');
  if (!version) throw new Error('No rendered _vN.mp4 found.');

  // Enforce QA PASS gate before uploading
  const qaPath = path.join(episodeDir, 'qa', `report_v${version}.json`);
  if (!fs.existsSync(qaPath)) {
    throw new Error(`QA report missing (${qaPath}). Run \`npm run qa:episode\` first.`);
  }
  const qa = readJson<{ verdict: string }>(qaPath);
  if (qa.verdict !== 'PASS') {
    throw new Error(`Refusing to upload: QA verdict for v${version} is ${qa.verdict}.`);
  }

  const filesToUpload = [
    path.join(episodeDir, 'renders', `${slug}_v${version}.mp4`),
    path.join(episodeDir, 'thumbnails', `thumb_v${version}.png`),
    path.join(episodeDir, 'thumbnails', `grid_preview_v${version}.png`),
    path.join(episodeDir, 'metadata', `youtube_v${version}.txt`),
    path.join(episodeDir, 'metadata', `instagram_v${version}.txt`),
    path.join(episodeDir, 'sources_v' + version + '.md'),
  ].filter((p) => fs.existsSync(p));

  const rawClient = readJson<{
    installed?: { client_id: string; client_secret: string; redirect_uris: string[] };
    web?: { client_id: string; client_secret: string; redirect_uris: string[] };
  }>(clientPath);
  const cfg = rawClient.installed ?? rawClient.web;
  if (!cfg) throw new Error('Invalid OAuth client JSON.');
  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, cfg.redirect_uris[0]);
  oauth2.setCredentials(readJson(tokenPath));

  const drive = google.drive({ version: 'v3', auth: oauth2 });

  // Find or create `<timestamp>_<storyname>` subfolder inside existing Aatmbodh Studio folder
  const safeName = folderName.replace(/'/g, "\\'");
  const existing = await drive.files.list({
    q: `'${parentFolderId}' in parents and name='${safeName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: 'files(id, name, webViewLink)',
  });

  let targetFolderId = existing.data.files?.[0]?.id;
  let targetFolderLink = existing.data.files?.[0]?.webViewLink;

  if (!targetFolderId) {
    const created = await drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentFolderId],
      },
      fields: 'id, webViewLink',
    });
    targetFolderId = created.data.id ?? undefined;
    targetFolderLink = created.data.webViewLink ?? undefined;
  }

  if (!targetFolderId) throw new Error('Failed to create/find Drive subfolder.');

  console.log(`Uploading v${version} artifacts to Drive folder: ${folderName}`);
  const existingFiles = await drive.files.list({
    q: `'${targetFolderId}' in parents and trashed=false`,
    fields: 'files(id, name)',
  });
  const existingNames = new Set((existingFiles.data.files ?? []).map((f) => f.name));

  for (const filePath of filesToUpload) {
    const name = path.basename(filePath);
    if (existingNames.has(name)) {
      console.log(`  [SKIP] Already on Drive (won't duplicate/overwrite): ${name}`);
      continue;
    }
    const mimeType = MIME_MAP[path.extname(filePath)] ?? 'application/octet-stream';
    await drive.files.create({
      requestBody: { name, parents: [targetFolderId] },
      media: { mimeType, body: fs.createReadStream(filePath) },
      fields: 'id, name',
    });
    console.log(`  [UPLOADED] ${name}`);
  }

  console.log(`\nDrive Upload Complete! Review folder: ${targetFolderLink ?? targetFolderId}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
