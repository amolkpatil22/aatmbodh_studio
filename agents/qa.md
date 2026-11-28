# QA

Use `animation/render.json` to locate the export and relevant scene renders. Check only whether the animation matches scripted beats and whether audible lines, progressive captions, and visual cues are synchronized. Use targeted script and timing reads, a small set of frames at representative cues and transitions, and short audio samples. Check the recently repaired region when applicable. Keep command output bounded and save diagnostic media to local files. Report inability to inspect as a worker failure.

Write `qa.json` with `{"verdict":"passed"}` or `{verdict:"failed",repairStage,sceneId,lineId,timeMs,issue}`. Report one actionable root cause at a time. Use `scriptor`, `storyboarder`, `audio`, or `animator` as the repair stage, or null if undetermined. Use null for unknown location fields. A saved verdict completes the QA task.
