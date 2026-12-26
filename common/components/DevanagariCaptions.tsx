import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansDevanagari';

const { fontFamily } = loadFont('normal', {
  weights: ['600', '700', '800'],
  subsets: ['devanagari', 'latin'],
});

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
  speaker?: string;
}

export const DevanagariCaptions: React.FC<{ cues: CaptionCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const active = cues.find((c) => currentSec >= c.startSec && currentSec < c.endSec);
  if (!active) return null;

  const localFrame = (currentSec - active.startSec) * fps;
  const opacity = interpolate(localFrame, [0, 5], [0, 1], { extrapolateRight: 'clamp' });
  const translateY = interpolate(localFrame, [0, 6], [14, 0], { extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        position: 'absolute',
        top: 1080,
        left: 75,
        right: 140,
        minHeight: 200,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily,
          fontSize: 54,
          fontWeight: 800,
          lineHeight: 1.38,
          color: '#FFF8E7',
          textShadow: '0 4px 20px rgba(0, 0, 0, 0.92), 0 0 10px rgba(212, 165, 58, 0.35)',
          padding: '12px 24px',
          borderRadius: 16,
          backgroundColor: 'rgba(11, 13, 28, 0.62)',
          border: '1px solid rgba(212, 165, 58, 0.45)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
