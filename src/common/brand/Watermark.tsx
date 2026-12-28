import React from 'react';
import { Img, staticFile } from 'remotion';
import { BRAND, FONTS } from '../theme';

interface WatermarkProps {
  seriesBadge?: string | null;
}

/**
 * Subtle persistent corner badge for Shorts (zero-second Aatmbodh branding — no splash screen).
 */
export const Watermark: React.FC<WatermarkProps> = ({ seriesBadge }) => (
  <div
    style={{
      position: 'absolute',
      top: 44,
      left: 38,
      right: 38,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      pointerEvents: 'none',
      zIndex: 35,
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        opacity: 0.88,
      }}
    >
      <div
        style={{
          width: 62,
          height: 62,
          borderRadius: '50%',
          overflow: 'hidden',
          border: `2px solid ${BRAND.goldMain}`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.38)',
          background: BRAND.tealDeep,
        }}
      >
        <Img
          src={staticFile('brand/aatmbodh_logo.png')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    </div>

    {seriesBadge && (
      <div
        style={{
          padding: '8px 18px',
          borderRadius: 999,
          background: 'rgba(3, 34, 32, 0.82)',
          border: `1.5px solid ${BRAND.goldMain}`,
          color: BRAND.goldLight,
          fontFamily: FONTS.body,
          fontWeight: 700,
          fontSize: 24,
        }}
      >
        {seriesBadge}
      </div>
    )}
  </div>
);
