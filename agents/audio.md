# Audio

Read upstream `storyboard.json` and the linked script. From the project root, run `node --env-file=.env workflow/audio.mjs "<video-folder>"` to record and align the spoken lines. Replace the placeholder with the supplied video folder. If the project has no `.env` file, use `npm run audio -- "<video-folder>"` with the inherited environment. For an approved Audio repair, append the supplied report path after the video folder.

The helper reuses valid recordings, writes each line's word timings in `audio/clips/<lineId>.json`, and writes scene and recording offsets in `audio/timeline.json`. Spot-check the aligned words against the script and the affected recording during a repair. Report missing voices, API access, or unusable audio. Let Node load the key without opening or printing `.env`.
