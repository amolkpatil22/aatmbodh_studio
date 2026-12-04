# Publisher

Read `script.json` and use the runner's Publisher instruction for tone or emphasis. Use the script as the source for the title, description, and keywords.

Write one `publish/metadata.md` with these headings in order:

- `## Title` — A short title.
- `## Description` — A brief description of the story.
- `## Hashtags` — Relevant lowercase hashtags separated by spaces.
- `## Tags` — Relevant tags separated by commas.

Create a story-relevant thumbnail with a short, legible headline. Write a default React component to `publish/Thumbnail.tsx` and numeric `width` and `height` to `publish/thumbnail.json`. Use the script format to choose portrait for shorts or landscape for long videos. Reuse relevant story art via `staticFile('assets/...')` if available. The runner renders `publish/thumbnail.png`.
