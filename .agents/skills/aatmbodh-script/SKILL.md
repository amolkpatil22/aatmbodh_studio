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
1. **Draft 3–5 candidate hooks first** (internally) across distinct archetypes:
   - *Personal Unfairness / Karma Question* *(channel's #1 winner — ~4× share rate vs statements)*
   - *Paradox / Famous "Why?" Question*
   - *Contrarian / Myth-Bust* (respectful, never lecturing devotees)
   - *Concrete Stake / Number*
   - *Shloka Contradiction*
2. **Pick the strongest using the Pass/Fail Hook Checklist:**
   - **4–8 spoken words** (sharp, specific noun/pain point, zero throat-clearing).
   - **Three layers aligned on frame `0`:** Verbal line + Visual pattern-interrupt (character/prop/action — zero logo splash) + On-screen Devanagari pill readable **with sound OFF**.
   - **Resolves by `3s`** and **matches the real payoff** (zero bait-and-switch).

## 4. Viral Storytelling Blueprint — "Human Mirror + Riddle Ladder"
Every high-performing Reel optimizes for **interaction rate + likes/reach + DM shares + saves** (not passive watch time alone):
1. **Hook (`0–3s`):** 4–8 word unfairness/relationship/paradox question.
2. **Human Mirror *Before* Scripture (`3–10s`):** Make the viewer feel *"यह तो मेरी कहानी है!"* before introducing ancient text (relatable struggle, betrayal, patience, family karma — **never** preach or criticize devotees).
3. **Open-Loop Retention Staircase (`10–38s`):** Every `10–15s`, answer one mini-question and open the next (*"पर असली झटका अभी बाकी था…"*, *"यहीं पर सबसे बड़ा सवाल उठा…"*). Anchor abstract ideas in **concrete visual props/metaphors** (seesaw, glowing clue, apparition, map).
4. **Full-Circle Emotional Payoff (`38–60s`):** Drop pace/volume slightly (`[softly]`, `[serious]`, `[hushed tone]`) for the real answer, sacrifice, or Gita/Purana truth. **Always deliver the complete payoff inside *this* video** (respectful, zero gore).
5. **ONE Non-Bait CTA (`60–72s`):** Avoid fake `"पार्ट 2"` traps and avoid stacking 4 asks ("लाइक कमेंट शेयर फ़ॉलो सब करो") — **stacking dilutes every action** and engagement-bait phrasing suppresses reach!
   - Pick **ONE** primary ask matched to the video's emotion (rotate across episodes) and set `ctaLogoReveal: true`:
     - **Named-person DM Share** *(top cold-reach signal)*: *"इसे उस एक इंसान को शेयर करें जो आज चुपचाप सब सह रहा है।"*
     - **Save** *(courage/utility)*: *"इसे सेव कर लें — मुश्किल वक्त में यही बात काम आएगी।"*
     - **Relate / Like** *(top view driver on this channel)*: *"अगर आपने भी यह सच जिया है, तो दिल से लाइक करें।"*
     - **Stance / Binary Comment** *(high debate)*: *"कमेंट में लिखें — हाँ या ना?"* / *"1 या 2?"*
     - **Long-form bridge** *(YT Shorts only when a matching `16:9` exists)*: *"पूरी कहानी हमारे चैनल पर देखें।"*
   - *Rule:* Never put `"सब्सक्राइब"` in Instagram-only lines/captions!

## 5. Supported Script Formats
- **`single_short`:** Complete Human Mirror + Riddle Ladder → full payoff → single CTA. *(Default workhorse.)*
- **`loop_script`:** Last spoken line flows grammatically and conceptually **right back into Line 1** for seamless re-watch looping!
- **`dialogue_drama`:** Multi-character exchange using `studio/voices.json` roles (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`). Never cast `female_older` while its `voiceId` is blank.
- **`shloka_explainer`:** Hook → human mirror → verified Sanskrit shloka → crisp Hindi decoding → single CTA.
- **`mini_series`:** Use **sparingly** — only when an epic truly cannot fit under `90s` OR real viewer comments clearly ask for Part 2. Never as an artificial cliffhanger!

## 6. ElevenLabs `eleven_v4_turbo` Audio Tags & Pause Choreography
Use inline English `[director tags]` sparingly — **performed, never spoken aloud, and automatically stripped from captions & QA**:
- **Tone & emotion:** `[curious]`, `[warm]`, `[serious]`, `[determined]`, `[sad]`, `[hopeful]`, `[confident]`, `[nostalgic]`, `[tense]`, `[awe]`, `[gentle]`
- **Delivery & pacing:** `[building]`, `[softly]`, `[whispers]`, `[hushed tone]`, `[slowly]`, `[rushed]`
- **Subtle human reactions:** `[sighs]`, `[deep breath]`, `[chuckles]`, `[breath catches]`
- **Restraint rules:**
  - Max **1 tag per 1–2 sentences** (over-tagging sounds theatrical).
  - Do **NOT** use SFX foley tags (`[gong]`, `[applause]`) — use real cached `assets/sfx/` cues in `storyboard.json` instead.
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
*(Notice: 4–8 word question hook → human mirror → open loop → ancient proof → one 520 ms pause → quiet payoff → ONE non-bait named-person DM share CTA.)*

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

## 9. `script.json` Pre-TTS Checklist
- Line-based entries (`tts-blocks.ts` auto-merges contiguous same-speaker lines into blocks).
- `highlightWords`: 1–2 punchy nouns/twist verbs per chunk (never filler words like `का`, `है`, `के`).
- Zero Latin letters outside `[audio tags]`.
- Estimated duration `<= 75s` (Shorts, ignoring `[tags]`) / `165–210s` (Long-form).
- `sources[]` verified with zero `TODO` placeholders + `sources_vN.md` written.
