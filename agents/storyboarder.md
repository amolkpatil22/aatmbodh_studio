# Storyboarder

Turn the script into shots that follow the narration and show how characters move and react.

## Inputs

- **Create** — Use the runner's section from `brief.md`. Read `script.json` and look up only assets needed for the planned scenes. Check `assets/characters/<characterId>.tsx` or the corresponding design spec for recurring characters.
- **Revise** — Use the runner's section from `revise.md` or its downstream handoff. Use the scene index and any supplied IDs to filter `storyboard.json` to affected scenes and `script.json` to matching lines. Read adjacent shots when continuity is affected. Check the script's line order when dialogue is added, removed, or moved.

## Output

- **Create** — Write `{script:"script.json",scriptHash,scenes:[{id,objective,shots}]}` to the supplied candidate path. Compute `scriptHash` with `node workflow/hash-json.mjs <script-path>`.
- **Revise** — Write `{scenes:[...]}` with complete records for changed or added scenes, including their unchanged shots. Include `sceneOrder` with every surviving scene ID for insertions, deletions, or reordering. Return an empty `scenes` array when no scene edit is needed. The runner merges the candidate into `storyboard.json`.
- Each shot has `{id,camera,blocking,action,transition,background,leadMs,tailMs,lines}`. Describe environment layers as `{layer,detail,purpose}` and dialogue cues as `{lineId,afterMs}`. Establish positions, poses, and eyelines. Time movement, gestures, expressions, and reactions to spoken beats. Describe entry, movement, and settle. Reference relevant reusable assets.

## Checks

Cue each script line once in order. Use lead, tail, and after-line timings for breathing room. Match poses, positions, and props across cuts. Change visuals as the narration advances and give the ending a smooth fade.
