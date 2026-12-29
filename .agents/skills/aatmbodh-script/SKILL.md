---
name: aatmbodh-script
description: Write modern, fast-paced, Devanagari-only Hindi scripts for Aatmbodh Studio Shorts (<= 1:15 est.) and Long-form YouTube videos (3-4 min), supporting Riddle Ladder storytelling, ElevenLabs v4 Turbo audio tags, loop, dialogue, shloka, and mini-series formats.
---

# Script Writing Rules — Aatmbodh Studio

## 1. Language & Script Policy (STRICT)
- **Narration language:** Modern, conversational, high-energy **Hindi**.
- **Spoken words MUST be Devanagari ONLY** — zero Latin words outside `[audio tags]`.
  - Write everyday English loanwords in **Devanagari**: `लाइक`, `कमेंट`, `सब्सक्राइब`, `फ़ॉलो`, `शेयर`, `स्टोरी`, `माइंडसेट`, `पॉइन्ट`, `लूप`, `लेसन`, `रूल`.
  - Write numbers cleanly in Devanagari words when helpful for natural TTS pronunciation (e.g. `तीन`, `एक सौ आठ`).
- **Exception — Inline ElevenLabs Audio Tags (`[...]`):** Supported on `eleven_v4_turbo` & `eleven_v4` (see Section 5). Pipeline automatically strips `[...]` tags before caption display & Devanagari QA validation.

## 2. Duration & Pacing Rules (STRICT)
- **Short-form (`9:16`, default):**
  - **Estimated script duration MAX `1:15` (`75s`)** — intentional `15s` buffer so real ElevenLabs audio never crosses **`1:30` (`90s`)**.
  - Sweet spot: `48–72s` (`~145–195` spoken Hindi words / `~850–1,150` chars, **excluding** `[audio tags]`).
  - **Fast, engaging pacing:** Zero fluff, zero slow greetings ("नमस्कार दोस्तों आज हम..."), zero unnecessary dead air.
- **Long-form (`16:9`, only when explicitly requested):**
  - Target final video **`3–4 minutes` (`180–240s`)**.
  - Estimated script target **`2:45–3:30` (`165–210s`)** (`~450–560` words / `~3,000–4,000` chars).
- **Over-duration rule:** If real TTS audio exceeds `90s` for a short, **TRIM the script** (never distort speech speed) and regenerate only the modified block(s).

## 3. Signature Storytelling Blueprint — The "Riddle Ladder" (Reference-Reel Craft)
Structure every top-performing story or concept as an escalating curiosity ladder (not a flat summary):
1. **Line 1 — Paradox / Famous "Why?" Hook (`0–3s`):** Start straight on a sharp contradiction or familiar phrase (*e.g. "उन्हें 'हारे का सहारा' क्यों कहते हैं? जवाब एक सवाल में छिपा है…"*). No intro card.
2. **Concrete Visual Rule / Test (`3–18s`):** Establish one memorable physical rule, prop, or challenge viewers can *picture* instantly (e.g. three arrows & one tree, a glowing leaf, a single shloka line).
3. **Twist & Physical Paradox (`18–38s`):** Flip expectation with a crisp metaphor/dilemma (`seesaw`, apparition/memory, visual clue revealed by `punchIn`).
4. **Quiet Emotional Climax (`38–58s`):** Drop pace and volume slightly (`[softly]`, `[serious]`, `[hushed tone]`) for the moral sacrifice, boon, or deepest philosophical realization. Respectful, zero gore — use symbolic imagery.
5. **Modern Anchor / Loop Seam (`58–72s`):** Connect the ancient truth to **today** (place/map, modern life struggle, or seamless `loop_script` seam straight back to Line 1) + crisp CTA triggering the **glowing golden logo reveal** (`ctaLogoReveal: true`).

## 4. Supported Script Formats
- **`single_short`:** Full Riddle Ladder → crisp modern takeaway → quick CTA.
- **`loop_script`:** Last spoken line flows grammatically and conceptually **right back into Line 1** for seamless re-watch looping! *(Keep CTA ultra-brief or weave it right before the loop seam.)*
- **`dialogue_drama`:** Multi-character exchange using `studio/voices.json` roles (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`). Never cast `female_older` while its `voiceId` is blank.
- **`shloka_explainer`:** Hook → authentic Sanskrit shloka (verified!) → simple modern Hindi decoding → real-life insight → CTA.
- **`mini_series`:** Connected multi-part arc tracked via `studio/state.json` (`activeSeries`).

## 5. ElevenLabs `eleven_v4_turbo` Audio Tags & Pause Choreography
Use inline English `[director tags]` sparingly — **they are performed, never spoken aloud, and automatically stripped from Hindi captions**:
- **Tone & emotion:** `[curious]`, `[warm]`, `[serious]`, `[determined]`, `[sad]`, `[hopeful]`, `[confident]`, `[nostalgic]`, `[tense]`, `[awe]`, `[gentle]`
- **Delivery & pacing:** `[building]`, `[softly]`, `[whispers]`, `[hushed tone]`, `[slowly]`, `[rushed]`
- **Subtle human reactions:** `[sighs]`, `[deep breath]`, `[chuckles]`, `[breath catches]`
- **Restraint rules:**
  - Max **1 tag per 1–2 sentences** (over-tagging sounds theatrical/unnatural).
  - Do **NOT** use SFX foley tags (`[gong]`, `[applause]`) — use our real cached `assets/sfx/` cues in `storyboard.json` instead!
  - **Pause choreography:** Use brisk `pauseAfterMs: 120–180` between normal lines. Reserve **one intentional `450–650 ms` beat** (plus inline `...`!) strictly **right before the big name/twist reveal** *(e.g. `नाम था... [slowly] बर्बरीक।`)*!

## 6. Mandatory Fact-Check, Evidence & Source Attribution (STRICT)
Whenever a script mentions **history, mythology, deities, lineages, dates, temple legends, Sanskrit shlokas, or scriptures**:
1. **Web-verify BEFORE writing:** Never rely on memory for chapter/parva/kanda/shloka numbers, Sanskrit wording, historical dates, or who said what. Run targeted web checks against reliable texts/translations.
2. **Zero invented verses or misattributed stories:**
   - Never fabricate a Sanskrit shloka or guess a chapter/verse number.
   - Distinguish **exact source type** in `script.json` → `sources[]` (required, minimum 1 verified entry):
     - **`scripture`** — exact text + `parva/kanda/adhyaya/shloka` (e.g. `श्रीमद्भगवद्गीता`, `अध्याय 2, श्लोक 47`).
     - **`historical`** — verified historical record, inscription, or scholarly source.
     - **`folk_tradition`** — regional / popular retelling or later Purana tradition (e.g. say *"लोक मान्यता के अनुसार…"* or *"पुराणों में वर्णित…"* — **never** falsely attribute a later/folk tale to Valmiki Ramayana or Vyasa's critical Mahabharata!).
     - **`philosophical_interpretation`** — modern reflection or moral lesson derived from a concept.
3. **Keep proof written on disk:** Save a concise `episodes/<folder>/sources_vN.md` summarizing each claim, its exact citation/verse, category, short proof excerpt, and verified `proofUrl` (keeps strict `youtube_vN.txt` / `instagram_vN.txt` untouched while giving ready proof for viewer comments!).
4. **If unverifiable, remove or soften:** If a claim or verse cannot be verified cleanly, **drop it** or explicitly qualify it rather than stating it as absolute fact.

## 7. "Visual-First" Scripting & `script.json` Checklist
- Write lines that invite **visual acting or metaphor** — add a `visualNote` mental cue when planning `storyboard.json` (never dry monologue paragraphs).
- Mark `highlightWords` on **1–2 punchy keywords per chunk** (nouns/twist verbs, not filler words like `का`, `है`, `के`).
- Keep `script.json` **line-based** (`tts-blocks.ts` merges consecutive same-speaker lines into contiguous blocks automatically).
- Proofread every Devanagari word, confirm `sources[]` is filled with zero `TODO`s (+ `sources_vN.md` written), verify `<= 75s` estimated duration (ignoring `[tags]`), and confirm zero stray Latin words outside `[...]`.
