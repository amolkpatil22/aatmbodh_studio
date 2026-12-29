import React from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { EpisodeRenderProps, StoryboardScene } from '../types/episode';
import { Camera25D } from '../common/camera/Camera25D';
import { ParallaxLayer } from '../common/camera/ParallaxLayer';
import { SkyBackdrop } from '../common/scenes/SkyBackdrop';
import { Sunbeams } from '../common/scenes/Sunbeams';
import { Landscapes } from '../common/scenes/Landscapes';
import { Particles } from '../common/scenes/Particles';
import { CastShadow } from '../common/scenes/CastShadow';
import { CharacterRig } from '../common/characters/CharacterRig';
import { Seesaw } from '../common/explainers/Seesaw';
import { MapOutline } from '../common/explainers/MapOutline';
import { Timeline } from '../common/explainers/Timeline';
import { ShlokaCard } from '../common/explainers/ShlokaCard';
import { Captions } from '../common/brand/Captions';
import { Watermark } from '../common/brand/Watermark';
import { LogoRevealCTA } from '../common/brand/LogoRevealCTA';
import { LongFormSting } from '../common/brand/LongFormSting';
import { MOOD_PALETTES } from '../common/theme';

const SceneView: React.FC<{
  scene: StoryboardScene;
  isShort: boolean;
  activeSpeaker: string | null;
}> = ({ scene, isShort, activeSpeaker }) => {
  const palette = MOOD_PALETTES[scene.mood];
  const stageW = isShort ? 1080 : 1920;
  const stageH = isShort ? 1920 : 1080;
  const groundY = isShort ? 1560 : 940;

  return (
    <Camera25D
      preset={scene.camera}
      sceneStartSec={scene.startSec}
      sceneEndSec={scene.endSec}
      targetX={scene.cameraTargetX}
      targetY={scene.cameraTargetY}
      cameraFrom={scene.cameraFrom}
      cameraTo={scene.cameraTo}
      cameraShake={scene.cameraShake}
    >
      {/* Depth 0.2 — Sky & sun (overscanned to guarantee zero edge gaps on pans) */}
      <ParallaxLayer depth={0.2} bleed={1.16}>
        <SkyBackdrop mood={scene.mood} />
      </ParallaxLayer>

      {/* Depth 0.28 — Distant hills / temple / cosmos rings */}
      <ParallaxLayer depth={0.28} bleed={1.18}>
        <Landscapes mood={scene.mood} kind={scene.landscape} layer="far" />
      </ParallaxLayer>

      {scene.sunbeams && (
        <ParallaxLayer depth={0.35} bleed={1.18}>
          <Sunbeams color={palette.sun} opacity={palette.dark ? 0.08 : 0.14} />
        </ParallaxLayer>
      )}

      {/* Depth 0.55 — Midground hills, camp tents, trees */}
      <ParallaxLayer depth={0.55} bleed={1.18}>
        <Landscapes mood={scene.mood} kind={scene.landscape} layer="mid" />
      </ParallaxLayer>

      {/* Atmospheric particles behind foreground cards/explainers for crisp text legibility */}
      <ParallaxLayer depth={0.78} bleed={1.12}>
        <Particles kind={scene.particles} color={palette.particle} />
      </ParallaxLayer>

      {/* Depth 1.0 — Ground + characters + explainer props */}
      <ParallaxLayer depth={1.0} bleed={1.04}>
        <Landscapes mood={scene.mood} kind={scene.landscape} layer="ground" />

        {scene.explainer && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: isShort ? '26%' : '18%',
              height: isShort ? '42%' : '56%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 18,
            }}
          >
            {scene.explainer.type === 'seesaw' && (
              <Seesaw
                leftLabel={scene.explainer.leftLabel}
                rightLabel={scene.explainer.rightLabel}
                tiltDeg={scene.explainer.tiltDeg}
                startSec={scene.startSec}
              />
            )}
            {scene.explainer.type === 'map' && (
              <MapOutline
                label={scene.explainer.label}
                sublabel={scene.explainer.sublabel}
                pinX={scene.explainer.pinX}
                pinY={scene.explainer.pinY}
                startSec={scene.startSec}
              />
            )}
            {scene.explainer.type === 'shloka' && (
              <ShlokaCard
                sanskrit={scene.explainer.sanskrit}
                source={scene.explainer.source}
                meaningHindi={scene.explainer.meaningHindi}
                startSec={scene.startSec}
              />
            )}
            {scene.explainer.type === 'timeline' && (
              <Timeline items={scene.explainer.items} startSec={scene.startSec} />
            )}
          </div>
        )}

        <svg
          viewBox={`0 0 ${stageW} ${stageH}`}
          width="100%"
          height="100%"
          style={{ position: 'absolute', inset: 0, zIndex: 20 }}
        >
          {scene.characters.map((ch) => {
            const cx = ch.x * stageW;
            const charScale = ch.scale * (isShort ? 1.55 : 1.15);
            const isSpeaking =
              !ch.ghost && Boolean(ch.speaker) && ch.speaker === activeSpeaker;
            return (
              <React.Fragment key={ch.id}>
                {!ch.ghost && (
                  <CastShadow
                    x={cx}
                    y={groundY}
                    width={150 * charScale}
                    longShadow={ch.longShadow}
                    facing={ch.facing}
                  />
                )}
                <CharacterRig
                  preset={ch.preset}
                  x={cx}
                  y={groundY}
                  scale={charScale}
                  facing={ch.facing}
                  expression={ch.expression}
                  pose={isSpeaking && ch.pose === 'idle' ? 'talk' : ch.pose}
                  speaking={isSpeaking}
                  showHalo={ch.showHalo}
                  ghost={ch.ghost}
                />
              </React.Fragment>
            );
          })}
        </svg>
      </ParallaxLayer>

      {/* Depth 1.25 — Foreground grass silhouettes moving faster for genuine 2.5D storybook depth */}
      <ParallaxLayer depth={1.25} bleed={1.12}>
        <Landscapes mood={scene.mood} kind={scene.landscape} layer="foreground" />
      </ParallaxLayer>
    </Camera25D>
  );
};

export const EpisodeRenderer: React.FC<EpisodeRenderProps> = ({
  script,
  storyboard,
  timestamps,
  audioSrc,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isShort = storyboard.format === 'short';

  const activeWord = timestamps.words.find(
    (w) => t >= w.startSec && t <= w.endSec + 0.08,
  );
  const activeSpeaker = activeWord?.speaker ?? null;

  const sceneIdx = (() => {
    const idx = storyboard.scenes.findIndex((s) => t >= s.startSec && t < s.endSec);
    return idx >= 0 ? idx : storyboard.scenes.length - 1;
  })();
  const scene = storyboard.scenes[sceneIdx];
  const prevScene = sceneIdx > 0 ? storyboard.scenes[sceneIdx - 1] : null;
  const crossfadeDur = scene.transition === 'crossfade' ? (scene.transitionDurSec ?? 0.45) : 0;
  const elapsedInScene = t - scene.startSec;
  const showCrossfade = Boolean(prevScene) && crossfadeDur > 0 && elapsedInScene >= 0 && elapsedInScene < crossfadeDur;
  const blendAlpha = showCrossfade ? Math.min(1, Math.max(0, elapsedInScene / crossfadeDur)) : 1;

  // Long-form (16:9) optional 2.2s brand sting right after a 6s cold-open hook
  const showLongSting = !isShort && t >= 6.0 && t < 8.2;

  return (
    <AbsoluteFill style={{ backgroundColor: MOOD_PALETTES[scene.mood].skyTop }}>
      {audioSrc && <Audio src={audioSrc.startsWith('http') ? audioSrc : staticFile(audioSrc)} />}

      {showCrossfade && prevScene && (
        <AbsoluteFill style={{ opacity: 1 }}>
          <SceneView scene={prevScene} isShort={isShort} activeSpeaker={activeSpeaker} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ opacity: blendAlpha }}>
        <SceneView scene={scene} isShort={isShort} activeSpeaker={activeSpeaker} />
      </AbsoluteFill>

      {scene.ctaLogoReveal && (
        <LogoRevealCTA
          startSec={scene.startSec}
          ctaText={scene.ctaText ?? 'लाइक • कमेंट • फ़ॉलो करें'}
        />
      )}

      {showLongSting && <LongFormSting />}

      {/* Zero-second persistent corner watermark on Shorts (no intro splash) */}
      {isShort && <Watermark seriesBadge={storyboard.showSeriesBadge ?? script.seriesLabel} />}

      {/* Synced Devanagari Hindi captions */}
      <Captions words={timestamps.words} format={storyboard.format} />
    </AbsoluteFill>
  );
};
