import React from 'react';
import { useCameraState } from './Camera25D';

interface ParallaxLayerProps {
  /**
   * 0.15 - 0.3 = sky, sun, distant mountains
   * 0.5 - 0.7  = midground hills, temple silhouettes
   * 0.78       = atmospheric particles (behind text cards)
   * 1.0        = characters, primary props
   * 1.25       = foreground grass/foliage tufts (3D depth during pans)
   */
  depth?: number;
  /** Extra base overscan scale (e.g. 1.18 for backgrounds) so pans never expose blank edges */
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
  const zoomScale = 1 + (cam.zoom - 1) * Math.max(0.2, depth);
  const finalScale = zoomScale * bleed;

  // Compute safe max translation so the scaled layer always covers 100% of the viewport (no edge gaps!)
  const maxShiftPct = Math.max(0, ((finalScale - 1) / 2) * 100);
  const txPct = clamp(cam.offsetX * 100 * depth, -maxShiftPct, maxShiftPct);
  const tyPct = clamp(cam.offsetY * 100 * depth, -maxShiftPct, maxShiftPct);
  const sx = cam.shakeX * Math.min(1.15, depth);
  const sy = cam.shakeY * Math.min(1.15, depth);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate3d(calc(${txPct}% + ${sx.toFixed(2)}px), calc(${tyPct}% + ${sy.toFixed(2)}px), 0) scale(${finalScale})`,
        transformOrigin: '50% 50%',
        willChange: 'transform',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
