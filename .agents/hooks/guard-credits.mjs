import fs from 'node:fs';

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

const raw = readStdin().trim();
if (!raw) {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

let payload;
try {
  payload = JSON.parse(raw);
} catch {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

const cmd = String(payload?.toolCall?.args?.CommandLine ?? '');
// Split chained commands so "npm run audio:dry && npm run audio -- foo" is still caught.
const segments = cmd.split(/&&|\|\||;|\n/);
const spendsCredits = segments.some((seg) => {
  const isAudioCmd =
    /\bnpm\s+run\s+audio(?:\s|$)/.test(seg) ||
    /\bscripts\/generate-audio\.mjs\b/.test(seg);
  const isDry = /(?:^|\s)--dry-run(?:\s|$)/.test(seg);
  return isAudioCmd && !isDry;
});

if (spendsCredits) {
  process.stdout.write(
    JSON.stringify({
      decision: 'force_ask',
      reason:
        'This command calls the ElevenLabs REST API and spends TTS credits. Confirm you approved Phase 3 ("ok").',
    })
  );
  process.exit(0);
}

process.stdout.write(JSON.stringify({ decision: 'allow' }));
