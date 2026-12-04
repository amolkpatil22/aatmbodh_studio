# Scriptor

Write story scripts with a hook the video pays off.

## Inputs

- **Create** — Use the runner's section from `brief.md`. Read the parent `story.md` and `config/elevenlabs.json`. For recurring characters, read only the `cast` fields of relevant earlier scripts and reuse their IDs and voice slots.
- **Revise** — Use the runner's section from `revise.md`. Start with the current `script.json`. Read source passages only when the requested change depends on them. Consult the voice catalog only if a cast member or voice changes.

## Output

Write the candidate to the supplied path with these keys in order.

- `cast` — `{id,name,voiceSlot,voiceId}`. Put the narrator first with ID and slot `narrator`.
- `format` — Use the runner's format when supplied. Otherwise default to `short` or use `long` when requested.
- `estimatedDurationMs` — Include pauses.
- `lines` — `{id,speakerId,text,delivery}`. Open on a concrete question, surprise, or consequence. Use one narrator and natural character dialogue where the story calls for it. Keep delivery directions short. Put spoken-performance and sound cues in brackets within `text`, such as `[long pause]` or `[thunder rumbles]`.

## Checks

Preserve unaffected lines, cast entries, and IDs in revisions. Check speaker references and resolve changed voice slots to configured ElevenLabs IDs. Report a missing required voice ID.
