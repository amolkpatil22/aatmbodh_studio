import React, { createContext, useContext } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CameraKeyframe, CameraPreset } from '../../types/episode';

export interface CameraState {
  offsetX: number; // normalized shift relative to stage width
  offsetY: number; // normalized shift relative to stage height
  zoom: number;
  shakeX: number; // px micro-shake
  shakeY: number; // px micro-shake
}

const CameraContext = createContext<CameraState>({
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
  shakeX: 0,
  shakeY: 0,
});

export const useCameraState = () => useContext(CameraContext);

interface Camera25DProps {
  preset: CameraPreset;
  sceneStartSec: number;
  sceneEndSec: number;
  targetX?: number;
  targetY?: number;
  cameraFrom?: CameraKeyframe;
  cameraTo?: CameraKeyframe;
  cameraShake?: boolean;
  children: React.ReactNode;
}

/**
 * Virtual 2.5D Multiplane Camera Rig.
 * - Always time-based (`frame / fps`) so 30 <-> 60 fps is seamless.
 * - Supports explicit `cameraFrom` -> `cameraTo` keyframes for continuous stage moves.
 * - Close-ups default to `focusY = 0.56` so character faces sit cleanly below top caption pills on 9:16.
 * - Optional decaying `cameraShake` adds crisp impact energy on arrow release / thunder / twist reveals.
 */
export const Camera25D: React.FC<Camera25DProps> = ({
  preset,
  sceneStartSec,
  sceneEndSec,
  targetX,
  targetY,
  cameraFrom,
  cameraTo,
  cameraShake = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tSec = frame / fps;
  const elapsed = Math.max(0, tSec - sceneStartSec);
  const dur = Math.max(0.25, sceneEndSec - sceneStartSec);
  const rawProgress = Math.min(1, Math.max(0, elapsed / dur));
  const eased = Easing.inOut(Easing.cubic)(rawProgress);
  const whip = Easing.inOut(Easing.exp)(Math.min(1, rawProgress * 1.4));
  const snap = Easing.out(Easing.cubic)(Math.min(1, rawProgress * 3.2));

  // Gentle breathing micro-drift so held frames never feel dead-static
  const driftX = Math.sin(elapsed * 0.72) * 0.004;
  const driftY = Math.cos(elapsed * 0.55) * 0.0025;

  const defaultFocusX = targetX ?? 0.5;
  const defaultFocusY = targetY ?? 0.56;

  let zoom = 1.08;
  let focusX = defaultFocusX;
  let focusY = defaultFocusY;

  if (cameraFrom && cameraTo) {
    zoom = interpolate(eased, [0, 1], [cameraFrom.zoom, cameraTo.zoom]);
    focusX = interpolate(eased, [0, 1], [cameraFrom.x, cameraTo.x]);
    focusY = interpolate(eased, [0, 1], [cameraFrom.y, cameraTo.y]);
  } else {
    switch (preset) {
      case 'wide':
        zoom = interpolate(eased, [0, 1], [1.0, 1.06]);
        focusX = 0.5;
        focusY = 0.52;
        break;
      case 'pushIn':
        zoom = interpolate(eased, [0, 1], [1.05, 1.24]);
        break;
      case 'pullOutReveal':
        zoom = interpolate(eased, [0, 1], [1.34, 1.0]);
        focusX = interpolate(eased, [0, 1], [defaultFocusX, 0.5]);
        focusY = interpolate(eased, [0, 1], [defaultFocusY, 0.52]);
        break;
      case 'panRight':
        zoom = 1.28;
        focusX = interpolate(eased, [0, 1], [0.40, 0.60]);
        focusY = defaultFocusY;
        break;
      case 'panLeft':
        zoom = 1.28;
        focusX = interpolate(eased, [0, 1], [0.60, 0.40]);
        focusY = defaultFocusY;
        break;
      case 'whipPanRight':
        zoom = 1.32;
        focusX = interpolate(whip, [0, 1], [0.36, 0.64]);
        focusY = defaultFocusY;
        break;
      case 'whipPanLeft':
        zoom = 1.32;
        focusX = interpolate(whip, [0, 1], [0.64, 0.36]);
        focusY = defaultFocusY;
        break;
      case 'closeUpLeft':
        zoom = interpolate(eased, [0, 1], [1.36, 1.46]);
        focusX = targetX ?? 0.33;
        focusY = targetY ?? 0.56;
        break;
      case 'closeUpRight':
        zoom = interpolate(eased, [0, 1], [1.36, 1.46]);
        focusX = targetX ?? 0.67;
        focusY = targetY ?? 0.56;
        break;
      case 'punchIn':
        zoom = interpolate(snap, [0, 1], [1.08, 1.42]) + interpolate(eased, [0, 1], [0, 0.06]);
        focusX = defaultFocusX;
        focusY = defaultFocusY;
        break;
    }
  }

  // Subtle decaying impact micro-shake (~0.38s) when cameraShake is enabled
  const shakeEnv = cameraShake && elapsed < 0.38 ? Math.exp(-elapsed * 9.5) : 0;
  const shakeX = shakeEnv * Math.sin(elapsed * 58) * 10;
  const shakeY = shakeEnv * Math.cos(elapsed * 49) * 7;

  const cameraState: CameraState = {
    offsetX: (0.5 - focusX) + driftX,
    offsetY: (0.5 - focusY) + driftY,
    zoom,
    shakeX,
    shakeY,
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
