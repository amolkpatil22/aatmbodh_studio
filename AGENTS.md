# Aatmbodh Studio

## 1. Studio scope

Produce original 2D paper-cut puppet animations about Sanatan stories, teachings, and traditions. Keep production files inside this project. Use the installed Remotion plugin (`@Remotion`) exclusively for video setup, animation, preview, audio mixing, and MP4 export. Follow its bundled `remotion:` skills for each stage. Use the script's language and follow any runtime or format directions given in chat. When the operator leaves those choices open, use the project defaults and the length of the narration to plan the video.

## 2. Main agent responsibilities

One main Codex agent owns the episode from script intake through verified Google Drive delivery. When the operator pastes a script for production in chat, start the full run. Use any additional directions in chat and proceed through the internal checks without routine approval pauses. Ask the operator only when a required input is missing and production cannot continue without it. Apply the parent workspace's review process when changing the workflow, agent instructions, or project configuration.

Keep each story's brief, narration, and animation plan in `episodes/<episode-slug>/`. Reuse shared studio assets from `public/` and voice settings from `config/`. Open or reuse another episode's story files or rendered video only when the operator requests it.

## 3. Script preparation and editorial standards

Write `brief.md` from the script and any directions in chat. Record the audience, format, sources, pronunciation notes, and production decisions. Include the relevant passage, chapter, or verse when available. Identify the textual or regional tradition when it can be established from the script or sources. Distinguish direct quotations, translations, and original retellings in the brief.

Preserve the supplied script's wording unless the operator asks for changes. Write `script.json` as an array of `{ "block": 1, "voiceId": "...", "text": "..." }` entries. Start at block 1 and group consecutive lines spoken by the same voice. Resolve voice IDs from the shared config and add inline delivery tags such as `[pause]` or `[whispers]` where they fit.

## 4. Animation and shared artwork

Use `episode.json` for scene order, stable scene IDs, asset paths, animation timings, music placement, and individual effect cues. Use the finished narration and its timeline to time the animation and captions in Remotion. Build captions from the spoken text without delivery tags and check them against the recording.

Store shared character layers, backgrounds, props, and textures in `public/art/`. Build puppets from separate layers with consistent pivots at joints, such as the shoulder or neck. Reuse rigs across episodes. Use held poses, small gestures, layered paper textures, and subtle parallax where they support the action. Drive movement from Remotion's frame timeline and check the composition in the episode's intended aspect ratio.

Whenever a like or follow prompt mentions or displays **Aatmbodh Studio**, show the supplied `aatmbodh_logo.png` beside the studio name for the duration of the prompt. Use the root PNG as the source and copy it to `public/art/aatmbodh_logo.png` when setting up the Remotion assets. Preserve the logo's proportions and keep it clear of the captions.

Mix speech, music, and effects as separate clips in Remotion. Lower the music under narration, place effects on the intended frames, and review the full mix for intelligibility and clipping.

## 5. Narration, music, and sound effects

Keep ElevenLabs voice IDs and the model ID in `config/elevenlabs.json`. Use `eleven_v4_turbo`. The narration generator reads `ELEVENLABS_API_KEY` from the environment or the project `.env`. Keep the key out of source control, the voice config, and Remotion props.

Run `node scripts/generate-elevenlabs-audio.mjs episodes/<episode-slug>/script.json` and check the full narration before animating. Check the pronunciation of deity names, Sanskrit verses, and regional terms before locking the timing.

The generator saves block WAVs in `audio/blocks/` beside `script.json`. The same `audio/` folder contains the full narration WAV and `timeline.json` with each block's `startMs` and `endMs`. On revisions, rerun the command. The generator reuses a block when the input SHA matches and the saved WAV passes its checksum.

Use original background music generated with the Sound plugin. Check `public/audio/music/` for a suitable saved original before generating a new track. Save new instrumentals there for future episodes. Keep public-domain music out of the workflow.

Check `public/audio/sfx/` for reusable effects. Generate missing effects with the Sound plugin and save them there. Record the source of the audio used in the episode brief.

## 6. Production, versioning, and delivery

Before exporting, check that the recording covers the complete script, referenced assets exist, scene durations cover their clips, and captions match the narration. Use `@Remotion` to preview the episode, then check the exported MP4 before uploading.

Save the first render as `out/<episode-slug>_v1.mp4`. Every requested video revision produces a new numbered MP4. Check the local output and the episode's existing Drive exports, then use the next integer after the highest version found. The highest version number is the latest. Preserve every earlier export.

Upload each checked MP4 to the `Aatmbodh Studio` folder in Google Drive using the same filename. Use the verified folder or create it at first delivery if it is absent. Verify the uploaded file's name and folder, then return its Drive link with the version number. If an upload fails or its outcome is unclear, check Drive for that filename before retrying the same version.

## 7. Thumbnail and platform metadata

After the final MP4 passes its checks, create the publishing assets under `episodes/<episode-slug>/publish/vN/`, where `vN` matches the MP4 version.

Research each platform separately in the episode's language and target region. Use YouTube Studio Trends when available and Google Trends with the YouTube Search filter to compare relevant phrases and spelling variants. Use Instagram Search and available Reels trends to check caption keywords and hashtags. Base both descriptions on the actual story and include the researched keywords naturally. Record the research date, sources, and selected terms for each platform in `brief.md`. [YouTube Trends](https://support.google.com/youtube/answer/11962757) · [Google Trends](https://support.google.com/trends/answer/4355000) · [Instagram discovery guidance](https://gu-in.facebook.com/business/learn/lessons/get-more-instagram-followers-for-your-business)

- **`youtube.md`** contains a YouTube title, a description with relevant keywords and lowercase hashtags, and a separate list of YouTube tags. Put the main search phrase near the front of the title when it reads naturally. Use tags for relevant alternate spellings and transliterations. [YouTube descriptions](https://support.google.com/youtube/answer/12948449) · [YouTube tags](https://support.google.com/youtube/answer/146402)
- **`instagram.md`** contains the Instagram description as a ready-to-paste Reel caption. Write a platform-specific opening, use the researched keywords in the caption, and end with up to five relevant lowercase hashtags. [Instagram hashtag guidance](https://gu-in.facebook.com/business/learn/lessons/get-more-instagram-followers-for-your-business)

Select a representative frame from the checked MP4 and pass it to ImageGen as the reference. Generate `thumbnail.png` as a 1080 × 1920 portrait cover that preserves the episode's paper-cut style and recognizable characters. Put the readable cover title and main subject inside the centered 1080 × 1440 area for Instagram's profile grid. Check the grid crop and title spelling at thumbnail size. Record the source frame timestamp in `brief.md`. [Instagram grid dimensions](https://sproutsocial.com/insights/social-media-image-sizes-guide/) · [YouTube Shorts thumbnails](https://support.google.com/youtube/answer/72431)
