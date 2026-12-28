---
name: aatmbodh-audio
description: Generate multi-character block-wise Hindi voiceover via ElevenLabs eleven_v4_turbo, cache shared copyright-safe music/SFX, check hard duration caps, and mix to -14 LUFS.
---

# Audio Generation & Mixing Rules — Aatmbodh Studio

## 1. ElevenLabs TTS Configuration
- **Model:** **`eleven_v4_turbo`** (configured in `studio/voices.json`; API pricing = `0.5 credits/char` — half the cost of `eleven_v4`).
- **Verify once during setup:** `npm run verify:elevenlabs` confirms the exact active `model_id` on the account (`GET /v1/models`) and confirms all configured `voiceId`s exist.
- **Voice Registry (`studio/voices.json`):** Map every logical speaker (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`) to its exact `voiceId` and tuning. Never use `female_older` while its `voiceId` is blank.
- **Commercial License:** Covered by paid ElevenLabs **Starter plan** (`30,000 credits/month`) for **both YouTube and Instagram**.

## 2. Contiguous-Speaker Block-Wise Generation (MANDATORY)
- Keep `script.json` **line-based**, and let `npm run tts:blocks -- --episode <folder>` merge consecutive lines sharing the same `speaker` / `voiceId`:
  - Pure-narrator short → **1 single block** (best flow, emotion, and fast cadence).
  - Multi-character → **splits only when the speaker changes**.
  - Long-form (`3–4 min`) → cap blocks around **`~800–1,200` characters** at scene breaks so revising one act doesn't re-bill unchanged acts.
- **Strict hash caching:** Cache key = hash of `(modelId, voiceId, mergedText, settings)` saved in `episodes/<folder>/audio/cache/`. Unchanged blocks never re-call ElevenLabs.
- **Timestamps:** Request `/with-timestamps` per block, offset timings by block start time, and write unified `audio/timestamps.json` (drives captions, speaking mouth states, and camera speaker cuts).
- **Tight pacing:** Keep inter-block speaker gaps crisp (`~120–260 ms` default, longer only when a dramatic beat calls for it).

## 3. Post-Audio Duration Gate (STRICT)
- Right after `tts:blocks` completes, inspect exact audio duration:
  - **Short-form (`9:16`):**
    - `<= 75s`: ideal.
    - `75–89s`: OK, note tightly trimmed padding.
    - **`>= 90s` (`1:30`):** **FAIL — TRIM THE SCRIPT** (do NOT distort/speed up audio unnaturally) and re-run `tts:blocks` (cached unchanged blocks stay free!).
  - **Long-form (`16:9`):** Target **`180–240s` (`3–4 min`)**.

## 4. Copyright-Free Music & SFX (Cross-Platform: YouTube + Instagram)
- **Primary source:** **ElevenLabs Music & SFX API** (commercial license covers **both YT and IG**, zero attribution needed).
- **One-time shared library rule:** Save reusable mood tracks in `assets/music/` and cues in `assets/sfx/` (`shankh`, `temple_bell`, `bansuri_cue`, `whoosh`, `shimmer`, `bow_draw`, `arrow_release`, `thunder`, `night_ambience`). Run `npm run assets:generate` once to populate them — ongoing episodes cost **0 extra music/SFX credits**.
- **NEVER bake YouTube Audio Library tracks** into videos uploaded to Instagram (and vice versa for Meta Sound Collection).
- **Free fallback:** Strictly **CC0** (public-domain) sounds only if extra variety is needed.

## 5. Audio Mastering (`npm run audio:mix`)
- Duck background music softly under dialogue (sidechain-style smooth ducking, typically ~`-20` to `-24 dB` under speech).
- Layer light SFX aligned to storyboard cue timestamps.
- Final master: **`44.1 kHz`, stereo, `-14 LUFS` integrated loudness** (LRA ~`5–7 LU`, true peak `<= -1 dBTP`).
