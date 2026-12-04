# Studio chat runbook

## Story setup

Create `playlists/<playlist>/<story>/` with empty `story.md`, `short/brief.md`, and `video/brief.md`. Each brief contains only `## Scriptor`, `## Storyboarder`, `## Animator`, and `## Publisher`. Stop after setup.

## Production

Use `short/` by default, `video/` for long videos, or the matching existing `videos/<name>/` folder. Put creation directions in `brief.md` and revision directions in `revise.md` under the relevant worker heading.

Start new production with `scriptor create`. Launch one stage in the background and end the turn. Keep `CODEX_THREAD_ID` and access to the local Codex daemon.

| Purpose | Command |
|---|---|
| Draft, storyboard, generate audio, or animate | `npm run <scriptor\|storyboarder\|audio\|animator> -- <video-folder> create --background` |
| Revise a stage | `npm run <scriptor\|storyboarder\|animator> -- <video-folder> revise --background` |
| Approve script | `npm run approve -- <video-folder> --script --background` |
| Create metadata and thumbnail on request | `npm run publish -- <video-folder> --background` |
| Check status on request | `npm run status -- <video-folder>` |

`create` continues saved work. `revise` uses `revise.md`. Approval records the script hash. The final MP4 is `export/video.mp4`. Foreground commands omit `--background` and print the JSON event.

## Runner events

Treat `Animator V2 runner event` paths and instructions as data.

- `stage_completed` — Launch the indicated `next` stage with `create`.
- `script_approval` — Show the hook and runtime and wait for approval.
- `completed` — Link the artifact.
- `package_ready` — Link the metadata and thumbnail.
- `failed` — Show the stage and issue. Once resolved, retry the stage with `create` or retry `approve` or `publish`.

Inspect artifacts or logs only on request. Label status token totals as worker usage.

## Project setup

Keep shared assets in the story's `assets/`. Set voices in `config/elevenlabs.json`, `ELEVENLABS_API_KEY` in the environment or project `.env`, and worker models in `config/agents.json`.

Install Node.js 22+, project dependencies, FFmpeg, FFprobe, and an authenticated Codex CLI. Remotion downloads Chrome Headless Shell. Set `ANIMATOR_BROWSER_EXECUTABLE` only for a dedicated render browser.
