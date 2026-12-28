import React from 'react';
import { Easing, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, FONTS } from '../theme';

interface ShlokaCardProps {
  sanskrit: string;
  source: string;
  meaningHindi: string;
  startSec: number;
}

export const ShlokaCard: React.FC<ShlokaCardProps> = ({
  sanskrit,
  source,
  meaningHindi,
  startSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (frame / fps - startSec) / 0.7)));

  return (
    <div
      style={{
        width: '84%',
        padding: '44px 48px',
        borderRadius: 32,
        background: 'rgba(2, 34, 32, 0.88)',
        border: `2.5px solid ${BRAND.goldMain}`,
        boxShadow: '0 24px 70px rgba(0,0,0,0.45)',
        textAlign: 'center',
        opacity: p,
        transform: `scale(${0.92 + p * 0.08})`,
      }}
    >
      <div
        style={{
          fontFamily: FONTS.display,
          fontSize: 44,
          lineHeight: 1.45,
          color: BRAND.goldLight,
          marginBottom: 18,
          whiteSpace: 'pre-line',
        }}
      >
        {sanskrit}
      </div>
      <div
        style={{
          fontFamily: FONTS.body,
          fontSize: 24,
          fontWeight: 700,
          color: BRAND.tealBright,
          marginBottom: 24,
        }}
      >
        — {source}
      </div>
      <div
        style={{
          height: 2,
          width: '45%',
          margin: '0 auto 24px',
          background: `linear-gradient(90deg, transparent, ${BRAND.goldMain}, transparent)`,
        }}
      />
      <div
        style={{
          fontFamily: FONTS.body,
          fontSize: 30,
          lineHeight: 1.5,
          fontWeight: 700,
          color: BRAND.cream,
        }}
      >
        {meaningHindi}
      </div>
    </div>
  );
};
