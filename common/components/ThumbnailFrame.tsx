import React from 'react';
import { Img } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansDevanagari';
import { THEMES, type ThemeName } from '../themes/palette';
import { SafeZoneOverlay } from './SafeZoneOverlay';

const { fontFamily } = loadFont('normal', {
  weights: ['700', '800', '900'],
  subsets: ['devanagari', 'latin'],
});

export interface ThumbnailFrameProps {
  /** 3–6 huge Devanagari words max */
  headline: string;
  accentTag?: string;
  subline?: string;
  backgroundSrc?: string;
  theme?: ThemeName;
  showSafeZones?: boolean;
  children?: React.ReactNode;
}

/**
 * 1080×1920 thumbnail frame safe for both Instagram 3:4 grid crop (240px top/bottom)
 * and 4:5 feed crop (285px top/bottom). Every letter stays inside x=80..1000, y=285..1635.
 */
export const ThumbnailFrame: React.FC<ThumbnailFrameProps> = ({
  headline,
  accentTag,
  subline,
  backgroundSrc,
  theme = 'sacred-gold-indigo',
  showSafeZones = false,
  children,
}) => {
  const palette = THEMES[theme];

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: palette.bgRadial,
      }}
    >
      {backgroundSrc ? (
        <Img
          src={backgroundSrc}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.72,
          }}
        />
      ) : null}

      {children}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 45%, rgba(9,11,22,0.12) 0%, rgba(9,11,22,0.72) 82%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 310,
          bottom: 310,
          left: 88,
          right: 88,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 28,
        }}
      >
        {accentTag ? (
          <div
            style={{
              fontFamily,
              fontSize: 34,
              fontWeight: 800,
              color: '#0B0D1C',
              background: `linear-gradient(135deg, ${palette.goldBright}, ${palette.gold})`,
              padding: '10px 28px',
              borderRadius: 999,
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            }}
          >
            {accentTag}
          </div>
        ) : null}

        <div
          style={{
            fontFamily,
            fontSize: 98,
            fontWeight: 900,
            lineHeight: 1.2,
            color: palette.parchmentText,
            textShadow: `0 10px 38px rgba(0,0,0,0.95), 0 0 28px rgba(212,165,58,0.45)`,
            textWrap: 'balance',
          }}
        >
          {headline}
        </div>

        {subline ? (
          <div
            style={{
              fontFamily,
              fontSize: 40,
              fontWeight: 700,
              lineHeight: 1.32,
              color: palette.goldBright,
              textShadow: '0 4px 18px rgba(0,0,0,0.95)',
              padding: '10px 26px',
              borderRadius: 16,
              backgroundColor: 'rgba(9,11,22,0.68)',
              border: `1.5px solid ${palette.captionBorder}`,
            }}
          >
            {subline}
          </div>
        ) : null}
      </div>

      <SafeZoneOverlay visible={showSafeZones} mode="thumbnail" />
    </div>
  );
};
