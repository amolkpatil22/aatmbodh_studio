import 'dotenv/config';
import { getEffectiveModelId, loadVoicesConfig } from './lib/voices';

async function main() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY is missing in .env');
  }

  const voicesConfig = loadVoicesConfig();
  const targetModel = getEffectiveModelId(voicesConfig);

  const modelsRes = await fetch('https://api.elevenlabs.io/v1/models', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!modelsRes.ok) {
    throw new Error(`GET /v1/models failed (${modelsRes.status}): ${await modelsRes.text()}`);
  }
  const models = (await modelsRes.json()) as Array<{ model_id: string; name: string }>;
  const matched = models.find((m) => m.model_id === targetModel);

  console.log('Available ElevenLabs TTS models:');
  for (const m of models) {
    console.log(`  - ${m.model_id} (${m.name})`);
  }
  console.log(
    matched
      ? `\nOK: Configured model "${targetModel}" is active on your account.`
      : `\nWARNING: Configured model "${targetModel}" was NOT found in /v1/models! Update studio/voices.json modelId.`,
  );

  const voicesRes = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!voicesRes.ok) {
    throw new Error(`GET /v1/voices failed (${voicesRes.status}): ${await voicesRes.text()}`);
  }
  const voiceData = (await voicesRes.json()) as {
    voices: Array<{ voice_id: string; name: string }>;
  };
  const availableIds = new Set(voiceData.voices.map((v) => v.voice_id));

  console.log('\nVoice Registry Check (studio/voices.json):');
  const entries = [
    ['narrator', voicesConfig.narrator],
    ...Object.entries(voicesConfig.characters),
  ] as const;
  for (const [role, entry] of entries) {
    if (!entry.voiceId) {
      console.log(`  - ${role}: (empty - optional / disabled until assigned)`);
      continue;
    }
    const found = availableIds.has(entry.voiceId);
    console.log(`  - ${role}: ${entry.voiceId} -> ${found ? 'OK' : 'NOT FOUND in account library'}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
