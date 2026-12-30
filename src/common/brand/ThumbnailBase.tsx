import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import type { ThumbnailRenderProps } from '../../types/episode';
import { BRAND, FONTS, MOOD_PALETTES, SAFE_ZONES } from '../theme';

/**
 * Thumbnail component:
 * - Short-form (9:16, 1080x1920): title strictly inside Instagram 3:4 grid safe zone
 *   (Y = 290..1100 px, clearing top 240px crop & bottom 450px Reels UI).
 * - Long-form (16:9, 1280x720): high-contrast YouTube cover.
 */
export const ThumbnailBase: React.FC<ThumbnailRenderProps> = ({
  title,
  mood,
  format,
  seriesBadge,
}) => {
  const isShort = format === 'short';
  const p = MOOD_PALETTES[mood];
  const backdropStyle = {
    background: `linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyMid} 55%, ${p.skyBottom} 100%)`,
  };

  if (!isShort) {
    return (
      <AbsoluteFill style={backdropStyle}>
        {/* Minimal backdrop stub — plug regenerated src/common/scenes/* & characters/* back in here */}
        <div
          style={{
            position: 'absolute',
            left: 68,
            top: 90,
            width: 680,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 74,
                height: 74,
                borderRadius: '50%',
                overflow: 'hidden',
                border: `3px solid ${BRAND.goldMain}`,
              }}
            >
              <Img src={staticFile('brand/aatmbodh_logo.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            {seriesBadge && (
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontWeight: 800,
                  fontSize: 28,
                  color: BRAND.goldLight,
                  background: 'rgba(2,34,32,0.8)',
                  padding: '8px 20px',
                  borderRadius: 999,
                  border: `2px solid ${BRAND.goldMain}`,
                }}
              >
                {seriesBadge}
              </span>
            )}
          </div>
          <div
            style={{
              fontFamily: FONTS.body,
              fontWeight: 800,
              fontSize: 88,
              lineHeight: 1.2,
              color: BRAND.cream,
              textShadow: '0 8px 26px rgba(0,0,0,0.75), 0 3px 0 rgba(2,40,38,0.95)',
            }}
          >
            {title}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // Short-form 9:16 (1080x1920) with title strictly inside 3:4 IG grid safe area
  return (
    <AbsoluteFill style={backdropStyle}>
      {/* Minimal backdrop stub — plug regenerated src/common/scenes/* & characters/* back in here */}

      {/* Smooth readability vignette behind title zone (zero hard edge) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 980,
          background: `linear-gradient(180deg, rgba(2,28,26,0.12) 0%, rgba(2,28,26,${p.dark ? 0.56 : 0.48}) 42%, rgba(2,28,26,0.22) 72%, transparent 100%)`,
        }}
      />

      {/* Safe-zone brand emblem + Title (strictly Y >= 290px so IG 3:4 crop never cuts top) */}
      <div
        style={{
          position: 'absolute',
          top: SAFE_ZONES.short.igThumbTitleTopPx,
          left: 78,
          right: 78,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 82,
              height: 82,
              borderRadius: '50%',
              overflow: 'hidden',
              border: `3px solid ${BRAND.goldLight}`,
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
          >
            <Img
              src={staticFile('brand/aatmbodh_logo.png')}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          {seriesBadge && (
            <div
              style={{
                padding: '8px 22px',
                borderRadius: 999,
                background: 'rgba(2, 34, 32, 0.85)',
                border: `2px solid ${BRAND.goldMain}`,
                color: BRAND.goldLight,
                fontFamily: FONTS.body,
                fontWeight: 800,
                fontSize: 30,
              }}
            >
              {seriesBadge}
            </div>
          )}
        </div>

        <div
          style={{
            fontFamily: FONTS.body,
            fontWeight: 800,
            fontSize: 96,
            lineHeight: 1.24,
            color: BRAND.cream,
            textShadow: '0 10px 30px rgba(0,0,0,0.75), 0 4px 0 rgba(2,40,38,0.95)',
          }}
        >
          {title}
        </div>
      </div>
    </AbsoluteFill>
  );
};
