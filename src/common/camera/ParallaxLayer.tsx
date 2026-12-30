import React from 'react';
import { useCameraState } from './Camera25D';

interface ParallaxLayerProps {
  /**
   * 0.12 - 0.28 = sky, moon/sun, distant mountains
   * 0.50 - 0.65 = midground hills, camp tents, trees, banners
   * 0.76        = atmospheric particles (behind text cards)
   * 1.0         = ground, characters, primary props
   * 1.34        = foreground silhouettes, branches, grass (strong 2.5D parallax)
   */
  depth?: number;
  /** Extra base overscan scale so pans & 2.5D perspective tilts never expose blank edges */
  bleed?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const ParallaxLayer: React.FC<ParallaxLayerProps> = ({
  depth = 1,
  bleed = 1,
  children,
  style,
}) => {
  const cam = useCameraState();
  const effectiveDepth = Math.max(0.12, depth);
  const zoomScale = 1 + (cam.zoom - 1) * effectiveDepth;
  const finalScale = zoomScale * bleed;

  // Stronger multiplane horizontal/vertical travel while keeping edges safely covered
  const maxShiftPct = Math.max(0, ((finalScale - 1) / 2) * 100);
  const txPct = clamp(cam.offsetX * 108 * effectiveDepth, -maxShiftPct, maxShiftPct);
  const tyPct = clamp(cam.offsetY * 96 * effectiveDepth, -maxShiftPct, maxShiftPct);
  const sx = cam.shakeX * Math.min(1.25, effectiveDepth);
  const sy = cam.shakeY * Math.min(1.25, effectiveDepth);

  // Subtle Z-depth perspective tilt (stronger on background/foreground separation)
  const rotY = cam.tiltYDeg * clamp(effectiveDepth * 0.45, 0.1, 0.85);
  const rotX = cam.tiltXDeg * clamp(effectiveDepth * 0.35, 0.08, 0.65);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate3d(calc(${txPct}% + ${sx.toFixed(2)}px), calc(${tyPct}% + ${sy.toFixed(2)}px), 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${finalScale.toFixed(4)})`,
        transformOrigin: '50% 50%',
        willChange: 'transform',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
