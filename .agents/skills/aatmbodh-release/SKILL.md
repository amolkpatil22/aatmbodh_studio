---
name: aatmbodh-release
description: Version files safely, upload approved episode packages to Google Drive ONLY (never YouTube or Instagram), and update studio memory files for future chats.
---

# Release, Versioning & Google Drive Rules — Aatmbodh Studio

## 1. Upload Scope (STRICT)
- **Upload to Google Drive ONLY** (into the existing `Aatmbodh Studio` folder specified by `GDRIVE_FOLDER_ID` in `.env`).
- **DO NOT upload to YouTube or Instagram.** Never add auto-publish logic unless the user explicitly changes this rule in a future request.

## 2. Folder Naming & Versioning (1:1 Local ↔ Drive Mirror)
- **Episode folder name:** **`<timestamp>_<storyname>`** (UTC/local `YYYYMMDD-HHmm_<slug>`, e.g. `20261228-2245_khatu-shyam-rahasya`) — sorting descending puts the newest story at the top.
- **File versioning:** Always end output files with **`_v1`, `_v2`, `_v3`, ...** (**higher = latest**).
  - Never overwrite or delete earlier versions when revising — always increment to the next version!
  - Video: `<storyname>_vN.mp4`
  - Thumbnail: `thumb_vN.png` (+ `grid_preview_vN.png` for Shorts)
  - Metadata: `youtube_vN.txt`, `instagram_vN.txt` (strict format)

## 3. Pre-Upload Gate
- Confirm **`aatmbodh-qa` returned `PASS`** on version `N` before uploading.

## 4. Upload Command
```bash
npm run drive:upload -- --episode <timestamp>_<storyname>
```
- Uses **OAuth2 user credentials** (`credentials/gdrive-oauth-client.json` + `credentials/gdrive-token.json` generated once via `npm run drive:auth`).
- Creates (or reuses on revision) the `<timestamp>_<storyname>` subfolder inside `GDRIVE_FOLDER_ID` and uploads the latest `_vN` artifacts without deleting older versions on Drive.

## 5. Post-Upload Memory Update (REQUIRED)
After upload succeeds:
1. Update `studio/episode_log.json` (append episode or bump `latestVersion` on revision; keep `usedTopics` updated).
2. Update `studio/state.json` (advance `nextEpisodeNumber` & `rotationCursor`, update `activeSeries`, `lastEpisodeFolder`, `lastUpdated`).
3. Reply to the user with:
   - Exact Drive subfolder name & link
   - Uploaded versioned filenames
   - Short reminder to review before manually posting to YouTube / Instagram.
