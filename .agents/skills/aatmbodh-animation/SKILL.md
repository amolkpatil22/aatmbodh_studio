---
name: aatmbodh-animation
description: Design 2D vector SVG scenes, reusable character rigs, 2.5D multiplane camera choreography, smooth cross-dissolves, visual metaphors, captions, and brand visuals in Remotion for Aatmbodh Studio.
---

# Animation, Visual & Camera Rules — Aatmbodh Studio

> Also consult the installed official **`remotion-dev/skills`** guidelines for Remotion timing, composition, layout, and rendering best practices.

## 1. Core Stack & Technical Standards
- **Remotion + React + TypeScript + SVG** (flat 2D vector puppet / storybook motion graphics — lineless rounded shapes, soft depth, subtle gradients, clean folk-storybook silhouette).
- **Frame rate:** **`30 fps`** default. **Always write animations time-based** (`t = frame / fps`), never hardcoded magic frame numbers.
- **Resolutions:** Short-form `1080 × 1920` (`9:16`), Long-form `1920 × 1080` (`16:9`).

## 2. Brand Identity (`aatmbodh_logo.png`)
- Palette anchored to `src/common/theme.ts`: deep teal/emerald (`#022826` / `#07433E`), antique gold (`#E2B04A` / `#F7D77F`), peacock emerald (`#158478`), warm cream (`#F8F0DC`).
- **Shorts Intro Rule:** **NO separate 1-second intro splash screen.** Start straight on the story hook at frame `0` with:
  - Subtle persistent corner `<Watermark />` (top corner, clear of captions & Reels UI).
  - Soft `0.4–0.6s` bansuri/chime cue layered **under** frame `0` (zero delay to narration).
- **CTA Magical Logo Reveal:** When narration asks to `लाइक / कमेंट / सब्सक्राइब / फ़ॉलो` (`ctaLogoReveal: true`), render `<LogoRevealCTA />` with glowing golden halo, rotating dashed ring, shimmer sweep, orbiting sparks, and golden pill CTA.
- **Long-form (`16:9`):** Optional `2–2.5s` `<LongFormSting />` right *after* a `5–8s` cold-open hook.

## 3. 2.5D Multiplane Camera Choreography (Reference-Reel Pacing)
Never leave a frame dead-static or monotonous:
- **Shot-pacing rule:** Reframe or shift camera **every `3.0–4.5` seconds** maximum on Shorts (`5–7s` on Long-form).
- **Dialogue shot/reverse-shot:** Automatically alternate **`wide` → `closeUpLeft` → `closeUpRight` → `wide`** on speaker turns inside the same stage so viewers feel conversational energy.
- **Reserve `punchIn` for the twist clue:** Use snappy `punchIn` *only* on the key visual reveal (e.g. glowing leaf under foot, hidden symbol, key shloka word).
- **Camera presets (`<Camera25D />`):**
  - `wide` (establishing two-shot), `pushIn` (gentle dolly-in during tension/pause), `pullOutReveal` (tight → wide payoff), `panLeft` / `panRight` (tracking across stage), `closeUpLeft` / `closeUpRight` (active speaker), `punchIn` (snap reveal).
- **Multiplane depth multipliers (`<ParallaxLayer />`):** Sky/sun/distant hills `0.2`, midground hills/trees/tents `0.55`, atmosphere particles `0.78` (behind text cards!), characters/ground/props `1.0`.
- **Smooth scene transitions:** Use **`transition: "crossfade"` (`0.35–0.6s`)** between mood/location shifts (e.g., daylight meadow → starry indigo night) and **`transition: "cut"`** only for crisp same-stage shot/reverse-shot cuts!

## 4. "Show, Don't Just Stand & Talk" — Visual Metaphor Rules
Never park two characters idle for 60 seconds. Translate story beats into visual storytelling:
- **Balance / dilemma:** `<Seesaw />` tilting between opposing sides.
- **Memory / lineage / inner self:** Second character with `ghost: true` translucent apparition fading in behind the speaker.
- **Foreshadowing / subtle clue:** Keep a telltale detail across disguises (e.g., peacock feather peeking out of `brahmin` bun) or glow a key object with `showHalo`.
- **Geographic anchor / legend:** `<MapOutline />` SVG stroke-draw border + pulsing beacon pin.
- **Vedic / Gita teaching:** `<ShlokaCard />` or `<Timeline />` with particles kept behind the card.
- **Mood arc:** Shift `mood` along the story curve (`saffron_desert` → `emerald_forest` → `indigo_night` → `dawn_peach` → `aatmbodh_teal_gold`) so emotion is felt visually.
- **Respectful non-gore visuals:** Represent battle or sacrifice symbolically (golden glowing halo, marigold garlands, soft light bursts, long stretched ground shadows `longShadow: true`).
- **Common Core vs Custom:** Reuse `src/common/` & `src/templates/` first; put story-specific one-off SVGs (special chariots, weapons, state borders, yajna kund) inside `episodes/<timestamp>_<storyname>/custom/`.

## 5. Character Acting & Devanagari Captions
- **Character acting:** Drive `speaking` mouth oscillation from `audio/timestamps.json`; pair expressions (`calm`, `smile`, `serious`, `shock`, `sorrow`, `question`) and poses (`idle`, `walk`, `talk`, `namaste`, `pointLeft`, `pointRight`, `raiseHands`, `holdBow`, `holdGada`) to every emotional beat.
- **Captions (`<Captions />`):**
  - Short-form (`9:16`): **top-center** (~`11.5%` from top, strictly clear of bottom Reels/Shorts UI and character bodies).
  - Long-form (`16:9`): **lower-center** (~`10%` from bottom).
  - Dark translucent rounded pill, bold `Noto Sans Devanagari` (`800`), **2–5 words per chunk**, warm cream base with **brand-gold highlight** on `highlightWords` & active word. Never display `[audio tags]`!
