import React, { createContext, useContext } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CameraPreset } from '../../types/episode';

export interface CameraState {
  offsetX: number; // normalized shift relative to stage width
  offsetY: number; // normalized shift relative to stage height
  zoom: number;
}

const CameraContext = createContext<CameraState>({
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
});

export const useCameraState = () => useContext(CameraContext);

interface Camera25DProps {
  preset: CameraPreset;
  sceneStartSec: number;
  sceneEndSec: number;
  targetX?: number;
  targetY?: number;
  children: React.ReactNode;
}

/**
 * Virtual 2.5D Multiplane Camera Rig.
 * Always computes motion from time (`frame / fps`) so switching 30 <-> 60 fps is seamless.
 */
export const Camera25D: React.FC<Camera25DProps> = ({
  preset,
  sceneStartSec,
  sceneEndSec,
  targetX = 0.5,
  targetY = 0.52,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tSec = frame / fps;
  const dur = Math.max(0.25, sceneEndSec - sceneStartSec);
  const rawProgress = Math.min(1, Math.max(0, (tSec - sceneStartSec) / dur));
  const eased = Easing.inOut(Easing.cubic)(rawProgress);
  const snap = Easing.out(Easing.cubic)(Math.min(1, rawProgress * 3.2));

  // Gentle breathing micro-drift so frames never feel dead-static
  const drift = Math.sin((tSec - sceneStartSec) * 0.7) * 0.004;

  let zoom = 1.04;
  let focusX = targetX;
  let focusY = targetY;

  switch (preset) {
    case 'wide':
      zoom = interpolate(eased, [0, 1], [1.0, 1.05]);
      focusX = 0.5;
      focusY = 0.52;
      break;
    case 'pushIn':
      zoom = interpolate(eased, [0, 1], [1.04, 1.18]);
      break;
    case 'pullOutReveal':
      zoom = interpolate(eased, [0, 1], [1.28, 1.0]);
      focusX = interpolate(eased, [0, 1], [targetX, 0.5]);
      focusY = interpolate(eased, [0, 1], [targetY, 0.52]);
      break;
    case 'panRight':
      zoom = 1.12;
      focusX = interpolate(eased, [0, 1], [0.38, 0.62]);
      break;
    case 'panLeft':
      zoom = 1.12;
      focusX = interpolate(eased, [0, 1], [0.62, 0.38]);
      break;
    case 'closeUpLeft':
      zoom = interpolate(eased, [0, 1], [1.34, 1.42]);
      focusX = 0.34;
      focusY = 0.44;
      break;
    case 'closeUpRight':
      zoom = interpolate(eased, [0, 1], [1.34, 1.42]);
      focusX = 0.66;
      focusY = 0.44;
      break;
    case 'punchIn':
      zoom = interpolate(snap, [0, 1], [1.06, 1.38]) + interpolate(eased, [0, 1], [0, 0.05]);
      break;
  }

  const cameraState: CameraState = {
    offsetX: (0.5 - focusX) + drift,
    offsetY: (0.5 - focusY) + drift * 0.5,
    zoom,
  };

  return (
    <CameraContext.Provider value={cameraState}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </CameraContext.Provider>
  );
};
