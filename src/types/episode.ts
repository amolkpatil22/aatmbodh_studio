import { z } from 'zod';

export const VideoFormatSchema = z.enum(['short', 'long']);
export type VideoFormat = z.infer<typeof VideoFormatSchema>;

export const PillarIdSchema = z.enum([
  'story_purana',
  'philosophy_gita',
  'veda_shloka',
]);
export type PillarId = z.infer<typeof PillarIdSchema>;

export const ScriptFormatSchema = z.enum([
  'single_short',
  'loop_script',
  'dialogue_drama',
  'shloka_explainer',
  'mini_series',
]);
export type ScriptFormat = z.infer<typeof ScriptFormatSchema>;

export const HookStyleSchema = z.enum([
  'paradox_question',
  'contrarian_fact',
  'cold_open_action',
  'relatable_modern_problem',
  'shloka_decode',
]);
export type HookStyle = z.infer<typeof HookStyleSchema>;

export const VisualMoodSchema = z.enum([
  'aatmbodh_teal_gold',
  'saffron_desert',
  'emerald_forest',
  'indigo_night',
  'dawn_peach',
  'cosmic_vedic',
]);
export type VisualMood = z.infer<typeof VisualMoodSchema>;

export const CameraPresetSchema = z.enum([
  'wide',
  'pushIn',
  'pullOutReveal',
  'panLeft',
  'panRight',
  'whipPanLeft',
  'whipPanRight',
  'closeUpLeft',
  'closeUpRight',
  'punchIn',
]);
export type CameraPreset = z.infer<typeof CameraPresetSchema>;

export const CameraKeyframeSchema = z.object({
  x: z.number().min(0.1).max(0.9),
  y: z.number().min(0.2).max(0.85),
  zoom: z.number().min(1.0).max(2.2),
});
export type CameraKeyframe = z.infer<typeof CameraKeyframeSchema>;

export const CharacterExpressionSchema = z.enum([
  'calm',
  'smile',
  'serious',
  'shock',
  'sorrow',
  'question',
]);
export type CharacterExpression = z.infer<typeof CharacterExpressionSchema>;

export const CharacterPoseSchema = z.enum([
  'idle',
  'walk',
  'talk',
  'namaste',
  'pointRight',
  'pointLeft',
  'raiseHands',
  'holdBow',
  'holdGada',
  'handOnChest',
  'curseRaise',
  'bless',
  'wipeTear',
  'kneel',
  'sitMeditate',
  'shootBow',
  'armsFolded',
]);
export type CharacterPose = z.infer<typeof CharacterPoseSchema>;

export const CharacterPresetSchema = z.enum([
  'krishna',
  'brahmin',
  'warrior',
  'rishi',
  'bhim',
  'youth_male',
  'adult_male',
  'youth_female',
  'adult_female',
]);
export type CharacterPreset = z.infer<typeof CharacterPresetSchema>;

export const ScriptLineSchema = z.object({
  id: z.string().min(1),
  speaker: z.string().min(1),
  text: z.string().min(1),
  pauseAfterMs: z.number().int().min(0).max(2000).default(160),
  sfx: z.string().optional(),
  ctaLogoReveal: z.boolean().optional(),
  highlightWords: z.array(z.string()).optional(),
});
export type ScriptLine = z.infer<typeof ScriptLineSchema>;

export const SourceCategorySchema = z.enum([
  'scripture',
  'historical',
  'folk_tradition',
  'philosophical_interpretation',
]);
export type SourceCategory = z.infer<typeof SourceCategorySchema>;

export const EpisodeSourceSchema = z.object({
  text: z.string().min(1), // e.g. श्रीमद्भगवद्गीता, स्कंद पुराण, Valmiki Ramayana
  ref: z.string().min(1), // e.g. अध्याय 2, श्लोक 47 OR "लोक परंपरा"
  category: SourceCategorySchema,
  verifiedNote: z.string().min(1), // short proof note explaining what this source supports
  proofUrl: z.string().url().optional(),
});
export type EpisodeSource = z.infer<typeof EpisodeSourceSchema>;

export const EpisodeScriptSchema = z.object({
  episodeId: z.string().min(1),
  folderName: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  format: VideoFormatSchema.default('short'),
  pillar: PillarIdSchema,
  scriptFormat: ScriptFormatSchema,
  hookStyle: HookStyleSchema,
  isLoop: z.boolean().default(false),
  visualMood: VisualMoodSchema,
  seriesId: z.string().nullable().default(null),
  seriesLabel: z.string().nullable().default(null),
  estimatedDurationSec: z.number().positive(),
  sources: z.array(EpisodeSourceSchema).min(1),
  shloka: z
    .object({
      sanskrit: z.string(),
      source: z.string(),
      meaningHindi: z.string(),
    })
    .optional(),
  thumbnailTitle: z.string().min(1),
  lines: z.array(ScriptLineSchema).min(1),
});
export type EpisodeScript = z.infer<typeof EpisodeScriptSchema>;

export const TimedWordSchema = z.object({
  word: z.string(),
  startSec: z.number(),
  endSec: z.number(),
  speaker: z.string(),
  lineId: z.string().optional(),
  highlight: z.boolean().optional(),
});
export type TimedWord = z.infer<typeof TimedWordSchema>;

export const BlockAudioMetaSchema = z.object({
  blockIndex: z.number().int().min(0),
  speaker: z.string(),
  voiceId: z.string(),
  modelId: z.string().optional(),
  outputFormat: z.string().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  text: z.string(),
  lineIds: z.array(z.string()),
  cacheKey: z.string(),
  audioSha256: z.string().optional(),
  audioFile: z.string(),
  startSec: z.number(),
  durationSec: z.number(),
  pauseAfterMs: z.number(),
});
export type BlockAudioMeta = z.infer<typeof BlockAudioMetaSchema>;

export const EpisodeTimestampsSchema = z.object({
  totalDurationSec: z.number(),
  blocks: z.array(BlockAudioMetaSchema),
  words: z.array(TimedWordSchema),
});
export type EpisodeTimestamps = z.infer<typeof EpisodeTimestampsSchema>;

export const ActionEffectSchema = z.enum([
  'none',
  'curse_wave',
  'golden_smile_aura',
  'broken_chariot',
  'arrow_flight',
  'celestial_ascent',
  'peepal_tree',
  'battle_embers',
]);
export type ActionEffect = z.infer<typeof ActionEffectSchema>;

export const StoryboardCharacterSchema = z.object({
  id: z.string(),
  preset: CharacterPresetSchema,
  speaker: z.string().optional(),
  x: z.number(), // normalized stage X (-0.5..1.5)
  yOffset: z.number().optional(), // optional vertical stage offset in px
  scale: z.number().default(1),
  facing: z.enum(['left', 'right']).default('right'),
  expression: CharacterExpressionSchema.default('calm'),
  pose: CharacterPoseSchema.default('idle'),
  showHalo: z.boolean().optional(),
  ghost: z.boolean().optional(),
  longShadow: z.boolean().optional(),
  blindfold: z.boolean().optional(),
  tear: z.boolean().optional(),
  glowPalm: z.boolean().optional(),
  glowColor: z.string().optional(),
  headTiltDeg: z.number().optional(),
});
export type StoryboardCharacter = z.infer<typeof StoryboardCharacterSchema>;

export const StoryboardSceneSchema = z.object({
  id: z.string(),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  mood: VisualMoodSchema,
  landscape: z
    .enum(['desert', 'meadow', 'night_camp', 'dawn_hills', 'temple', 'cosmos'])
    .default('meadow'),
  camera: CameraPresetSchema.default('wide'),
  cameraTargetX: z.number().default(0.5),
  cameraTargetY: z.number().default(0.56),
  cameraFrom: CameraKeyframeSchema.optional(),
  cameraTo: CameraKeyframeSchema.optional(),
  cameraShake: z.boolean().optional(),
  transition: z.enum(['cut', 'crossfade']).default('crossfade'),
  transitionDurSec: z.number().min(0.1).max(1.5).default(0.45),
  particles: z
    .enum(['none', 'fireflies', 'dust', 'leaves', 'stars', 'golden_sparks'])
    .default('golden_sparks'),
  sunbeams: z.boolean().default(true),
  explainer: z
    .discriminatedUnion('type', [
      z.object({
        type: z.literal('seesaw'),
        leftLabel: z.string(),
        rightLabel: z.string(),
        tiltDeg: z.number(),
      }),
      z.object({
        type: z.literal('map'),
        label: z.string(),
        sublabel: z.string().optional(),
        pinX: z.number().default(0.52),
        pinY: z.number().default(0.42),
      }),
      z.object({
        type: z.literal('shloka'),
        sanskrit: z.string(),
        source: z.string(),
        meaningHindi: z.string(),
      }),
      z.object({
        type: z.literal('timeline'),
        items: z.array(z.object({ label: z.string(), sublabel: z.string().optional() })),
      }),
    ])
    .optional(),
  characters: z.array(StoryboardCharacterSchema).default([]),
  actionEffects: z.array(ActionEffectSchema).optional(),
  ctaLogoReveal: z.boolean().optional(),
  ctaText: z.string().optional(),
  sfxCues: z
    .array(
      z.object({
        name: z.string(),
        offsetSec: z.number().min(0).default(0),
        volume: z.number().min(0).max(1.5).default(0.5),
      }),
    )
    .default([]),
});
export type StoryboardScene = z.infer<typeof StoryboardSceneSchema>;

export const EpisodeStoryboardSchema = z.object({
  episodeId: z.string(),
  format: VideoFormatSchema.default('short'),
  pillar: PillarIdSchema,
  fps: z.number().int().default(30),
  durationSec: z.number().positive(),
  musicTrack: z.string().default('devotional_calm.mp3'),
  musicVolume: z.number().min(0).max(1).default(0.18),
  audioFile: z.string().optional(), // relative to public/ or episode static mount
  showSeriesBadge: z.string().nullable().default(null),
  thumbnailMood: VisualMoodSchema.optional(),
  thumbnailCharacter: CharacterPresetSchema.optional(),
  scenes: z.array(StoryboardSceneSchema).min(1),
});
export type EpisodeStoryboard = z.infer<typeof EpisodeStoryboardSchema>;

export interface EpisodeRenderProps {
  script: EpisodeScript;
  storyboard: EpisodeStoryboard;
  timestamps: EpisodeTimestamps;
  audioSrc?: string;
}

export interface ThumbnailRenderProps {
  title: string;
  mood: VisualMood;
  characterPreset: CharacterPreset;
  format: VideoFormat;
  seriesBadge?: string | null;
}
