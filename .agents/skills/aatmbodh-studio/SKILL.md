---
name: aatmbodh-studio
description: >-
  Runbook for producing, sourcing copyright-free SFX/BGM, animating, rendering, and generating
  thumbnails/SEO metadata for Aatmboadh Studio Sanatan Dharma Shorts & Reels. Use whenever the
  user asks to pitch, script, generate audio, build scenes, render, or package a story.
---

# Aatmboadh Studio Runbook

Follow all policies and hard rules in `AGENTS.md` (single source of truth). Run commands yourself so the user never has to invoke the CLI manually.

## Quick Execution Checklist

1. **Phase 1 — Pitch:** Run `npm run doctor`. Flag missing `.env` / `voiceId`s without blocking pitch. Offer 3–5 verified topics with Granth proof, curiosity gap, mode, and duration (`< 179s`).
2. **Phase 2 — Script & AI Captions:**
   - Run `npm run new -- <kebab-slug> "<Hindi title>"`.
   - Edit `stories/<slug>/script.json`: author clean AI-written Devanagari caption lines in `text` (never use Whisper/ASR) and tagged delivery text in `audioText` for `eleven_v4_turbo`.
   - Run `npm run audio:dry -- <slug>` and show the readable script in chat.
3. **Phase 3 — Gate:** STOP and wait for explicit `"ok"` before running `npm run audio -- <slug>`.
4. **Phase 4 — Audio & SFX/BGM:**
   - Voiceover: `npm run audio -- <slug>` (ElevenLabs REST API `/with-timestamps` only). Reads `audio_manifest.json` (`parts` + `lineTimings`) and updates `startSec`/`endSec` on `script.json` lines while keeping AI caption `text` untouched.
   - SFX/BGM: inspect `common/audio/sfx/` and `common/audio/music/` first. If no relevant clip exists: use Codex Sound Tool (in Codex only), else download public **no-attribution-required** audio (`CC0` / `Public Domain` / verified no-credit royalty-free only — **never** `CC-BY` or anything requiring credit; no login/paywall/CAPTCHA bypass), verify via `ffprobe -v error -show_entries format=format_name,duration -of default=noprint_wrappers=1 <file>`, and log source/URL/license in `common/audio/CREDITS.md` as internal proof.
5. **Phase 5 — Build Scene & Thumbnail:**
   - Reuse `common/components/`: `ParallaxStage`, `SacredGeometry3D`, `HookTitle`, `ScripturePlaque` (supports optional `startSec`/`endSec`), `DevanagariCaptions`, `StoryAudioTracks`, `ThumbnailFrame`, `SafeZoneOverlay`.
   - Import story MP3s via ES imports and map offsets from `audio_manifest.json`.
   - Register `<slug>` (with `durationInFrames` from `audio_manifest.json.totalDurationInFrames`) and `<slug>-thumb` in `src/Root.tsx`.
   - Pass `durationSec` matching full composition length to `ParallaxStage` (or compose per-beat `<Sequence>` stages).
6. **Phase 6 — QA & Immutable Render:**
   - Run `npm run typecheck`.
   - Render QA still(s) via `npx remotion still src/index.ts <slug> /tmp/<slug>-qa.png --frame=60 --gl=angle` (inspect visually if supported).
   - Ensure `showSafeZones={false}` and run `npm run render:next -- <slug>`.
7. **Phase 7 — Thumbnail & SEO (on demand):**
   - Run `npm run thumb -- <slug>` (`showSafeZones={false}`).
   - Write `stories/<slug>/metadata.md` following `AGENTS.md`.
