---
name: aatmbodh-thumbnail
description: Design and validate high-CTR Devanagari thumbnails for Aatmbodh Studio Shorts (Instagram 3:4 grid safe zone) and Long-form YouTube videos (16:9).
---

# Thumbnail Rules — Aatmbodh Studio

## 1. Short-Form Cover (`1080 × 1920`, `9:16`) — Instagram Grid Safe Zone (CRITICAL)
Instagram's main profile grid center-crops `9:16` covers down to **`3:4` (`1080 × 1440`)**, slicing off **`~240 px` from the top** and **`~240 px` from the bottom**.

- **Hard Safe Zone for Title & Key Face/Art:**
  - Keep title strictly inside **`Y = 280 px` to `Y = 1100 px`** (horizontally padded **`80 px` left/right**).
  - Never place title near the top edge (`Y < 240 px` gets cut off on the IG grid!).
  - Never place title in the bottom `~450 px` (covered by Reels caption/audio UI in full-screen view AND partially cut on the grid!).
- **Grid Crop Verification:** Every render **must** also output `thumbnails/grid_preview_vN.png` (exact center `1080 × 1440` crop) so `aatmbodh-qa` and the user visually confirm zero cropping.

## 2. Long-Form Thumbnail (`1280 × 720`, `16:9`)
- Classic clean composition: bold left-or-top-aligned Devanagari hook (2–5 words max) + expressive hero character/symbol on the opposite side + high contrast background.

## 3. Copy & Design Rules
- **Devanagari ONLY** — crisp, bold font (`Noto Sans Devanagari` ExtraBold / `Hind` Bold).
- **2–5 punchy curiosity words** (never repeat the full long caption; complement the hook!).
- High foreground/background contrast: warm cream or antique gold title with subtle dark teal stroke/drop shadow over a clean atmospheric backdrop derived from the episode's hero frame.
- Subtle `aatmbodh_logo.png` badge placed safely inside the `3:4` zone (never clipped on the edge).
- **Versioning:** Always save as `thumbnails/thumb_vN.png` and `thumbnails/grid_preview_vN.png` — never overwrite previous versions.
