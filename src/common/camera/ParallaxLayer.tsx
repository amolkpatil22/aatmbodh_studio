import React from 'react';
import { useCameraState } from './Camera25D';

interface ParallaxLayerProps {
  /**
   * 0.15 - 0.3 = sky, sun, distant mountains
   * 0.5 - 0.7  = midground hills, temple silhouettes
   * 1.0        = characters, primary props
   * 1.2 - 1.35 = foreground grass, embers, drifting leaves
   */
  depth?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export const ParallaxLayer: React.FC<ParallaxLayerProps> = ({
  depth = 1,
  children,
  style,
}) => {
  const cam = useCameraState();
  const scale = 1 + (cam.zoom - 1) * Math.max(0.2, depth);
  const txPct = cam.offsetX * 100 * depth;
  const tyPct = cam.offsetY * 100 * depth;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate3d(${txPct}%, ${tyPct}%, 0) scale(${scale})`,
        transformOrigin: '50% 52%',
        willChange: 'transform',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
