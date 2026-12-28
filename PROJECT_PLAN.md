# Aatmbodh Studio — Animator Project Plan (Discussion Draft)

> **Status:** Discussion only — **do not implement anything** until explicitly instructed.

---

## 1. Channel & Purpose
- **Brand:** Aatmbodh Studio (`aatmbodh_logo.png` in project root folder)
- **Niche:** Sanatan Dharma content — mythological stories, philosophy, and Vedic knowledge
- **Goal:** One reusable, agent-driven studio that automates end-to-end production (analytics → script → multi-voice audio → 2D animation → QA tester → thumbnail & metadata → Google Drive upload)
- **Design principle:** Clear separation between **shared common core** (engine, brand, rigs, camera, uploader) and **episode-specific design** (story, cast, mood palette, unique SVGs/diagrams, metadata)

---

## 2. AI Engine Portability, Session Flow & Skills
- Must work cleanly across **any AI coding engine**: **Antigravity**, **Claude Code**, **Codex**, etc.
- Single vendor-neutral instruction source (e.g. `AGENTS.md`) with lightweight pointers (e.g. `CLAUDE.md`) and shared skill definitions so every engine follows the exact same workflow
- **New-Chat Startup Behavior (enforced in `AGENTS.md`):**
  - On every new chat (unless the user already gave an explicit task), silently read `studio/state.json`, `studio/strategy.json`, `studio/episode_log.json`, and `analytics/prev_reels_analysis.md`
  - Show a concise proposed next episode (auto-picked pillar, script format, hook style, mood, & reason from analytics/rotation)
  - Ask **2 things**: *(1) Do you have any custom instructions for this episode (topic, loop vs single short, story vs philosophy, long-form, pattern, etc.)?* *(2) If not, should I proceed working on the next short automatically?*
  - **Custom instructions always override defaults**; if none are given, proceed autonomously using the studio's decision engine below
- **How the AI Decides What to Make Next (Persistent 3-Layer Memory):**
  - **Priority order:** `1. User custom instructions` → `2. Active unfinished series / pending revision` → `3. Analytics-weighted winning patterns` → `4. Rotation rules & anti-repeat check`
  - **`studio/strategy.json` (Channel Rules & Mix):**
    - Content pillar mix/rotation (e.g. *Story / Puranas*, *Philosophy / Gita*, *Veda Knowledge / Shloka*)
    - Script format catalog: `single_short`, `loop_script` (ending seamlessly connects back to frame `0` hook), `dialogue_drama` (multi-character), `shloka_explainer`, `mini_series`
    - Hook style pool (`paradox_question`, `contrarian_fact`, `cold_open_action`, `relatable_modern_problem`, `shloka_decode`)
    - Explore/exploit rule (e.g. favor top-performing formats from Reels data while still rotating ~30% fresh experiments so the channel doesn't stagnate)
  - **`studio/episode_log.json` (Persistent History):**
    - Stores every episode: `{ id, timestamp, slug, pillar, scriptFormat, hookType, isLoop, visualMood, charactersUsed, topic, seriesId, status, driveFolder, latestVersion }`
    - Prevents duplicate topics, back-to-back identical moods/formats, and tracks multi-part series continuity across chats
  - **`studio/state.json` (Quick Pointer):**
    - Next episode number, rotation cursor, active series (if any), and any pending revision notes
  - **`analytics/prev_reels_analysis.md` & `next_clues.json` (Fixed-size Learnings — never bloat context):**
    - `next_clues.json` is **overwritten each run** (~30–50 lines: current winning clues & pitfalls only)
    - `prev_reels_analysis.md` keeps a **rolling cap** (~5–10 distilled all-time rules + last 10–15 Reels only)
    - Older breakdowns move to `analytics/archive/YYYY-MM.md` (and `ig_reels_raw.json` is never read by the Main Agent)
    - Keeps every new chat at **~500 tokens** even after 500+ Reels
- **Use official Remotion Agent Skills** (`remotion-dev/skills` via `npx skills add remotion-dev/skills` / `npx remotion skills add`) for best practices, composition rules, captions, and rendering
- **Multi-agent pattern (portable across engines):**
  - **1 Main Orchestrator Agent** handles the production flow (script, storyboard, TTS, render, metadata, Google Drive upload)
  - **2 lightweight specialized subagent roles** (defined as portable skills in `.agents/skills/` so engines with subagents spawn isolated contexts, while single-agent engines simply run the same skill step inline):
    1. **Analytics Subagent (`aatmbodh-analytics`):** Analyzes previous IG Reels data + past scripts with fresh, unbiased eyes → writes compact `analytics/prev_reels_analysis.md` + `next_clues.json` (keeps raw metrics out of the main agent's context)
    2. **QA Tester Subagent (`aatmbodh-qa`):** Runs automated checks + inspects extracted video keyframes & `3:4` IG grid crop preview before any Drive upload → writes pass/fail report

---

## 3. Animation & Visual Stack
- **Rendering engine:** **Remotion** (React + TypeScript) + **SVG** (2D vector puppet / storybook motion graphics)
- **Why code-rendered SVG:** Deterministic, crisp at any resolution, consistent characters, reusable components, zero per-video AI-video cost, easy for AI agents to edit
- **Frame rate:** **`30 fps`** default (all animations written time-based via `frame / fps` so switching to `60 fps` later is a 1-line config change)
- **Video formats supported:**
  - **Short-form (DEFAULT):** `1080 × 1920` (`9:16` vertical for Shorts/Reels)
    - **Hard duration limit:** Final video **must be under `1:30` (`90s`) — never exceeding `90s`**
    - **Script duration rule:** Script estimated duration **max `1:15` (`75s`)**, reserving a `15s` buffer so real generated audio stays under `1:30`
  - **Long-form (ONLY when explicitly requested, for YouTube):** `1920 × 1080` (`16:9` horizontal)
    - **Target duration:** **`3–4 minutes` (`180–240s`)**
    - **Script duration rule:** Estimated around `2:45–3:30` so real generated audio stays comfortably inside `3–4 min`
- **All components responsive/layout-aware** for both `9:16` and `16:9` (camera framing, caption placement, safe zones, thumbnails)
- **Camera system — 2.5D Multiplane / Virtual 2D Camera Rig:**
  - Slow push-in (Ken Burns / dolly-in) during dialogue and dramatic pauses
  - Pull-back reveals (medium → wide stage)
  - Multiplane parallax layers (`depth` multipliers for sky/hills, characters/props, foreground particles)
  - Shot / reverse-shot reframing & punch-in reveals inside a continuous scene
  - Smooth ease-in-out bezier/spring motion curves
- **Logo & Branding Strategy (`aatmbodh_logo.png`):**
  - **Short-form (`9:16`):** **NO separate 1-second intro splash screen** (hurts first-second retention on Shorts/Reels). Instead, start straight on the hook at frame `0` with:
    - Subtle persistent **brand watermark / corner badge** + consistent Aatmbodh **teal/emerald + antique gold** palette & golden particle signature so viewers recognize Aatmbodh instantly
    - Optional soft `0.4–0.6s` bansuri/chime audio signature **layered under** frame `0` (no delay to narration)
    - **CTA Magical Logo Reveal:** When the narration asks to `लाइक / कमेंट / सब्सक्राइब / फ़ॉलो`, animate `aatmbodh_logo.png` onto screen with a **glowing golden magical effect** (radial gold halo, shimmer light sweep, rising sparkle motes, smooth scale/ease-in)
  - **Long-form (`16:9`):** Optional short **`2–2.5s` animated logo sting** placed right *after* a `5–8s` cold-open hook
- **Content pillar templates (confirmed — 3 starting reusable templates):**
  1. **Stories / Puranas** (narrative character acting, multi-voice dialogue, mood shifts)
  2. **Philosophy / Gita** (visual metaphors, e.g. seesaw/balance, reflective pacing, practical takeaway)
  3. **Veda Knowledge / Shloka Explainer** (Sanskrit shloka card + Devanagari meaning + clean visual diagrams)
- **Common Core (reusable across every episode):**
  - Brand theme tokens anchored to `aatmbodh_logo.png` (deep teal/emerald, antique gold, peacock accents, warm cream) + CTA golden logo reveal & long-form sting
  - Modular `<CharacterRig />` (swappable outfits, crowns, garlands, tilak, props, expressions, idle breathing, walk cycle, speaking mouth state)
  - Reusable scene primitives (time-of-day sky morphs, sunbeams, parallax dunes/meadows/temples, fireflies/embers, waving flags, cast shadows)
  - Reusable explainer components (seesaw/balance metaphor, SVG stroke-draw map, timeline, Sanskrit shloka card)
  - Camera rig, captions engine, `-14 LUFS` audio masterer, thumbnail generator, and Google Drive uploader
- **Episode-Specific Design (fresh per video):**
  - Storyboard JSON (scenes, beats, camera presets, mood curve, speaker lines, SFX cues)
  - Episode color-grading override (e.g. saffron desert, forest emerald, indigo cosmos)
  - Custom one-off SVG assets/diagrams when a specific story or Vedic concept needs them
  - Title, thumbnail composition, description, tags, and series badge

---

## 4. Voiceover & Multi-Character Audio (ElevenLabs)
- **TTS Provider:** **ElevenLabs API** (**Starter plan** — paid tier, **commercial license included**, `30,000 credits/month`)
- **Model:** **`eleven_v4_turbo`** (via API = **0.5 credits/char**, **$0.04/1k chars** — half the cost of `eleven_v4`! `modelId` stays in one central config so `eleven_v4` can be selected anytime; verify exact active `model_id` via `GET https://api.elevenlabs.io/v1/models` during setup)
- **Voice Registry / Cast Config (central JSON):**
  ```json
  {
    "modelId": "eleven_v4_turbo",
    "narrator": {
      "voiceId": "uuyFQegRan8rpIQCGu9K",
      "description": "Warm, clear storyteller with an expressive but steady pace and crisp diction."
    },
    "characters": {
      "male_young": {
        "voiceId": "0GX60Gc0c2xLTa6QCDkV",
        "description": "Youthful male voice, bright and energetic with quick reactions."
      },
      "male_adult": {
        "voiceId": "UuDE0Ki4TEAyPHmuPW9p",
        "description": "Adult male voice, mid-range and conversational with confident delivery."
      },
      "male_older": {
        "voiceId": "6RDBmepnHSilYYdPZC4W",
        "description": "Older male voice, low and textured with a measured pace."
      },
      "female_young": {
        "voiceId": "WrtO85aB57pmgtRyt83W",
        "description": "Youthful female voice, light, lively and curious."
      },
      "female_adult": {
        "voiceId": "jUjRbhZWoMK4aDciW36V",
        "description": "Adult female voice, warm and clear with expressive delivery."
      },
      "female_older": {
        "voiceId": "",
        "description": "Older female voice, grounded and textured with a calm pace."
      },
      "krishna": {
        "voiceId": "Aano0MRpH01ekWzUtv60",
        "description": "Voice for Krishna."
      }
    }
  }
  ```
  - *Note:* `female_older.voiceId` is currently empty — fail clearly / ask before casting `female_older` until a `voiceId` is filled in
- **Starter-plan credit awareness (`eleven_v4_turbo` via API = 0.5 credits/char):**
  - Strict **per-block TTS caching** so unchanged blocks never re-spend credits during revisions
  - Standard API audio output (e.g. MP3) normalized cleanly via FFmpeg to 44.1 kHz stereo `-14 LUFS`
  - Typical `< 1:15` Hindi short (~900–1,200 chars) → **~450–600 credits/short** (~**50–60 shorts/month** on Starter once shared music/SFX are cached!); `3–4 min` long-form (~3,000–4,200 chars) → **~1,500–2,100 credits** (~5–7% of monthly Starter credits)
- **Narration pacing:** **Fast, engaging modern delivery** — avoid unnecessary pauses; use tight inter-block gaps and minimal dead air while keeping words crisp and clear
- **Post-audio duration gate (over-duration rule = TRIM SCRIPT):**
  - **Short-form:** warn if above `75s`; if real generated audio + any ending/CTA pushes past **`90s` (`1:30`)**, **trim the script** (do not distort voice speed) and regenerate only the edited block(s) until `< 90s`
  - **Long-form:** verify total video stays within **`3–4 min` (`180–240s`)**
- **Contiguous-Speaker Block TTS Generation (multi-character design):**
  - Keep `script.json` **line-based** (easy to edit, storyboard, and attach SFX cues)
  - `tts-blocks.ts` **auto-merges consecutive lines sharing the same `voiceId` / speaker** into a single **TTS Block** for natural continuous flow and fewer API calls:
    - Pure narrator short → **1 single block** (whole script generated in one continuous pass)
    - Multi-character → splits **only when the speaker changes** (e.g. `narrator` → `Block 1`, `krishna` → `Block 2`, `narrator` → `Block 3`, `male_young` → `Block 4`)
    - Long-form (`3–4 min`) → cap blocks around **`~800–1,200 chars`** at scene boundaries so editing Act 3 never re-bills Acts 1 & 2
  - Every block keeps structured metadata: `blockIndex`, `speaker`, `voiceId`, merged `text`, optional `emotion` / delivery cue, `pauseAfterMs` (default tight), and inline `sfx` cues
  - **Per-block caching** (hash of `modelId` + `voiceId` + merged `text` + settings) so editing one block never re-bills other unchanged blocks
  - Stitch blocks in order into a master dialogue track with tight transitions between speaker changes
  - Capture **word/character timestamps per block** (offset by each block's start time) to drive:
    - Synced Devanagari Hindi captions
    - Active speaker mouth/gesture states
    - Automatic camera shot/reverse-shot focus on whoever is speaking
- **Audio mixing, SFX & background music (cross-platform copyright-safe: YouTube + Instagram):**
  - **Primary source (recommended):** **ElevenLabs Music & SFX API** (covered by Starter plan commercial license for **both YouTube & Instagram**, no attribution required)
  - Generate **once** and cache permanently into shared local `assets/music/` (~5–8 loopable 1.5-min mood tracks) and `assets/sfx/` (~15–20 reusable Sanatan cues: shankh, temple bell, bansuri flourish, bow draw, arrow release, whoosh, shimmer, thunder, night ambience) so ongoing episodes cost **0 extra music/SFX credits**
  - **Do NOT use YouTube Audio Library** inside videos cross-posted to Instagram (its standard license is meant for YouTube; likewise Meta Sound Collection is meant for Instagram/Facebook)
  - **Optional free fallback:** Strictly **CC0** (public-domain) sounds/tracks (e.g. Freesound CC0) if extra variety is needed without spending credits
  - Subtle background music bed ducked under narration + light SFX cues (shimmer, whoosh, bell/flute accents)
  - Mastered to **`-14 LUFS`** integrated loudness via FFmpeg

---

## 5. Language, Script & Captions
- **Narration language:** **Hindi** (fast, engaging, modern conversational storytelling tone)
- **Script style:** Modern Hindi naturally blending everyday English words — **all written strictly in Devanagari** (e.g. `लाइक`, `कमेंट`, `सब्सक्राइब`, `फ़ॉलो`, `शेयर`, `स्टोरी`) so pronunciation and captions stay unified
- **Caption language:** **Hindi (Devanagari script)** — including English loanwords written in Devanagari (no mixed Latin text in captions or script)
- **Caption layout & styling:**
  - Placed **top-center** in the vertical safe zone (clear of Reels/Shorts bottom UI and character bodies)
  - Dark translucent rounded pill container with bold Devanagari-friendly font and **brand-gold keyword highlights**
  - Short phrase chunks (roughly 2–5 words per pill) synced strictly to voice timestamps

---

## 6. End-to-End Pipeline, Versioning & Safety Gates
1. **Analytics Feedback Loop (Before Script):**
   - Fetch previous Instagram Reels data via **Instagram Graph API** (`views`, `reach`, `likes`, `comments`, `shares`, `saved`, `total_interactions`, `ig_reels_avg_watch_time`)
   - Cross-reference metrics with past episode scripts/topics/hooks stored locally
   - Diagnose what worked vs what underperformed and record learnings in a persistent **Previous Reels Analysis** log (e.g. `analytics/prev_reels_analysis.md` + JSON)
   - Use those insights to pick the next topic, hook style, pacing, and script structure
2. **Script & Storyboard Generation:**
   - Default **short-form (`9:16`)**: max `1:15` (`75s`) estimated; **long-form (`16:9`)** only if requested: `3–4 min` target
   - Multi-character dialogue JSON (Devanagari-only, fast pacing) + Storyboard JSON (scenes, camera presets, mood transitions, visual cues, SFX)
3. **Voice, Audio & Render:**
   - Group consecutive same-speaker lines into **contiguous audio blocks** → ElevenLabs `eleven_v4_turbo` TTS + timestamps (cached per block) → **real duration check** (if short `> 90s`, **trim script** & regenerate edited block only)
   - Audio mix (dialogue + ducked ElevenLabs music + SFX, normalized to `-14 LUFS`)
   - Remotion + SVG render (`30 fps`, H.264 + AAC; `1080 × 1920` default or `1920 × 1080` long-form)
4. **Automated Tester / QA Gate (Before Any Upload):**
   - Verify duration limit, resolution, `30 fps`, loudness near `-14 LUFS`, valid A/V streams, no awkward silence gaps
   - Verify script/captions are Devanagari-only and within platform UI safe zones
   - Visual frame spot-check (extract keyframes + thumbnail grid-crop overlay) to catch clipping, overlap, or layout bugs
5. **Trending Keyword Research, Metadata & Thumbnail:**
   - Research current trending / high-intent keywords & hashtags on the web separately for **Instagram** and **YouTube**
   - **YouTube metadata file (strict format — nothing else):**
     - `title` (with hashtags)
     - `description` (with hashtags)
     - `tags`
   - **Instagram metadata file (strict format — nothing else):**
     - `description` / caption (with hashtags) *(short-form reels)*
   - **Thumbnail:**
     - **Short-form (`1080 × 1920`, `9:16`):** IG profile grid center-crops `9:16` → **`3:4` (`1080 × 1440`)**, cutting **`~240 px` off top & bottom**. Keep title inside the safe upper-middle band (~`280–1100 px`, clear of bottom ~`450 px` Reels UI too) + generate `3:4` grid crop preview
     - **Long-form (`1280 × 720`, `16:9`):** Standard crisp YouTube thumbnail with high-contrast Devanagari title
6. **File Versioning (Local & Google Drive):**
   - Every video is saved with an ending version suffix: **`_v1`, `_v2`, `_v3`, ...** (e.g. `<storyname>_v1.mp4`, `<storyname>_v2.mp4`)
   - Never overwrite previous versions when revising — every revision increments to the next version (**higher number = latest**)
   - Matching versioned thumbnail/metadata files alongside each revision
7. **Google Drive Upload ONLY (No YouTube / Instagram Upload):**
   - Upload **only** to the existing **`Aatmbodh Studio`** Google Drive folder (user provides folder link/ID & OAuth2 creds)
   - Each story gets its own subfolder named **`<timestamp>_<storyname>`** (e.g. `20261228-2148_<storyname>`, sortable so newest sits at top when sorted descending)
   - Upload versioned video + thumbnail (+ `grid_preview.png` for shorts) + YouTube/Instagram metadata files
   - **Do NOT upload to YouTube or Instagram** — notify user to review the Drive folder
   - Note: Use **OAuth2 user credentials** for personal Google Drive (service accounts typically lack personal Drive storage quota)

---

## 7. Remaining Quick Questions Before Implementation
- [ ] **Confirm rotation & explore/exploit defaults:** e.g. rotate *Story / Puranas* → *Philosophy / Gita* → *Veda Knowledge*, mix `single_short` / `loop_script` / `dialogue_drama` / `shloka_explainer`, and bias ~70% toward analytics winners + ~30% fresh experiments?
- [ ] **Shorts intro style:** Confirm **no 1s splash screen** on Shorts (start straight on hook + subtle persistent watermark + `0.4–0.6s` bansuri/chime cue under frame 0 + golden magical logo reveal on CTA)
- [ ] **Instagram Reels analytics timing:** Wire IG Graph API insights in **v1** (requires IG Business/Creator linked to a Facebook Page + Meta token), or start with manual/local `prev_reels_analysis.md` first and hook up the API once creds are ready?
- [ ] **`female_older` voiceId:** Leave blank as optional for now (with a clear validation guard) until you pick one later?
- [ ] **Series badge:** Want a series badge like `#01/30` on Shorts, or clean per-video titles?

---

## 8. Proposed Folder Structure
```text
aatmbodh_studio/
├── AGENTS.md                        # Master instructions for ALL AI engines (incl. new-chat startup rule)
├── CLAUDE.md                        # Tiny pointer -> AGENTS.md (for Claude Code)
├── PROJECT_PLAN.md                  # Agreed spec & decisions (this file)
├── aatmbodh_logo.png                # Root brand logo (copied/synced into public/brand/ for Remotion)
├── .env.example                     # ELEVENLABS_API_KEY, GDRIVE_FOLDER_ID, IG_* keys (no secrets in git)
├── .gitignore                       # Ignores .env, credentials/, node_modules/, heavy cached media
├── package.json
├── remotion.config.ts
├── tsconfig.json
│
├── .agents/
│   └── skills/                      # Shared across Antigravity, Codex, Claude Code
│       ├── remotion-*/              # Official remotion-dev/skills
│       ├── aatmbodh-analytics/      # Fetch & analyze previous IG Reels
│       ├── aatmbodh-script/         # Devanagari modern Hindi, loop/single/dialogue, <= 1:15 rule
│       ├── aatmbodh-storyboard/     # 2.5D camera presets, scenes, SFX cues
│       ├── aatmbodh-qa/             # Automated tester & 3:4 IG grid crop check
│       └── aatmbodh-release/        # Keyword research, strict metadata, Drive upload
│
├── studio/                          # Persistent studio memory & config (survives across chats)
│   ├── voices.json                  # Central ElevenLabs modelId ("eleven_v4_turbo") & character voiceIds
│   ├── strategy.json                # Pillar mix, script formats (loop/single/dialogue), hook pool
│   ├── state.json                   # Next episode #, rotation cursor, active series, pending revisions
│   └── episode_log.json             # History of all episodes (prevents repeats & tracks series)
│
├── analytics/                       # Performance feedback loop
│   ├── prev_reels_analysis.md       # Human- & AI-readable learnings (what worked / went wrong)
│   ├── next_clues.json              # Structured clues written by Analytics Subagent for next episode
│   └── ig_reels_raw.json            # Latest raw metrics fetched from IG Graph API
│
├── assets/                          # Shared reusable cross-platform assets (zero repeat cost)
│   ├── music/                       # ElevenLabs-generated loopable mood tracks (cached once)
│   ├── sfx/                         # ElevenLabs-generated Sanatan cues (shankh, bell, whoosh, etc.)
│   └── fonts/                       # Bold Devanagari fonts (captions & thumbnails)
│
├── public/                          # Remotion staticFile() mount (symlinks/synced assets for renders)
│   └── brand/
│       └── aatmbodh_logo.png
│
├── src/                             # Shared Remotion + SVG engine (COMMON CORE)
│   ├── Root.tsx                     # Registers Shorts (9:16), Long-form (16:9), & Thumbnail comps
│   ├── common/
│   │   ├── theme.ts                 # Aatmbodh palette (deep teal, antique gold, cream) & typography
│   │   ├── camera/
│   │   │   ├── Camera25D.tsx        # Virtual 2D camera (pushIn, pullOut, pan, shot/reverse-shot)
│   │   │   └── ParallaxLayer.tsx    # Multiplane depth wrapper (0.2 background .. 1.25 foreground)
│   │   ├── characters/
│   │   │   ├── CharacterRig.tsx     # Reusable lineless SVG puppet rig (idle, walk, talk, gestures)
│   │   │   ├── faces.ts             # Expression swaps (calm, smile, shock, serious, sorrow)
│   │   │   └── presets/             # Krishna, Rishi, Warrior, Youth, Elder, Woman, etc.
│   │   ├── scenes/
│   │   │   ├── SkyBackdrop.tsx      # Time-of-day sky morph (dawn/day/dusk/night/golden)
│   │   │   ├── Sunbeams.tsx
│   │   │   ├── Particles.tsx        # Fireflies, dust motes, embers, falling leaves
│   │   │   ├── Landscapes.tsx       # Dunes, meadow, hills, ashram, temple silhouettes
│   │   │   └── CastShadow.tsx       # Mirrored long ground shadows
│   │   ├── explainers/
│   │   │   ├── Seesaw.tsx           # Balance/dilemma metaphor visual
│   │   │   ├── MapOutline.tsx       # SVG stroke-draw map + pulsing pin
│   │   │   ├── Timeline.tsx
│   │   │   └── ShlokaCard.tsx       # Sanskrit shloka + Devanagari meaning overlay
│   │   └── brand/
│   │       ├── Captions.tsx         # Top-center Devanagari pill captions with gold highlights
│   │       ├── Watermark.tsx        # Subtle persistent corner emblem for Shorts
│   │       ├── LogoRevealCTA.tsx    # Golden magical glow + sparkles for Like/Follow CTA
│   │       ├── LongFormSting.tsx    # 2–2.5s animated logo sting (16:9 only)
│   │       └── ThumbnailBase.tsx    # 9:16 IG 3:4-grid-safe cover + 16:9 YouTube thumbnail
│   ├── templates/                   # 3 reusable pillar templates
│   │   ├── StoryPurana.tsx
│   │   ├── PhilosophyGita.tsx
│   │   └── VedaShloka.tsx
│   └── types/
│       └── episode.ts               # Shared TypeScript schemas (script, blocks, storyboard, metadata)
│
├── scripts/                         # Deterministic automation pipeline (called by any AI agent)
│   ├── new-episode.ts               # Scaffolds episodes/<timestamp>_<storyname>/
│   ├── tts-blocks.ts                # Groups contiguous speaker blocks -> ElevenLabs eleven_v4_turbo + cache
│   ├── mix-audio.ts                 # Stitches blocks + ducked music + SFX -> -14 LUFS master
│   ├── render.ts                    # Renders video (_vN) + thumbnail + IG 3:4 grid preview
│   ├── qa-tester.ts                 # Automated checks (duration, resolution, LUFS, Devanagari, frames)
│   ├── fetch-ig-analytics.ts        # Pulls IG Reels Insights -> analytics/ig_reels_raw.json
│   ├── upload-gdrive.ts             # Uploads episode folder (<timestamp>_<storyname>) to Drive ONLY
│   └── lib/                         # Shared helpers (cache hash, versioning, ffprobe, duration gate)
│
├── credentials/                     # Gitignored OAuth2 tokens (Google Drive, Meta/IG)
│
├── reference/                       # Optional folder for style reference videos
│   └── (existing reference .mp4)
│
└── episodes/                        # Per-episode workspaces (mirrors Google Drive 1:1!)
    └── 20261228-2215_<storyname>/
        ├── script.json              # Devanagari-only dialogue/narration lines + speaker tags
        ├── storyboard.json          # Scenes, camera presets, mood curve, SFX cues, CTA timing
        ├── custom/                  # Optional one-off SVG props/scenes unique to this episode
        ├── audio/
        │   ├── cache/               # Cached contiguous-speaker ElevenLabs MP3 + timestamps JSON
        │   ├── timestamps.json      # Unified episode-level word/caption timings
        │   └── master_v1.wav        # Final stitched & -14 LUFS mixed audio
        ├── renders/
        │   ├── <storyname>_v1.mp4   # Never overwritten — revisions create _v2, _v3...
        │   └── <storyname>_v2.mp4
        ├── thumbnails/
        │   ├── thumb_v1.png         # 9:16 (or 16:9 for long-form)
        │   └── grid_preview_v1.png  # 3:4 Instagram profile grid crop check
        ├── metadata/
        │   ├── youtube_v1.txt       # STRICT: title (with #) + description (with #) + tags only
        │   └── instagram_v1.txt     # STRICT: description/caption (with #) only
        └── qa/
            ├── report_v1.json       # Automated tester pass/fail report
            └── frames_v1/           # Spot-check keyframes extracted from rendered video
```

### Why This Structure Works Well
- **Strict Common vs Specific split:** Everything reusable lives under `src/common/` & `assets/`; anything unique to one story lives inside `episodes/<timestamp>_<storyname>/custom/`.
- **1:1 mirror with Google Drive:** Local folder name `<timestamp>_<storyname>` and versioned filenames `_v1`, `_v2`, `_v3` match Google Drive identically — no renaming confusion.
- **Engine-agnostic:** `AGENTS.md` + `.agents/skills/` + plain `scripts/` means Antigravity, Claude Code, and Codex all invoke the exact same deterministic pipeline.
- **Revision-safe & credit-safe:** Cached TTS blocks live inside `audio/cache/`, and old renders stay untouched whenever you ask for `_v2` or `_v3`.
- **No leaked secrets:** `.env` and `credentials/` are gitignored; `.env.example` documents every required variable.
