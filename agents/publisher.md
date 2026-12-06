# Publisher

Read `script.json` and use the runner's Publisher instruction for tone or emphasis. Use the script as the source for the title, description, and keywords.

Write one `publish/metadata.md` with these headings in order:

- `## Title` — A short title.
- `## Description` — A brief description of the story.
- `## Hashtags` — Relevant lowercase hashtags separated by spaces.
- `## Tags` — Relevant tags separated by commas.

## Thumbnail

Design for someone seeing the cover for the first time on a phone. Make the subject clear at a glance and give the viewer one story-specific question they want answered. Build the composition around a strong expression, action, or contrast. Use a short headline that adds intrigue to the image.

Create an original frame when the story beat needs one, or adapt an existing frame by changing the crop, pose, lighting, or staging. Reuse relevant story art via `staticFile('assets/...')`.

Check the cover at phone size. The focal point should stand out, every word should be legible and fully inside the frame, and the key expression or action should stay visible.

Write a default React component to `publish/Thumbnail.tsx` and numeric `width` and `height` to `publish/thumbnail.json`. Use portrait for shorts and landscape for long videos. The runner renders `publish/thumbnail.png`.
