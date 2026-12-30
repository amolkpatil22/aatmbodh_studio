---
name: aatmbodh-script
description: Write modern, fast-paced, Devanagari-only Hindi scripts for Aatmbodh Studio Shorts (<= 1:15 est.) and Long-form YouTube videos (3-4 min), combining viral hook/retention craft, channel analytics learnings, ElevenLabs v4 Turbo audio tags, Riddle Ladder structure, and strict fact-checking.
---

# Script Writing Rules — Aatmbodh Studio

## 1. Language & Script Policy (STRICT)
- **Narration language:** Modern, conversational, high-energy **Hindi**.
- **Spoken words MUST be Devanagari ONLY** — zero Latin words outside `[audio tags]`.
  - Write everyday English loanwords in **Devanagari**: `लाइक`, `कमेंट`, `सब्सक्राइब`, `फ़ॉलो`, `शेयर`, `स्टोरी`, `माइंडसेट`, `पॉइन्ट`, `लूप`, `लेसन`, `रूल`.
  - Write numbers cleanly in Devanagari words when helpful for natural TTS pronunciation (e.g. `तीन`, `एक सौ आठ`).
- **Exception — Inline ElevenLabs Audio Tags (`[...]`):** Supported on `eleven_v4_turbo` & `eleven_v4` (see Section 6). Pipeline automatically strips `[...]` tags before caption display & Devanagari QA validation.

## 2. Duration & Pacing Rules (STRICT)
- **Short-form (`9:16`, default):**
  - **Estimated script duration MAX `1:15` (`75s`)** — intentional `15s` buffer so real ElevenLabs audio never crosses **`1:30` (`90s`)**.
  - Sweet spot: `48–72s` (`~145–195` spoken Hindi words / `~850–1,150` chars, **excluding** `[audio tags]`).
  - **Fast, engaging pacing:** Zero fluff, zero slow greetings ("नमस्कार दोस्तों आज हम..."), zero dead air. **Short 6–12 word spoken sentences.**
- **Long-form (`16:9`, only when explicitly requested):**
  - Target final video **`3–4 minutes` (`180–240s`)**.
  - Estimated script target **`2:45–3:30` (`165–210s`)** (`~450–560` words / `~3,000–4,000` chars).
- **Over-duration rule:** If real TTS audio exceeds `90s` for a short, **TRIM the script** (never distort speech speed) and regenerate only the modified block(s).

## 3. Three-Layer Hook & Selection Gate (`0–3s` — Decides Everything)
1. **Draft 3–5 candidate hooks first** (internally), picking archetypes that fit the **story's actual conflict**:
   - *Paradox / Famous "Why?" Question*
   - *Personal Unfairness / Karma Question* (only when the story is genuinely about unfairness/karma — see `analytics/next_clues.json`)
   - *Contrarian / Myth-Bust* (respectful, never lecturing devotees)
   - *Concrete Stake / Number*
   - *Shloka Contradiction*
2. **Pick the strongest using the Pass/Fail Hook Checklist:**
   - **4–8 spoken words** (sharp, specific conflict, zero throat-clearing).
   - **Three layers aligned on frame `0`:** Verbal line + Visual pattern-interrupt (character/prop/action — zero logo splash) + On-screen Devanagari pill readable **with sound OFF**.
   - **Matches the exact question answered by the story** (zero bait-and-switch, zero copy-pasting the exact same sentence as `thumbnailTitle`).

## 4. Storytelling Blueprint — One Thread, Real Consequence, Earned Ending
Every high-performing Reel optimizes for **emotional resonance + interaction rate (likes/reach, DM shares, saves)** — **never** by ticking formula boxes disconnected from the plot:
1. **One Single Thread:** `title`, `hook`, `climax`, `payoff`, and `CTA` must **all** revolve around the **exact same single question**. If they ask 2–3 different questions, throw out the extra thread.
2. **Human Emotion — Never Forced Analogies:** Open with a relatable human feeling **inside the story itself** (betrayal, unfairness, pride, keeping a vow, hard trade-off, sacrifice). **Only** add a modern everyday example if a viewer would say *"yes, that is literally the exact same conflict."* Never staple an unrelated scenario (like lending rent money) onto a mythic tale.
3. **Escalation & Real Consequence:** Move briskly through open loops (*"पर असली झटका यह था…"*, *"यहीं सबसे बड़ी क़ीमत चुकानी पड़ी…"*). **Never stop at a dry transaction** (`"X ने Y दिया"`) — show the **turning point or cost** that makes the viewer feel why it mattered (and verify that consequence verse too!).
4. **Earned Ending (Zero Contradiction):** Every closing thought must follow **directly** from what the character **actually did and paid**. Never tack on a generic self-help tip that contradicts the story (e.g., if the hero refused to say no, never end with *"learn to say no"*). A sharp, emotionally true *"why"* reveal beats a forced life lesson every time.
5. **ONE Non-Bait CTA:** Avoid fake `"पार्ट 2"` traps and avoid stacking multiple asks (stacking dilutes every action). Pick **ONE** ask that **grows naturally out of the story's own dilemma/emotion** (never force a random yes/no template that doesn't fit the plot) and set `ctaLogoReveal: true`:
   - **DM Share:** *"इसे उस एक इंसान को शेयर करें जो…"* (only when relatable to someone specific).
   - **Save:** *"इसे सेव कर लें — …"* (only for real courage/practice/reference value).
   - **Like:** simple emotional resonance prompt.
   - **Story-grounded Comment Question:** ask a genuine debate/perspective question directly tied to the hero's real choice (e.g., *"ज़िद थी या महानता?"* — never a disconnected prompt).
   - **Long-form bridge** *(YT Shorts only when a matching `16:9` exists)*: *"पूरी कहानी हमारे चैनल पर देखें।"*
   - *Rule:* Never put `"सब्सक्राइब"` in Instagram-only lines/captions!

## 5. Supported Script Formats
- **`single_short`:** Complete single-thread story arc with real consequence + earned payoff + single CTA. *(Default workhorse.)*
- **`loop_script`:** Last spoken line flows grammatically and conceptually **right back into Line 1** for seamless re-watch looping!
- **`dialogue_drama`:** Multi-character exchange using `studio/voices.json` roles (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`). Never cast `female_older` while its `voiceId` is blank.
- **`shloka_explainer`:** Hook → relatable human conflict → verified Sanskrit shloka → crisp Hindi decoding → single CTA.
- **`mini_series`:** Use **sparingly** — only when an epic truly cannot fit under `90s` OR real viewer comments clearly ask for Part 2. Never as an artificial cliffhanger!

## 6. ElevenLabs `eleven_v4_turbo` Audio Tags & Pause Choreography
Use inline English `[director tags]` sparingly — **performed, never spoken aloud, and automatically stripped from captions & QA**:
- **Tone & emotion:** `[curious]`, `[warm]`, `[serious]`, `[determined]`, `[sad]`, `[hopeful]`, `[confident]`, `[nostalgic]`, `[tense]`, `[awe]`, `[gentle]`
- **Delivery & pacing:** `[building]`, `[softly]`, `[whispers]`, `[hushed tone]`, `[slowly]`, `[rushed]`
- **Subtle human reactions:** `[sighs]`, `[deep breath]`, `[chuckles]`, `[breath catches]`
- **Restraint rules:**
  - Max **1 tag per 1–2 sentences** (over-tagging sounds theatrical).
  - Do **NOT** use SFX foley tags (`[gong]`, `[applause]`) — check `assets/audio_catalog.json` first and use real cached `assets/sfx/` cues in `storyboard.json` instead (add missing cues and update the catalog if needed).
  - **Pause choreography:** Brisk `pauseAfterMs: 120–180` between normal lines; reserve **one intentional `450–650 ms` beat** (plus inline `...`) strictly right before the twist/reveal.

## 7. Gold-Standard Example Pattern (Reference Cadence Only — Never Copy Topic)
```text
L1 [curious]    ईमानदार इंसान को ही सबसे ज़्यादा तकलीफ़ क्यों मिलती है?            (140 ms)
L2              आप सच बोलते हैं, निभाते हैं… फिर भी धोखा आप ही खाते हैं।            (160 ms)
L3 [building]   पर असली झटका यह नहीं है… असली राज़ महाभारत में छिपा है।            (160 ms)
L4              युधिष्ठिर ने भी यही सवाल कृष्ण से पूछा था।                          (140 ms)
L5              उन्होंने कहा — धर्म का रास्ता छोटा नहीं होता।                       (520 ms) ← single reveal beat
L6 [softly]     लेकिन अंत में सुकून… केवल उसी को मिलता है जिसका मन साफ़ हो।         (180 ms)
L7 [warm]       अगर आपने भी यह सच जिया है, तो इसे उस एक दोस्त को शेयर करें।         (0 ms, ctaLogoReveal: true)
```
*(Notice: every single line serves ONE thread — zero bolted-on unrelated example, one 520 ms reveal beat, and an ending/CTA that follows directly from the story.)*

## 8. Mandatory Fact-Check, Evidence & Source Attribution (STRICT)
Whenever a script mentions **history, mythology, deities, lineages, dates, temple legends, Sanskrit shlokas, or scriptures**:
1. **Web-verify BEFORE writing:** Never rely on memory for chapter/parva/kanda/shloka numbers, Sanskrit wording, historical dates, or who said what.
2. **Zero invented verses or misattributions:** Populate required `script.json` → `sources[]` (minimum 1 verified entry):
   - **`scripture`** — exact text + `parva/kanda/adhyaya/shloka`.
   - **`historical`** — verified historical record or scholarly source.
   - **`folk_tradition`** — later Purana/regional retelling (say *"लोक मान्यता के अनुसार…"* — **never** attribute folk tales to Valmiki Ramayana or Vyasa's critical Mahabharata!).
   - **`philosophical_interpretation`** — modern reflection derived from a concept.
3. **Written proof on disk:** Save `episodes/<folder>/sources_vN.md` with claims, citations, excerpts, and verified `proofUrl` (keeps strict `youtube_vN.txt` / `instagram_vN.txt` clean).
4. **If unverifiable, remove or soften** — never present an unchecked claim as absolute fact.

## 9. `script.json` Pre-TTS Checklist & Mandatory Critic Subagent
- Line-based entries (`tts-blocks.ts` auto-merges contiguous same-speaker lines into blocks).
- `highlightWords`: 1–2 punchy nouns/twist verbs per chunk (never filler words like `का`, `है`, `के`).
- Zero Latin letters outside `[audio tags]`.
- Estimated duration `<= 75s` (Shorts, ignoring `[tags]`) / `165–210s` (Long-form).
- `sources[]` verified with zero `TODO` placeholders + `sources_vN.md` written (including consequence claims, not just the middle verse).
- **MANDATORY — Spawn Independent Script Critic (`aatmbodh-qa` Mode A):** Never trust your own self-review! Launch a fresh isolated subagent (`aatmbodh-qa` Mode A) giving it **ONLY** `title`, `thumbnailTitle`, and the plain numbered Hindi lines `l1..lN` (omit `sources[]`, research notes, and writer rationale). **Do NOT run `npm run tts:blocks` until it returns `PASS` with exact quoted `ANSWER_LINE` and `CTA_CHECK`.** If it returns `FAIL`, rewrite the flagged lines and re-run the critic subagent.
