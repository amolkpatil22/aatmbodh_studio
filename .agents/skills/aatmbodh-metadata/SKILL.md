---
name: aatmbodh-metadata
description: Research trending YouTube and Instagram keywords separately for the episode topic and generate strictly formatted metadata files with nothing extra.
---

# Metadata & Keyword Research Rules — Aatmbodh Studio

## 1. Owner
- Built by the **Main Agent** right after the script/video is ready (never by `aatmbodh-analytics`, which only provides past-performance clues via `analytics/next_clues.json`).

## 2. Mandatory Pre-Metadata Trend Research
Before writing metadata for an episode, run **web research** separately for **Instagram** and **YouTube** focused on *this exact episode's topic*:
- Search trending Devanagari + Hinglish/English discovery queries (e.g. deity/story name, festival timing, viral Sanatan philosophy phrasing, common search questions).
- Check `analytics/next_clues.json` to reuse hashtag/angle styles that historically worked on Aatmbodh Studio.
- Pick a balanced hashtag mix: 2–3 broad niche tags + 3–4 topic-specific tags + 1–2 brand tags (avoid spammy irrelevant tags).

## 3. Strict File Formats (NOTHING ELSE ALLOWED)
Save versioned files under `episodes/<folder>/metadata/`:

### `youtube_vN.txt` (STRICT — Title + Description + Tags ONLY)
```text
TITLE:
<Compelling hook title in Hindi/modern mix with relevant #hashtags>

DESCRIPTION:
<Crisp value-packed description matching the video with relevant #hashtags>

TAGS:
<comma-separated high-intent YouTube search tags>
```
*(No extra notes, no timestamps checklist unless genuinely part of description, no commentary, no "CTA suggestions", nothing else.)*

### `instagram_vN.txt` (STRICT — Description with Hashtags ONLY)
```text
<Engaging Reel caption matching the video + natural question/CTA + relevant #hashtags>
```
*(Literally only the copy-paste description/caption with hashtags. Nothing else.)*

## 4. Quality Check
- Metadata must accurately reflect the actual video content (no misleading clickbait).
- Never overwrite `v1` when revising — save `youtube_v2.txt` / `instagram_v2.txt`.
