import React from 'react';
import { Sequence, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';

export interface TimedAudioClip {
  src: string;
  startSec: number;
  durationSec?: number;
  volume?: number;
  loop?: boolean;
  name?: string;
}

export interface StoryAudioTracksProps {
  narration?: TimedAudioClip[];
  bgm?: TimedAudioClip;
  sfx?: TimedAudioClip[];
}

export const StoryAudioTracks: React.FC<StoryAudioTracksProps> = ({
  narration = [],
  bgm,
  sfx = [],
}) => {
  const { fps } = useVideoConfig();

  return (
    <>
      {bgm ? (
        <Sequence
          layout="none"
          name={bgm.name ?? 'BGM'}
          from={Math.max(0, Math.round(bgm.startSec * fps))}
          durationInFrames={
            bgm.durationSec ? Math.max(1, Math.ceil(bgm.durationSec * fps)) : undefined
          }
        >
          <Audio src={bgm.src} volume={bgm.volume ?? 0.14} loop={bgm.loop ?? true} />
        </Sequence>
      ) : null}

      {narration.map((clip, idx) => (
        <Sequence
          key={`narration-${idx}`}
          layout="none"
          name={clip.name ?? `Narration ${idx}`}
          from={Math.max(0, Math.round(clip.startSec * fps))}
          durationInFrames={
            clip.durationSec ? Math.max(1, Math.ceil(clip.durationSec * fps)) : undefined
          }
        >
          <Audio src={clip.src} volume={clip.volume ?? 1} />
        </Sequence>
      ))}

      {sfx.map((clip, idx) => (
        <Sequence
          key={`sfx-${idx}`}
          layout="none"
          name={clip.name ?? `SFX ${idx}`}
          from={Math.max(0, Math.round(clip.startSec * fps))}
          durationInFrames={
            clip.durationSec ? Math.max(1, Math.ceil(clip.durationSec * fps)) : undefined
          }
        >
          <Audio src={clip.src} volume={clip.volume ?? 0.65} />
        </Sequence>
      ))}
    </>
  );
};
