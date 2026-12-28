import React from 'react';
import { Composition, Still } from 'remotion';
import type { EpisodeRenderProps, ThumbnailRenderProps } from './types/episode';
import { StoryPurana } from './templates/StoryPurana';
import { PhilosophyGita } from './templates/PhilosophyGita';
import { VedaShloka } from './templates/VedaShloka';
import { ThumbnailBase } from './common/brand/ThumbnailBase';
import { SAMPLE_LONG_PROPS, SAMPLE_SHORT_PROPS } from './sampleData';

const EpisodeDispatcher: React.FC<EpisodeRenderProps> = (props) => {
  if (props.storyboard.pillar === 'philosophy_gita') {
    return <PhilosophyGita {...props} />;
  }
  if (props.storyboard.pillar === 'veda_shloka') {
    return <VedaShloka {...props} />;
  }
  return <StoryPurana {...props} />;
};

const defaultThumbShort: ThumbnailRenderProps = {
  title: 'सिर्फ़ तीन बाण का रहस्य!',
  mood: 'aatmbodh_teal_gold',
  characterPreset: 'krishna',
  format: 'short',
  seriesBadge: null,
};

const defaultThumbLong: ThumbnailRenderProps = {
  title: 'कर्म का असली अर्थ',
  mood: 'cosmic_vedic',
  characterPreset: 'krishna',
  format: 'long',
  seriesBadge: null,
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="AatmbodhShort"
      component={EpisodeDispatcher as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={360}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={SAMPLE_SHORT_PROPS as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const p = props as unknown as EpisodeRenderProps;
        const fps = p.storyboard?.fps || 30;
        const durationSec = p.storyboard?.durationSec || 12;
        return {
          fps,
          durationInFrames: Math.max(1, Math.round(durationSec * fps)),
          width: 1080,
          height: 1920,
        };
      }}
    />

    <Composition
      id="AatmbodhLong"
      component={EpisodeDispatcher as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={360}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={SAMPLE_LONG_PROPS as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const p = props as unknown as EpisodeRenderProps;
        const fps = p.storyboard?.fps || 30;
        const durationSec = p.storyboard?.durationSec || 12;
        return {
          fps,
          durationInFrames: Math.max(1, Math.round(durationSec * fps)),
          width: 1920,
          height: 1080,
        };
      }}
    />

    <Still
      id="ThumbnailShort"
      component={ThumbnailBase as unknown as React.FC<Record<string, unknown>>}
      width={1080}
      height={1920}
      defaultProps={defaultThumbShort as unknown as Record<string, unknown>}
    />

    <Still
      id="ThumbnailLong"
      component={ThumbnailBase as unknown as React.FC<Record<string, unknown>>}
      width={1280}
      height={720}
      defaultProps={defaultThumbLong as unknown as Record<string, unknown>}
    />
  </>
);
