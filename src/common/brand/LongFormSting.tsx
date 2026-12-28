import React from 'react';
import { AbsoluteFill, Easing, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND } from '../theme';

/**
 * 2-2.5s animated logo sting strictly for LONG-FORM (16:9) videos after a cold-open hook.
 * Never used at frame 0 of Shorts.
 */
export const LongFormSting: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = Easing.out(Easing.cubic)(Math.min(1, t / 0.8));

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle, ${BRAND.tealMid}, ${BRAND.tealDeep})`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: 360,
          height: 360,
          borderRadius: '50%',
          overflow: 'hidden',
          border: `5px solid ${BRAND.goldMain}`,
          boxShadow: '0 0 80px rgba(226, 176, 74, 0.5)',
          transform: `scale(${0.82 + p * 0.18})`,
          opacity: p,
        }}
      >
        <Img
          src={staticFile('brand/aatmbodh_logo.png')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    </AbsoluteFill>
  );
};
