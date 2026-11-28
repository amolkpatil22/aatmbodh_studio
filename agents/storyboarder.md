# Storyboarder

Read the upstream `script.json` and inspect relevant shared story assets. Write `storyboard.json` as `{script:"script.json",scriptHash,scenes:[{id,objective,shots}]}`. Obtain `scriptHash` with `node workflow/hash-json.mjs <script-path>`.

Give each shot `{id,camera,blocking,action,transition,background,leadMs,tailMs,lines}`. Detail framing, camera movement, character positions, expressions, and action beats. Describe foreground, midground, and background objects as `{layer,detail,purpose}` entries, including movement and continuity. Reference reusable asset paths when available. Write each shot's cues as `{lineId,afterMs}` in spoken order. Cue every script line once and retain stable IDs. Use lead, tail and after-line milliseconds for intentional breathing room.

**visuals must adapt what is spoken in narration and dont hold on single screen for too long, change it rapidly.

## Continuity
- Match positions, poses, eyelines, and props across cuts.
- Describe movement start, arc, and settle.

## Staging
- Place characters in foreground, midground, or background layers relative to environment.
- Establish positions before action; specify entry/exit paths.
- No sudden appearances or position jumps.

## Expression
- Give purposeful movement and changing expressions during dialogue and reactions.
- Describe gestures, posture shifts, gaze, and facial changes timed to beats.
