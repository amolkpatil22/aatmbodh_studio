import React from 'react';
import { useGsapTimeline } from '@remotion/gsap';

export const ParallaxStage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { scope } = useGsapTimeline(({ timeline }) => {
    timeline
      .fromTo(
        '[data-parallax="bg"]',
        { scale: 1.0, y: 0 },
        { scale: 1.12, y: -40, duration: 8, ease: 'none' },
        0
      )
      .fromTo(
        '[data-parallax="mid"]',
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, ease: 'power3.out' },
        0.2
      )
      .fromTo(
        '[data-parallax="plaque"]',
        { scale: 0.94, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.9, ease: 'power2.out' },
        0.8
      );
  });

  return (
    <div
      ref={scope}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 35%, #1E2448 0%, #090B16 78%)',
      }}
    >
      {children}
    </div>
  );
};
