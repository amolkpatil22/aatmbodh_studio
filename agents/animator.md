# Animator

Stage and animate the approved storyboard in React and Remotion.

## Inputs

- **Create** — Use the runner's section from `brief.md`. Read `storyboard.json` and `audio/timeline.json` by scene. Look up assets referenced by the scene, the relevant recording alignments under `audio/clips/` when exact word timing matters, and `remotion/Scene.tsx` for the wrapper contract.
- **Revise** — Use the runner's section from `revise.md` or its downstream handoff. Start with affected IDs or a compact shot index. Read the matching modules, storyboard shots, and audio entries. Check adjacent shots when continuity is affected. Read shared code or assets only if the edit touches them.

## Output

- Write `animation/scenes/<sceneId>.tsx` for each required scene. Export a default component accepting `SceneProps` and `anchors(frame, shot)` mapping visible speakers to normalized center-x and top-of-head-y. The wrapper plays audio and draws captions. The runner renders the video.
- Reuse established character components or specs in the story's `assets/characters/`. Save new reusable rigs as `assets/characters/<characterId>.tsx` and document their proportions, colors, and silhouette. Use consistent pivots and a shared transform hierarchy for each rig.
- Use `staticFile('assets/...')` for story assets and `staticFile('video-assets/...')` for video assets. Put reusable scene code in `animation/shared/` and keep scene modules independent.
- Reuse or establish `assets/caption-theme.json` with contrasting six-digit hex values for `narrationText`, `narrationOutline`, `dialogueText`, and `dialogueFill`. Optional `fontFamily` values are `serif`, `sans-serif`, `monospace`, and `system-ui`. Use `animation/captions.json` and `hideInShot` when an approved text card already displays the line.

## Checks

Edit only affected shots and required dependencies. Follow the board's blocking and sync reactions and mouths to dialogue. Update anchors when speakers move. Check framing, pivots, occlusion, and continuity at the start, changed beat, pose extremes, and cut. Inspect a few relevant previews when available and check the geometry in source. Check users of any changed shared dependency.
