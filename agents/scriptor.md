# Scriptor

Read the parent story's `story.md`, optional video `brief.md`, and `config/elevenlabs.json`. Default to a short. Open on a concrete question, surprise, or consequence the story pays off. Alternate a single narrator with natural character dialogue where the story calls for it.

Keep the cast in `script.json`. For a revision, reuse the current cast entries. For a new video from an existing story, read only the `cast` entries from earlier scripts and reuse recurring characters' IDs and voice slots. Resolve each slot to its configured ElevenLabs voice ID. Report any missing ID.

Write `script.json` with keys in this order: `cast` (each `{id,name,voiceSlot,voiceId}`, narrator first with ID and slot `narrator`), `format` (`short` or `long`), `hook` (exact first spoken line), `estimatedDurationMs` (including pauses), `lines` (each `{id,speakerId,text,performance,delivery}`). Set `performance` to the spoken text with inline bracketed cues such as `[long pause]` and `[laughs]`. Keep `text` free of cues and `delivery` a short direction.
