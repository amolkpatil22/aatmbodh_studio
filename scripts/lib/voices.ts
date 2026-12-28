import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { ROOT_DIR, readJson } from './utils';

const VoiceSettingsSchema = z.object({
  stability: z.number().min(0).max(1),
  similarity_boost: z.number().min(0).max(1),
  style: z.number().min(0).max(1).optional(),
  use_speaker_boost: z.boolean().optional(),
  speed: z.number().min(0.7).max(1.2).optional(),
});

const VoiceEntrySchema = z.object({
  voiceId: z.string(),
  description: z.string(),
  settings: VoiceSettingsSchema.optional(),
});

export const VoicesConfigSchema = z.object({
  modelId: z.string().min(1),
  outputFormat: z.string().default('mp3_44100_128'),
  verifyModelNote: z.string().optional(),
  narrator: VoiceEntrySchema,
  characters: z.record(z.string(), VoiceEntrySchema),
});

export type VoicesConfig = z.infer<typeof VoicesConfigSchema>;
export type VoiceEntry = z.infer<typeof VoiceEntrySchema>;

export function loadVoicesConfig(): VoicesConfig {
  const p = path.join(ROOT_DIR, 'studio', 'voices.json');
  if (!fs.existsSync(p)) {
    throw new Error(`Missing studio/voices.json at ${p}`);
  }
  return VoicesConfigSchema.parse(readJson(p));
}

export function resolveSpeakerVoice(config: VoicesConfig, speaker: string): VoiceEntry {
  const entry =
    speaker === 'narrator' ? config.narrator : config.characters[speaker];
  if (!entry) {
    const valid = ['narrator', ...Object.keys(config.characters)].join(', ');
    throw new Error(`Unknown speaker "${speaker}". Valid speakers: ${valid}`);
  }
  if (!entry.voiceId || entry.voiceId.trim() === '') {
    throw new Error(
      `Speaker "${speaker}" has an empty voiceId in studio/voices.json. Assign a voiceId before casting it.`,
    );
  }
  return entry;
}

export function getEffectiveModelId(config: VoicesConfig): string {
  const override = process.env.ELEVENLABS_MODEL_ID?.trim();
  return override || config.modelId;
}
