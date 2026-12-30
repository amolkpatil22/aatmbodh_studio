# Aatmbodh Studio — Master Agent Instructions

> Vendor-neutral master guide for **any AI coding engine** (Antigravity, Claude Code, Codex, etc.).
> Detailed rules live in modular skills under `.agents/skills/`.

---

## 1. New-Chat Startup Protocol (MANDATORY)
Whenever a fresh chat starts (and the user has **not** already given an explicit command):
1. **Silently read these tiny state files first** (never read `analytics/ig_reels_raw.json` in the Main Agent):
   - `studio/state.json`
   - `studio/strategy.json`
   - `studio/episode_log.json` *(tail last 12 episodes + `usedTopics`)*
   - `analytics/prev_reels_analysis.md`
   - `analytics/next_clues.json`
2. If IG creds are configured in `.env` and `analytics/next_clues.json` is stale, run the **`aatmbodh-analytics`** subagent/skill first (`npm run analytics:fetch` → update summary files).
3. Present a concise **proposed next episode** (auto-picked pillar, format like `loop_script` vs `single_short`, hook style, mood, topic, and 1-line reason from clues/rotation).
4. Ask **exactly two things**:
   - *"Do you have any custom instructions for this episode (topic, script format like loop vs single short, pillar, long-form 3–4 min, pattern, etc.)?"*
   - *"If not, shall I proceed working on the next short automatically?"*
5. **Do not generate audio or render until the user confirms** (unless the user explicitly kicked off production in the same message).

### Decision Priority Order
1. **User's custom instructions in the current chat** *(always wins)*
2. **Active unfinished series / pending revision** (`studio/state.json`)
3. **Analytics clues & winning patterns** (`analytics/next_clues.json`)
4. **Rotation & anti-repeat rules** (`studio/strategy.json` + `studio/episode_log.json`)

---

## 2. Studio Architecture & Agent Roles
- **Main Orchestrator Agent (this chat):** Handles planning, script, storyboard, ElevenLabs block TTS, audio mix, Remotion SVG render, thumbnail, web trend research, metadata, Drive upload, and updating `studio/state.json` + `studio/episode_log.json`.
- **Subagent #1 — `aatmbodh-analytics`** (`.agents/skills/aatmbodh-analytics/SKILL.md`): Analyzes raw IG Reels metrics + past scripts in an isolated context → writes compact `analytics/prev_reels_analysis.md` + `analytics/next_clues.json` (archives older logs to `analytics/archive/YYYY-MM.md`).
- **Subagent #2 — `aatmbodh-qa`** (`.agents/skills/aatmbodh-qa/SKILL.md`): Fresh-eyes independent critic run **TWICE** — **(1) Pre-TTS Script Critic** right after `script.json` (isolated view of only `title`, `thumbnailTitle`, and spoken lines; proves the exact line answering the hook before any audio is generated) and **(2) Pre-Upload Final QA** before ANY Drive upload (`npm run qa:episode`, frames + IG `3:4` grid crop preview, metadata & duration).
- **Engine fallback:** If an AI engine does not support native subagents, the Main Agent executes those two `SKILL.md` procedures as separate explicit passes in the exact same order.

---

## 3. Hard Non-Negotiable Rules (Quick Reference)
Each domain below has its own dedicated rule file under `.agents/skills/`:

- **Analytics Rules:** `.agents/skills/aatmbodh-analytics/SKILL.md`
  - Fixed rolling caps only (~30–50 lines `next_clues.json`, last 10–15 Reels in `prev_reels_analysis.md`).
  - Graceful fallback if `IG_ACCESS_TOKEN` is missing/expired.
- **Script Writing Rules:** `.agents/skills/aatmbodh-script/SKILL.md`
  - Narration: modern, fast, engaging **Hindi** (Riddle Ladder structure; brisk `120–180 ms` pauses + optional single `450–650 ms` pre-twist beat).
  - **Devanagari ONLY** for spoken words — even English words (`लाइक`, `कमेंट`, `सब्सक्राइब`, `फ़ॉलो`, `शेयर`, `स्टोरी`) must be written in Devanagari. Inline ElevenLabs v4 Turbo `[audio tags]` (e.g. `[softly]`, `[whispers]`, `[building]`) are allowed sparingly and auto-stripped from captions/QA.
  - Default **Short-form (`9:16`)**: estimated script duration **max `1:15` (`75s`)** so real audio never crosses **`1:30` (`90s`)**.
  - **Long-form (`16:9`)** only when explicitly asked: **`3–4 min`** (`180–240s`; script estimate `2:45–3:30`).
  - **Fact-check & proof MANDATORY:** Web-verify every historical/mythological/verse claim before scripting; populate `script.json` `sources[]` (labeling `scripture` vs `historical` vs `folk_tradition` vs `philosophical_interpretation`) + `sources_vN.md`. Never fabricate shlokas or misattribute folk tales as core scripture.
- **Animation & Camera Rules:** `.agents/skills/aatmbodh-animation/SKILL.md`
  - **Remotion + React + SVG** at **`30 fps`** (all motion time-based via `frame / fps`).
  - **2.5D Multiplane Camera Rig** (`pushIn`, `pullOutReveal`, `pan`, `shotReverseShot`, `punchIn`, smooth cubic bezier easing).
  - Shorts: **NO 1-second intro splash screen** — hook starts at frame `0` with subtle corner watermark + soft `0.4–0.6s` cue underneath.
  - **CTA Logo Reveal:** Show `aatmbodh_logo.png` with **glowing golden magical effect** when asking to `लाइक / कमेंट / सब्सक्राइब / फ़ॉलो`.
  - Reuse `src/common/` & `src/templates/`; put story-specific art inside `episodes/<timestamp>_<storyname>/custom/`.
  - Also consult the installed `remotion-*` skills under `.agents/skills/`.
- **Audio Generation & Mixing Rules:** `.agents/skills/aatmbodh-audio/SKILL.md`
  - **ElevenLabs API** using **`eleven_v4_turbo`** configured in `studio/voices.json`.
  - **Contiguous-speaker block-wise TTS + shared SHA-256 cache:** keep `script.json` line-based; `tts-blocks.ts` merges consecutive same-speaker lines (pure narrator short = 1 block; long-form capped ~800–1,200 chars at scene breaks), computes a full canonical SHA-256 per block in `.cache/tts/`, and reuses the exact same audio file whenever the same SHA comes up again (no per-episode cache duplicates).
  - **Speed control (ElevenLabs ONLY):** control speech speed strictly via `settings.speed` (`0.7–1.2`) in `studio/voices.json`. **NEVER** create `audio/fast/` or speed up audio with FFmpeg/code (`mix-audio.ts` and `qa-tester.ts` block it).
  - **Over-duration rule:** if short-form audio + ending passes **`90s`**, **trim the script** (never distort speech speed in code/FFmpeg) and regenerate only modified block(s).
  - **Cross-platform audio only (`assets/audio_catalog.json`):** **Check `assets/audio_catalog.json` FIRST** before picking or generating any SFX/music. If the needed sound is missing, download/generate it (inside Codex/GPT use Codex/GPT's built-in audio tool ONLY; other engines use `npm run assets:generate` or strictly CC0), save into `assets/sfx/` or `assets/music/`, and **update `assets/audio_catalog.json`** (file, actual `durationSec`, `description`, `source`, `requestSha256`, `audioSha256`). **Do NOT use YouTube Audio Library** for videos posted to Instagram.
  - Master final mix to **`-14 LUFS`** stereo `44.1 kHz`.
- **Thumbnail Rules:** `.agents/skills/aatmbodh-thumbnail/SKILL.md`
  - Short-form (`1080×1920`): Instagram grid center-crops to **`3:4` (`1080×1440`)**, cutting **`~240 px` top & bottom**. Title must sit safely in the **upper-middle band (`~280–1100 px`)**, clear of bottom `~450 px` Reels UI too. Always generate `grid_preview_vN.png`.
  - Long-form (`1280×720`, `16:9`): crisp high-contrast Devanagari title.
- **Metadata & Keyword Rules:** `.agents/skills/aatmbodh-metadata/SKILL.md`
  - Main Agent runs **web trend/keyword research** separately for **YouTube** and **Instagram** for *this* episode's topic + applies `next_clues.json`.
  - **YouTube file (`youtube_vN.txt`) — STRICTLY:** `title` (with hashtags), `description` (with hashtags), `tags`. **Nothing else.**
  - **Instagram file (`instagram_vN.txt`) — STRICTLY:** `description` / caption (with hashtags). **Nothing else.**
- **QA / Testing Rules:** `.agents/skills/aatmbodh-qa/SKILL.md`
  - **Pre-TTS Script Critic gate:** After writing `script.json`, run **`aatmbodh-qa` (Mode A)** as a fresh isolated subagent **before** `npm run tts:blocks`. Fix any `FAIL` and re-critic until `PASS`.
  - Mandatory final tester pass (**`aatmbodh-qa` Mode B**) **before** Google Drive upload. Fix any failure and re-test until `PASS`.
- **Versioning & Release Rules:** `.agents/skills/aatmbodh-release/SKILL.md`
  - **Upload to Google Drive ONLY** — NEVER upload to YouTube or Instagram.
  - Folder name (local & Drive 1:1): **`<timestamp>_<storyname>`** (e.g. `20261228-2215_<storyname>`).
  - File versioning: **`_v1`, `_v2`, `_v3`, ...** — never overwrite old versions (**higher = latest**).
  - Never commit `.env` or `credentials/` to git.

---

## 4. Standard Pipeline Commands
```bash
npm run verify:elevenlabs                        # Confirm active ElevenLabs model IDs & voices
npm run analytics:fetch                          # Pull IG Reels raw metrics (optional if IG env set)
npm run episode:new -- --slug <story> [--format short|long] [--pillar story_purana|philosophy_gita|veda_shloka]
npm run tts:blocks -- --episode <folder>         # Block-wise ElevenLabs eleven_v4_turbo TTS + timestamps
npm run audio:mix -- --episode <folder>          # Stitch blocks + ducked music + SFX -> -14 LUFS
npm run render:episode -- --episode <folder>     # Render _vN.mp4 + thumb_vN.png + grid_preview_vN.png
npm run qa:episode -- --episode <folder>         # Automated QA checks + keyframe extraction
npm run drive:upload -- --episode <folder>       # Upload ONLY to Google Drive (<timestamp>_<storyname>)
npm run test:unit                                # Run studio self-tests (block merger, Devanagari, caps)
```

---

## 5. Folder Quick Map
- `studio/` — persistent config & memory (`voices.json`, `strategy.json`, `state.json`, `episode_log.json`)
- `analytics/` — `prev_reels_analysis.md`, `next_clues.json`, `archive/`, `ig_reels_raw.json`
- `assets/` — shared reusable `music/`, `sfx/`, `fonts/`, and single catalog `audio_catalog.json`
- `src/common/` & `src/templates/` — shared Remotion + SVG engine
- `episodes/<timestamp>_<storyname>/` — per-episode workspace mirroring Google Drive 1:1
- `scripts/` — deterministic TypeScript CLI scripts
