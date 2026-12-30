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
- **Strict shared SHA-256 caching:** Each block gets a full 64-char canonical SHA-256 of `(modelId, voiceId, outputFormat, settings, text)` saved once in `.cache/tts/<sha256>.mp3` (+ `.json` metadata including `audioSha256`). When the same SHA comes up again — in revisions, across episodes, or after deleting test episode folders — the cached file is reused immediately with zero API calls and zero per-episode MP3 copies.
- **Speed control (ElevenLabs ONLY):** Control speech pace **strictly** via `settings.speed` (`0.7–1.2`) in `studio/voices.json` — **NEVER** speed up audio manually in code or FFmpeg (`atempo`, `asetrate`, `audio/fast/`). `audio:mix` and `qa:episode` reject `audio/fast/`, non-cache paths, SHA mismatches, and duration mismatches.
- **Timestamps:** Request `/with-timestamps` per block, strip `[audio tags]` during `alignmentToWords()`, offset timings by block start time, and write unified `audio/timestamps.json` (drives captions, mouth sync, and camera cuts).

## 3. Pause & Emotional Delivery Choreography
- **Fast baseline:** Keep inter-block gaps brisk **`120–180 ms`** (max `~240 ms` for natural turn-taking).
- **Single dramatic beat:** Allow **one intentional `450–650 ms` pause** (paired with `...` or `[softly]`/`[slowly]`) strictly before the major twist or reveal line — never spam pauses everywhere!
- **Role contrast:** Keep narrator crisp/forward (`speed: 1.08`), youth lively (`1.08`), Krishna calm/resonant (`1.02`), elders measured (`1.00`).

## 4. Post-Audio Duration Gate (STRICT)
- **Over-duration rule:** Right after `tts:blocks` completes, inspect exact audio duration:
  - **Short-form (`9:16`):** `<= 75s` ideal | `75–89s` tight OK | **`>= 90s` (`1:30`): FAIL — TRIM THE SCRIPT** (do NOT distort speech speed in code/FFmpeg; only adjust `speed` in `studio/voices.json` for ElevenLabs) and re-run `tts:blocks` (unchanged blocks stay cached by SHA-256).
  - **Long-form (`16:9`):** Target **`180–240s` (`3–4 min`)**.

## 5. Copyright-Free Music & SFX (`assets/audio_catalog.json`, Cross-Platform: YouTube + Instagram)
- **Step 1 — Check catalog FIRST (mandatory):** Always read `assets/audio_catalog.json` first to see which SFX (`sfx[]`) and music (`music[]`) are already available, along with their actual `durationSec`, `description`, `source`, and SHAs. Reuse matching entries directly.
- **Step 2 — If missing, generate/download and update catalog:**
  - **Inside Codex / GPT (or an environment with its own built-in SFX/music tool):** Use that built-in tool ONLY (do **NOT** call `npm run assets:generate` / ElevenLabs for Music or SFX). Save into `assets/sfx/` or `assets/music/` (confirm commercial cross-platform rights for YouTube & Instagram).
  - **Other Engines (no built-in SFX/music tool):** Use **ElevenLabs Music & SFX API** (`npm run assets:generate`, safe for **both YT and IG**, no attribution required) or strictly **CC0** (public-domain) sounds.
  - **Always update `assets/audio_catalog.json`** right after adding any file: add `{ file, durationSec (probed with ffprobe), description, source, requestSha256, audioSha256, createdAt }` under `sfx[]` or `music[]` so future episodes reuse it instead of downloading/generating again. (`npm run assets:generate` updates it automatically.)
- **NEVER bake YouTube Audio Library tracks** into videos uploaded to Instagram (and vice versa for Meta Sound Collection).

## 6. Audio Mastering (`npm run audio:mix`)
- Follow real TTS duration (`timestamps.totalDurationSec` + tiny `<= 0.4s` tail fade capped under `89.6s` for Shorts) — never pad to placeholder duration.
- Duck background music smoothly under dialogue via sidechain compression + layer storyboard SFX cues.
- Final master: **`44.1 kHz`, stereo, `-14 LUFS` integrated loudness** (LRA ~`5–7 LU`, true peak `<= -1 dBTP`).
