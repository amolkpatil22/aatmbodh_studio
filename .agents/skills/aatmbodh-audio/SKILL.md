---
name: aatmbodh-audio
description: Generate multi-character block-wise Hindi voiceover via ElevenLabs eleven_v4_turbo with inline audio tags, cache shared cross-platform music/SFX, enforce hard duration caps, and mix to -14 LUFS.
---

# Audio Generation & Mixing Rules — Aatmbodh Studio

## 1. ElevenLabs TTS Configuration
- **Model:** **`eleven_v4_turbo`** (configured in `studio/voices.json`).
- **Audio Tags (`[...]`):** Natively supported on **`eleven_v4_turbo`** and `eleven_v4` (e.g. `[curious]`, `[building]`, `[softly]`, `[whispers]`, `[serious]`, `[slowly]`, `[sighs]`, `[chuckles]`). Sent verbatim to ElevenLabs and **automatically stripped** from `timestamps.json` captions and Devanagari validation.
  - *Warning:* Never switch `modelId` to `v2`/`flash_v2_5` with `[tags]` in scripts — older models speak brackets literally!
- **Voice Registry (`studio/voices.json`):** Map every logical speaker (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`) to its verified `voiceId` and tuning. Never cast `female_older` while its `voiceId` is blank.

## 2. Contiguous-Speaker Block-Wise Generation (MANDATORY)
- Keep `script.json` **line-based**; `npm run tts:blocks -- --episode <folder>` auto-merges consecutive lines sharing the same `speaker` / `voiceId`:
  - Pure-narrator short → **1 single block** (best flow, emotion, and fast cadence).
  - Multi-character → **splits only when the speaker changes**.
  - Long-form (`3–4 min`) → cap blocks around **`~1,050` characters** at line breaks so editing one act doesn't regenerate unchanged acts.
- **Strict hash caching:** Cache key = hash of `(modelId, voiceId, mergedText, settings)` saved in `episodes/<folder>/audio/cache/`. Unchanged blocks are reused from cache on revisions.
- **Timestamps:** Request `/with-timestamps` per block, strip `[audio tags]` during `alignmentToWords()`, offset timings by block start time, and write unified `audio/timestamps.json` (drives captions, mouth sync, and camera cuts).

## 3. Pause & Emotional Delivery Choreography
- **Fast baseline:** Keep inter-block gaps brisk **`120–180 ms`** (max `~240 ms` for natural turn-taking).
- **Single dramatic beat:** Allow **one intentional `450–650 ms` pause** (paired with `...` or `[softly]`/`[slowly]`) strictly before the major twist or reveal line — never spam pauses everywhere!
- **Role contrast:** Keep narrator crisp/forward (`speed: 1.08`), youth lively (`1.08`), Krishna calm/resonant (`1.02`), elders measured (`1.00`).

## 4. Post-Audio Duration Gate (STRICT)
- Right after `tts:blocks` completes, inspect exact audio duration:
  - **Short-form (`9:16`):** `<= 75s` ideal | `75–89s` tight OK | **`>= 90s` (`1:30`): FAIL — TRIM THE SCRIPT** (do NOT distort speech speed) and re-run `tts:blocks` (unchanged blocks stay cached).
  - **Long-form (`16:9`):** Target **`180–240s` (`3–4 min`)**.

## 5. Copyright-Free Music & SFX (Cross-Platform: YouTube + Instagram)
- **Priority 1 (always):** Reuse existing cached files in `assets/music/` and `assets/sfx/`.
- **Priority 2 — Codex / GPT Engine Rule:** If running inside **Codex / GPT** (or an environment with its own built-in SFX/music generation tool), **use that built-in tool ONLY** (do **NOT** call `npm run assets:generate` / ElevenLabs for Music or SFX). Save outputs straight into `assets/music/` or `assets/sfx/` (confirm commercial cross-platform rights for YouTube & Instagram) so every engine reuses them.
- **Priority 3 — Other Engines (no built-in SFX/music tool):** Use **ElevenLabs Music & SFX API** (`npm run assets:generate`, safe for **both YT and IG**, no attribution required). Generate once and cache permanently in `assets/music/` & `assets/sfx/` (`bansuri_cue`, `temple_bell`, `shankh`, `whoosh`, `shimmer`, `bow_draw`, `arrow_release`, `thunder_soft`; `devotional_calm`, `mystery_riddle`, `epic_mahabharata`, `emotional_reflection`).
- **NEVER bake YouTube Audio Library tracks** into videos uploaded to Instagram (and vice versa for Meta Sound Collection).
- **Free fallback:** Strictly **CC0** (public-domain) sounds only.

## 6. Audio Mastering (`npm run audio:mix`)
- Follow real TTS duration (`timestamps.totalDurationSec` + tiny `<= 0.4s` tail fade capped under `89.6s` for Shorts) — never pad to placeholder duration.
- Duck background music smoothly under dialogue via sidechain compression + layer storyboard SFX cues.
- Final master: **`44.1 kHz`, stereo, `-14 LUFS` integrated loudness** (LRA ~`5–7 LU`, true peak `<= -1 dBTP`).
