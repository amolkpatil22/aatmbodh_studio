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
}> = ({ scene, isShort }) => {
  const palette = MOOD_PALETTES[scene.mood];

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
      {/* Minimal backdrop stub — plug regenerated src/common/scenes/* components back in here */}
      <ParallaxLayer depth={0.14} bleed={1.24}>
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, ${palette.skyTop} 0%, ${palette.skyMid} 55%, ${palette.skyBottom} 100%)`,
          }}
        />
      </ParallaxLayer>

      {/* Depth 1.0 — Explainer props (plug regenerated src/common/characters/* & effects back in here) */}
      <ParallaxLayer depth={1.0} bleed={1.06}>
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
          <SceneView scene={prevScene} isShort={isShort} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ opacity: blendAlpha }}>
        <SceneView scene={scene} isShort={isShort} />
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
