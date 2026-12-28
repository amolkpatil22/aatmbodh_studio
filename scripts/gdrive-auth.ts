import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { google } from 'googleapis';
import { ROOT_DIR, readJson, writeJson } from './lib/utils';

// Full `drive` scope is required because the `Aatmbodh Studio` parent folder already exists in Drive
// (the narrower `drive.file` scope can only access folders/files created by the app itself).
const SCOPES = ['https://www.googleapis.com/auth/drive'];

/**
 * One-time OAuth2 setup for personal Google Drive uploads (saves gitignored token JSON).
 * Spins up a temporary loopback server on 127.0.0.1 to capture the authorization code automatically.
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

  const server = http.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Failed to start local OAuth callback server.');
  }
  const redirectUri = `http://127.0.0.1:${address.port}/oauth2callback`;

  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, redirectUri);
  const authUrl = oauth2.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
  });

  console.log('\n1. Open this URL in your browser to authorize Google Drive:\n');
  console.log(authUrl);
  console.log('\n2. Waiting for Google redirect on', redirectUri, '...');

  const code = await new Promise<string>((resolve, reject) => {
    server.on('request', (req, res) => {
      try {
        const reqUrl = new URL(req.url ?? '/', redirectUri);
        if (reqUrl.pathname !== '/oauth2callback') {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const err = reqUrl.searchParams.get('error');
        const authCode = reqUrl.searchParams.get('code');
        if (err) {
          res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(`Authorization failed: ${err}`);
          reject(new Error(`OAuth authorization failed: ${err}`));
          return;
        }
        if (!authCode) {
          res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Missing authorization code.');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h2>Aatmbodh Studio Google Drive Authorized!</h2><p>You can close this tab and return to the terminal.</p>');
        resolve(authCode);
      } catch (e) {
        reject(e);
      }
    });
  }).finally(() => {
    server.close();
  });

  const { tokens } = await oauth2.getToken(code);
  writeJson(tokenPath, tokens);
  console.log(`\nSaved Google Drive OAuth token to ${tokenPath} (gitignored).`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
