---
name: aatmbodh-script
description: Write modern, fast-paced, Devanagari-only Hindi scripts for Aatmbodh Studio Shorts (<= 1:15 est.) and Long-form YouTube videos (3-4 min), supporting single, loop, dialogue, shloka, and mini-series formats.
---

# Script Writing Rules — Aatmbodh Studio

## 1. Language & Script Policy (STRICT)
- **Narration language:** Modern, conversational, high-energy **Hindi**.
- **Devanagari ONLY everywhere** — zero Latin letters allowed in spoken text or captions.
  - Write everyday English loanwords in **Devanagari**: `लाइक`, `कमेंट`, `सब्सक्राइब`, `फ़ॉलो`, `शेयर`, `स्टोरी`, `माइंडसेट`, `पॉइन्ट`, `लूप`, `लेसन`, `रूल`.
  - Spell numerals cleanly in Devanagari words when helpful for natural TTS pronunciation (e.g. `तीन`, `एक सौ आठ`).

## 2. Duration & Pacing Rules (STRICT)
- **Short-form (`9:16`, default):**
  - **Estimated script duration MAX `1:15` (`75s`)** — intentional `15s` buffer so real ElevenLabs audio never crosses **`1:30` (`90s`)**.
  - Target ~`155–210` Hindi words (`~900–1,200` chars at brisk `~2.4–2.8 words/sec`).
  - **Fast, engaging pacing:** Zero fluff, zero slow greetings ("नमस्कार दोस्तों आज हम..."), zero unnecessary pauses.
- **Long-form (`16:9`, only when explicitly requested):**
  - Target final video **`3–4 minutes` (`180–240s`)**.
  - Estimated script target **`2:45–3:30` (`165–210s`)** (~`450–560` words / `~3,000–4,000` chars).
- **Over-duration rule:** If real TTS audio exceeds `90s` for a short, **TRIM the script** (never distort speech speed) and regenerate only the modified block(s).

## 3. Supported Script Formats
- **`single_short`:** Cold-open hook → escalating mystery/story → crisp twist/reveal → modern takeaway → quick CTA.
- **`loop_script`:** Ending sentence flows grammatically and conceptually **right back into line 1** for seamless re-watch looping! *(Keep CTA ultra-subtle or weave it right before the loop seam.)*
- **`dialogue_drama`:** Multi-character exchange using `studio/voices.json` roles (`narrator`, `krishna`, `male_young`, `male_adult`, `male_older`, `female_young`, `female_adult`).
- **`shloka_explainer`:** Hook → authentic Sanskrit shloka (verified!) → simple modern Hindi decoding → real-life insight → CTA.
- **`mini_series`:** Connected multi-part story tracked via `studio/state.json` (`activeSeries`).

## 4. Hook & Retention Blueprint
- **Line 1 (0–3s):** Start straight on a **paradox, sharp question, or shocking moment**. No intro card, no channel welcome.
- **Beat changes every `5–8s`:** New fact, visual gag/metaphor, camera shift, or speaker switch.
- **Respectful accuracy:** Keep Sanatan Dharma stories, Vedic references, and Sanskrit shlokas respectful, culturally accurate, and non-gore (use symbolic imagery for battle/sacrifice).
- **CTA line (when included):** Short, punchy, triggers the **glowing golden logo reveal** (`लाइक`, `कमेंट`, `सब्सक्राइब`, `फ़ॉलो`). Place `ctaLogoReveal: true` on that line.

## 5. `script.json` Output Format (Always Line-Based)
- Keep lines cleanly separated in `script.json` (makes editing, SFX cues, and storyboarding effortless).
- **`tts-blocks.ts`** automatically merges consecutive lines sharing the same `speaker` into contiguous audio blocks for natural ElevenLabs flow.
- Only use speaker IDs configured with a non-empty `voiceId` in `studio/voices.json` (currently `female_older` is empty — do NOT cast it until assigned).
- Proofread **every word** for Devanagari spelling, natural punctuation (`।`, `,`, `?`, `!`, `…`), and `<= 75s` estimate **before** calling ElevenLabs TTS.
