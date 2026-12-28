---
name: aatmbodh-animation
description: Design 2D vector SVG scenes, reusable character rigs, 2.5D multiplane camera choreography, captions, and brand visuals in Remotion for Aatmbodh Studio.
---

# Animation, Visual & Camera Rules — Aatmbodh Studio

> Also consult the installed official **`remotion-dev/skills`** guidelines for Remotion timing, composition, layout, and rendering best practices.

## 1. Core Stack & Technical Standards
- **Remotion + React + TypeScript + SVG** (flat 2D vector puppet / storybook motion graphics — no heavy black outlines, soft gradients, subtle depth).
- **Frame rate:** **`30 fps`** default. **Always write animations time-based** (`t = frame / fps`), never hardcoded magic frame numbers, so changing FPS is a 1-line edit.
- **Resolutions:** Short-form `1080 × 1920` (`9:16`), Long-form `1920 × 1080` (`16:9`).

## 2. Brand Identity (`aatmbodh_logo.png`)
- Palette anchored to `src/common/theme.ts`: deep teal/emerald (`#032D2A` / `#06443F`), antique gold (`#E6B95C` / `#C99335`), peacock emerald (`#158478`), warm cream (`#F6EFE0`).
- Story mood palettes (`saffron_desert`, `emerald_forest`, `indigo_night`, `dawn_peach`, `cosmic_vedic`) shift skies/landscapes while brand accents keep the channel instantly recognizable.
- **Shorts Intro Rule:** **NO separate 1-second intro splash screen.** Start straight on the story hook at frame `0` with:
  - Subtle persistent corner `<Watermark />` (top corner, clear of captions & Reels UI).
  - Optional soft `0.4–0.6s` bansuri/chime audio cue layered **under** frame `0`.
- **CTA Magical Logo Reveal:** When narration says `लाइक / कमेंट / सब्सक्राइब / फ़ॉलो` (`ctaLogoReveal: true`), animate `<LogoRevealCTA />` with glowing radial gold aura, shimmer sweep, rising golden sparkles, and smooth spring/ease-in.
- **Long-form (`16:9`):** Optional `2–2.5s` `<LongFormSting />` placed right *after* a `5–8s` cold-open hook.

## 3. 2.5D Multiplane Camera Rules (`<Camera25D />` + `<ParallaxLayer />`)
Never leave the frame dead-static. Assign a camera preset + easing to every beat in `storyboard.json`:
- **`wide`:** Establishing two-shot / full stage.
- **`pushIn`:** Gentle continuous dolly-in (`1.0 → 1.08–1.16×`) on dialogue or dramatic pauses.
- **`pullOutReveal`:** Tight → wide reveal (e.g., revealing full environment or payoff).
- **`panLeft` / `panRight`:** Smooth glide across a wide world stage tracking character motion.
- **`closeUpLeft` / `closeUpRight`:** Shot / reverse-shot reframing onto the active speaker (sync to speaker change timestamps!).
- **`punchIn`:** Crisp snap-reframe to emphasize a visual clue or twist.
- **Multiplane depth multipliers:** Sky/sun/distant hills `0.2`, midground hills/temple `0.5`, characters/trees/props `1.0`, foreground grass/embers/dust `1.25`.
- **Easing:** Smooth `Easing.inOut(Easing.cubic)` or gentle damped springs — zero robotic linear starts/stops.

## 4. Character & Scene Reuse
- **Common Core first:** Always reuse `src/common/characters/CharacterRig.tsx`, `src/common/scenes/`, `src/common/explainers/` (`Seesaw`, `MapOutline`, `Timeline`, `ShlokaCard`), and `src/templates/`.
- **Episode-specific art:** Only put unique one-off SVGs (special deity icon, chariot, yajna kund, chakra diagram, custom prop) inside `episodes/<timestamp>_<storyname>/custom/`.
- **Speaking animation:** Drive mouth open/close & subtle head/hand gesture from active block speaker timestamps.
- **Respectful visuals:** Never draw gore or graphic violence — represent sacrifices/battles symbolically (golden halo, flower garlands, light burst, silhouettes).

## 5. Devanagari Caption Rules (`<Captions />`)
- **Short-form (`9:16`):** Place **top-center** (~`11–14%` from top, strictly clear of bottom Reels/Shorts UI and character bodies).
- **Long-form (`16:9`):** Lower-center safe zone (~`10–12%` from bottom).
- **Style:** Dark translucent rounded pill, bold Devanagari font (`Noto Sans Devanagari` / `Hind`), **2–5 words per chunk**, warm cream/white text with **1–2 antique-gold highlighted keywords**, strictly synced to `audio/timestamps.json`.
