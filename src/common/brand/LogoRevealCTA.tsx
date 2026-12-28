import React from 'react';
import { Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, FONTS } from '../theme';

interface LogoRevealCTAProps {
  startSec: number;
  ctaText?: string;
}

const SPARKS = Array.from({ length: 18 }).map((_, i) => ({
  angle: (i / 18) * Math.PI * 2,
  dist: 170 + (i % 3) * 48,
  size: 5 + (i % 4) * 2.5,
  phase: i * 0.45,
}));

/**
 * Glowing golden magical reveal of `aatmbodh_logo.png` when asking viewers to Like / Comment / Subscribe / Follow.
 */
export const LogoRevealCTA: React.FC<LogoRevealCTAProps> = ({
  startSec,
  ctaText = 'लाइक • कमेंट • फ़ॉलो करें',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const elapsed = frame / fps - startSec;
  if (elapsed < 0) return null;

  const enter = Easing.out(Easing.back(1.35))(Math.min(1, elapsed / 0.65));
  const shimmer = interpolate(elapsed % 2.4, [0, 1.4], [-130, 230], {
    extrapolateRight: 'clamp',
  });
  const glowPulse = 0.72 + Math.sin(elapsed * 4.2) * 0.18;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 45,
        background: `radial-gradient(circle at 50% 48%, rgba(242, 198, 92, ${0.22 * enter}), rgba(2, 24, 22, ${0.42 * enter}) 58%, rgba(2, 24, 22, 0.08) 100%)`,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 310,
          height: 310,
          transform: `scale(${0.62 + enter * 0.38})`,
          opacity: Math.min(1, elapsed / 0.25),
        }}
      >
        {/* Outer rotating golden halo */}
        <div
          style={{
            position: 'absolute',
            inset: -44,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(247,215,127,${0.55 * glowPulse}) 0%, rgba(226,176,74,0.18) 52%, transparent 74%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: -14,
            borderRadius: '50%',
            border: `3px dashed ${BRAND.goldLight}`,
            opacity: 0.55,
            transform: `rotate(${elapsed * 22}deg)`,
          }}
        />

        {/* Orbiting golden sparkles */}
        {SPARKS.map((sp, i) => {
          const sx = Math.cos(sp.angle + elapsed * 0.6) * sp.dist;
          const sy = Math.sin(sp.angle + elapsed * 0.6) * sp.dist;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 3.8 + sp.phase));
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: sp.size,
                height: sp.size,
                borderRadius: '50%',
                background: BRAND.goldLight,
                boxShadow: `0 0 12px ${BRAND.goldMain}`,
                transform: `translate(${sx}px, ${sy}px)`,
                opacity: tw * enter,
              }}
            />
          );
        })}

        {/* Circular framed logo with diagonal golden shimmer sweep */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            overflow: 'hidden',
            border: `5px solid ${BRAND.goldLight}`,
            boxShadow: `0 0 55px rgba(247, 215, 127, ${0.72 * glowPulse}), 0 18px 45px rgba(0,0,0,0.45)`,
            background: BRAND.tealDeep,
          }}
        >
          <Img
            src={staticFile('brand/aatmbodh_logo.png')}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              top: '-25%',
              bottom: '-25%',
              left: `${shimmer}%`,
              width: '32%',
              transform: 'rotate(24deg)',
              background:
                'linear-gradient(90deg, transparent, rgba(255, 244, 198, 0.55), transparent)',
            }}
          />
        </div>
      </div>

      {/* Golden pill CTA */}
      <div
        style={{
          marginTop: 48,
          padding: '16px 40px',
          borderRadius: 999,
          background: `linear-gradient(135deg, ${BRAND.goldLight}, ${BRAND.goldMain})`,
          color: BRAND.tealDeep,
          fontFamily: FONTS.body,
          fontWeight: 800,
          fontSize: 34,
          boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
          opacity: Math.min(1, Math.max(0, (elapsed - 0.15) / 0.35)),
          transform: `translateY(${(1 - enter) * 24}px)`,
        }}
      >
        {ctaText}
      </div>
    </div>
  );
};
