import React from 'react';
import { useGsapTimeline } from '@remotion/gsap';
import { THEMES, type ThemeName } from '../themes/palette';

export interface ParallaxStageProps {
  children: React.ReactNode;
  theme?: ThemeName;
  durationSec?: number;
}

export const ParallaxStage: React.FC<ParallaxStageProps> = ({
  children,
  theme = 'sacred-gold-indigo',
  durationSec = 8,
}) => {
  const palette = THEMES[theme];
  const scopeRef = useGsapTimeline<HTMLDivElement>(
    ({ timeline, selector }) => {
      const bg = selector('[data-parallax="bg"]');
      const mid = selector('[data-parallax="mid"]');
      const plaque = selector('[data-parallax="plaque"]');

      if (bg.length > 0) {
        timeline.fromTo(
          bg,
          { scale: 1.0, y: 0 },
          { scale: 1.08, y: -32, duration: durationSec, ease: 'none' },
          0
        );
      }

      if (mid.length > 0) {
        timeline.fromTo(
          mid,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.2, ease: 'power3.out' },
          0.2
        );
      }

      if (plaque.length > 0) {
        timeline.fromTo(
          plaque,
          { scale: 0.94, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.9, ease: 'power2.out' },
          0.8
        );
      }
    },
    { dependencies: [durationSec] }
  );

  return (
    <div
      ref={scopeRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: palette.bgRadial,
      }}
    >
      {children}
    </div>
  );
};
