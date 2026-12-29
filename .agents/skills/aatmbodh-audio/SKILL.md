---
name: aatmbodh-audio
description: Generate multi-character block-wise Hindi voiceover via ElevenLabs eleven_v4_turbo with inline audio tags, cache shared cross-platform music/SFX, enforce hard duration caps, and mix to -14 LUFS.
---

# Audio Generation & Mixing Rules — Aatmbodh Studio

## 1. ElevenLabs TTS Configuration
- **Model:** **`eleven_v4_turbo`** (configured in `studio/voices.json`; API cost = `0.5 credits/char` — half the cost of `eleven_v4`).
- **Audio Tags (`[...]`):** Natively supported on **`eleven_v4_turbo`** and `eleven_v4` (e.g. `[curious]`, `[building]`, `[softly]`, `[whispers]`, `[serious]`, `[slowly]`, `[sighs]`, `[chuckles]`). Sent verbatim to ElevenLabs and **automatically stripped** from `timestamps.json` captions and Devanagari validation.
  - *Warning:* Never switch `modelId` to `v2`/`flash_v2_5` with `[tags]` in scripts — older models speak brackets literally!
- **Voice Registry (`studio/voices.json`):** Map every logical speaker (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`) to its verified `voiceId` and tuning. Never cast `female_older` while its `voiceId` is blank.
- **Commercial License:** Covered by paid ElevenLabs **Starter plan** (`30,000 credits/month`) for **both YouTube and Instagram**.

## 2. Contiguous-Speaker Block-Wise Generation (MANDATORY)
- Keep `script.json` **line-based**; `npm run tts:blocks -- --episode <folder>` auto-merges consecutive lines sharing the same `speaker` / `voiceId`:
  - Pure-narrator short → **1 single block** (best flow, emotion, and fast cadence).
  - Multi-character → **splits only when the speaker changes**.
  - Long-form (`3–4 min`) → cap blocks around **`~1,050` characters** at line breaks so editing one act doesn't re-bill unchanged acts.
- **Strict hash caching:** Cache key = hash of `(modelId, voiceId, mergedText, settings)` saved in `episodes/<folder>/audio/cache/`. Unchanged blocks cost `0` credits on revisions.
- **Timestamps:** Request `/with-timestamps` per block, strip `[audio tags]` during `alignmentToWords()`, offset timings by block start time, and write unified `audio/timestamps.json` (drives captions, mouth sync, and camera cuts).

## 3. Pause & Emotional Delivery Choreography
- **Fast baseline:** Keep inter-block gaps brisk **`120–180 ms`** (max `~240 ms` for natural turn-taking).
- **Single dramatic beat:** Allow **one intentional `450–650 ms` pause** (paired with `...` or `[softly]`/`[slowly]`) strictly before the major twist or reveal line — never spam pauses everywhere!
- **Role contrast:** Keep narrator crisp/forward (`speed: 1.08`), youth lively (`1.08`), Krishna calm/resonant (`1.02`), elders measured (`1.00`).

## 4. Post-Audio Duration Gate (STRICT)
- Right after `tts:blocks` completes, inspect exact audio duration:
  - **Short-form (`9:16`):** `<= 75s` ideal | `75–89s` tight OK | **`>= 90s` (`1:30`): FAIL — TRIM THE SCRIPT** (do NOT distort speech speed) and re-run `tts:blocks` (cached unchanged blocks stay free!).
  - **Long-form (`16:9`):** Target **`180–240s` (`3–4 min`)**.

## 5. Copyright-Free Music & SFX (Cross-Platform: YouTube + Instagram)
- **Primary source:** **ElevenLabs Music & SFX API** (commercial license covers **both YT and IG**, zero attribution needed).
- **One-time shared library:** Cache reusable mood tracks in `assets/music/` and cues in `assets/sfx/` (`bansuri_cue`, `temple_bell`, `shankh`, `whoosh`, `shimmer`, `bow_draw`, `arrow_release`, `thunder_soft`). Ongoing episodes spend **0 extra music/SFX credits**.
- **NEVER bake YouTube Audio Library tracks** into videos uploaded to Instagram (and vice versa for Meta Sound Collection).
- **Free fallback:** Strictly **CC0** (public-domain) sounds only.

## 6. Audio Mastering (`npm run audio:mix`)
- Follow real TTS duration (`timestamps.totalDurationSec` + tiny `<= 0.4s` tail fade capped under `89.6s` for Shorts) — never pad to placeholder duration.
- Duck background music smoothly under dialogue via sidechain compression + layer storyboard SFX cues.
- Final master: **`44.1 kHz`, stereo, `-14 LUFS` integrated loudness** (LRA ~`5–7 LU`, true peak `<= -1 dBTP`).
