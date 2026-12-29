---
name: aatmbodh-metadata
description: Research trending YouTube and Instagram keywords separately for the episode topic and generate strictly formatted, SEO-first metadata files with nothing extra.
---

# Metadata & Keyword Research Rules — Aatmbodh Studio

## 1. Owner
- Built by the **Main Agent** right after the script/video is ready (never by `aatmbodh-analytics`, which only provides past-performance clues via `analytics/next_clues.json`).

## 2. Mandatory Pre-Metadata Trend Research
Before writing metadata for an episode, run **web research separately** for **Instagram** and **YouTube** focused on *this exact episode's topic*:
- Search trending Devanagari + Hinglish/English discovery queries (deity/story name, relatable emotional pain point, search questions).
- Check `analytics/next_clues.json` to carry forward proven channel angles and avoid repeating past metadata mistakes.

## 3. Platform-Native SEO & Hashtag Rules (CRITICAL)
- **Captions & descriptions are the primary SEO surface** — NOT hashtag walls!
- **Never copy-paste identical copy across platforms.** Write YouTube and Instagram natively.
- **First-line rule (Instagram ~125 char cutoff; YouTube first ~125 chars):**
  - Put the primary searchable keyword + emotional curiosity line **before** the `"more"` cutoff.
  - Do **NOT** lazily echo the exact spoken hook word-for-word — add a fresh angle or context.
- **Clean Hashtags ONLY (3–5 tight relevant tags per platform):**
  - **Instagram:** **3–5 clean, niche-specific hashtags** (mix of Devanagari/Hinglish/English like `#Mahabharat #ShriKrishna #SanatanDharma #aatmbodhstudio`). **Zero** 25-tag spam walls, **zero** emojis inside hashtags (`#sanatandharma🚩🙏` is broken!), **zero** un-hashed keywords (`hindishorts`), and **NEVER leak `सब्सक्राइब`** inside Instagram captions!
  - **YouTube Shorts:** **`#Shorts` + 3–4 niche hashtags** in title/description + targeted comma-separated search tags in `TAGS`.
- **No engagement bait** (`"like for part 2"`, `"comment YES"`, `"tag 3 friends"`). Use one clean natural prompt aligned to the video (e.g. a genuine question or named-person share line).

## 4. Strict File Formats (NOTHING ELSE ALLOWED)
Save versioned files under `episodes/<folder>/metadata/`:

### `youtube_vN.txt` (STRICT — Title + Description + Tags ONLY)
```text
TITLE:
<SEO hook title with #Shorts and 1–2 niche #hashtags>

DESCRIPTION:
<Keyword-rich first 125 chars + crisp value matching the video + 3–5 #hashtags>

TAGS:
<comma-separated high-intent YouTube search tags>
```
*(No extra notes, no checklist, no commentary — nothing else.)*

### `instagram_vN.txt` (STRICT — Description with Hashtags ONLY)
```text
<Scroll-stopping SEO first line before 125 chars + crisp context + ONE natural non-bait CTA + 3–5 clean #hashtags>
```
*(Literally only the copy-paste description/caption with hashtags. Nothing else.)*

## 5. Quality Check
- Metadata must faithfully match the actual video content (no misleading clickbait).
- Never overwrite `v1` when revising — save `youtube_v2.txt` / `instagram_v2.txt`.
