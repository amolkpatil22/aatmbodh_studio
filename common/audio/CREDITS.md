# Audio License Ledger (Internal Proof)

Internal record of every SFX and BGM file saved in `common/audio/sfx/`, `common/audio/music/`, or `stories/<slug>/audio/`.

## Sourcing Policy (Strict No-Attribution Rule)
1. Reuse relevant clips already saved in `common/audio/sfx/` or `common/audio/music/`.
2. **Codex only:** If no relevant clip exists locally and the Codex Sound Tool is available, generate stereo SFX, ambience, or instrumental music (no vocals or artist imitation) and save locally.
3. **Antigravity (or fallback when Codex Sound Tool is unavailable):** Download publicly available **no-attribution-required** SFX or BGM only — **`CC0`, `Public Domain`, or verified no-credit royalty-free**.
   * **Strictly forbidden:** `CC-BY`, `CC-BY-SA`, or any track requiring credit, attribution, or backlinks.
   * Never bypass logins, paywalls, or CAPTCHAs.
   * Do **not** spend ElevenLabs API credits on SFX/BGM unless the user explicitly asks. Narration/dialogue TTS uses the ElevenLabs REST API (`npm run audio -- <slug>`) only.

## Ledger

| File Path | Type (SFX/BGM) | Source / Author | Source URL | License (`CC0` / `PD` / No-Credit) | Verified No Attribution Required | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| *(none yet)* | — | — | — | — | — | Populate as clips are added |
