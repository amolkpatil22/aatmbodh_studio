import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { google } from 'googleapis';
import { ROOT_DIR, readJson, writeJson } from './lib/utils';

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

/**
 * One-time OAuth2 setup for personal Google Drive uploads (saves gitignored token JSON).
 */
async function main() {
  const clientPath = path.resolve(
    ROOT_DIR,
    process.env.GDRIVE_OAUTH_CLIENT_PATH || 'credentials/gdrive-oauth-client.json',
  );
  const tokenPath = path.resolve(
    ROOT_DIR,
    process.env.GDRIVE_OAUTH_TOKEN_PATH || 'credentials/gdrive-token.json',
  );

  if (!fs.existsSync(clientPath)) {
    throw new Error(
      `Missing OAuth client file at ${clientPath}. Download Desktop OAuth client JSON from Google Cloud Console.`,
    );
  }
  const raw = readJson<{
    installed?: { client_id: string; client_secret: string; redirect_uris: string[] };
    web?: { client_id: string; client_secret: string; redirect_uris: string[] };
  }>(clientPath);
  const cfg = raw.installed ?? raw.web;
  if (!cfg) throw new Error('Invalid OAuth client JSON.');

  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, cfg.redirect_uris[0]);
  const authUrl = oauth2.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
  });

  console.log('\nAuthorize Google Drive access by visiting:\n', authUrl);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const code = await new Promise<string>((resolve) =>
    rl.question('\nPaste authorization code here: ', (ans) => {
      rl.close();
      resolve(ans.trim());
    }),
  );

  const { tokens } = await oauth2.getToken(code);
  writeJson(tokenPath, tokens);
  console.log(`\nSaved Google Drive OAuth token to ${tokenPath} (gitignored).`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
