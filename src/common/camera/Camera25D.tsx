import React, { createContext, useContext } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CameraKeyframe, CameraPreset } from '../../types/episode';

export interface CameraState {
  offsetX: number; // normalized shift relative to stage width
  offsetY: number; // normalized shift relative to stage height
  zoom: number;
  tiltYDeg: number; // subtle 2.5D yaw tilt driven by horizontal pan
  tiltXDeg: number; // subtle 2.5D pitch tilt driven by vertical dolly/zoom
  shakeX: number; // px micro-shake
  shakeY: number; // px micro-shake
}

const CameraContext = createContext<CameraState>({
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
  tiltYDeg: 0,
  tiltXDeg: 0,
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
 * Virtual 2.5D Multiplane Camera Rig with authentic perspective tilt & differential depth parallax.
 * - Always time-based (`frame / fps`).
 * - Supports explicit `cameraFrom` -> `cameraTo` keyframes for word-synced continuous moves.
 * - Close-ups default to `focusY = 0.56` so eyes sit cleanly below top caption pills on 9:16.
 * - Subtle `tiltYDeg`/`tiltXDeg` creates unmistakable 2.5D dimensional feel without edge clipping.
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
  const snap = Easing.out(Easing.cubic)(Math.min(1, rawProgress * 3.4));

  // Subtle living handheld drift so no frame is ever dead-static
  const driftX = Math.sin(elapsed * 0.85) * 0.0055;
  const driftY = Math.cos(elapsed * 0.62) * 0.003;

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
        zoom = interpolate(eased, [0, 1], [1.0, 1.09]);
        focusX = interpolate(eased, [0, 1], [0.47, 0.53]);
        focusY = 0.52;
        break;
      case 'pushIn':
        zoom = interpolate(eased, [0, 1], [1.06, 1.32]);
        break;
      case 'pullOutReveal':
        zoom = interpolate(eased, [0, 1], [1.4, 1.02]);
        focusX = interpolate(eased, [0, 1], [defaultFocusX, 0.5]);
        focusY = interpolate(eased, [0, 1], [defaultFocusY, 0.52]);
        break;
      case 'panRight':
        zoom = 1.34;
        focusX = interpolate(eased, [0, 1], [0.34, 0.66]);
        focusY = defaultFocusY;
        break;
      case 'panLeft':
        zoom = 1.34;
        focusX = interpolate(eased, [0, 1], [0.66, 0.34]);
        focusY = defaultFocusY;
        break;
      case 'whipPanRight':
        zoom = 1.36;
        focusX = interpolate(whip, [0, 1], [0.3, 0.7]);
        focusY = defaultFocusY;
        break;
      case 'whipPanLeft':
        zoom = 1.36;
        focusX = interpolate(whip, [0, 1], [0.7, 0.3]);
        focusY = defaultFocusY;
        break;
      case 'closeUpLeft':
        zoom = interpolate(eased, [0, 1], [1.4, 1.54]);
        focusX = targetX ?? 0.32;
        focusY = targetY ?? 0.56;
        break;
      case 'closeUpRight':
        zoom = interpolate(eased, [0, 1], [1.4, 1.54]);
        focusX = targetX ?? 0.68;
        focusY = targetY ?? 0.56;
        break;
      case 'punchIn':
        zoom = interpolate(snap, [0, 1], [1.08, 1.48]) + interpolate(eased, [0, 1], [0, 0.08]);
        focusX = defaultFocusX;
        focusY = defaultFocusY;
        break;
    }
  }

  // Subtle decaying impact shake on arrow impact / thunder / curse reveal
  const shakeEnv = cameraShake && elapsed < 0.45 ? Math.exp(-elapsed * 8.5) : 0;
  const shakeX = shakeEnv * Math.sin(elapsed * 62) * 14;
  const shakeY = shakeEnv * Math.cos(elapsed * 52) * 9;

  const offsetX = 0.5 - focusX + driftX;
  const offsetY = 0.5 - focusY + driftY;

  // Authentic subtle 2.5D camera tilt coupled to horizontal pan & vertical push
  const tiltYDeg = Math.max(-3.2, Math.min(3.2, offsetX * 14));
  const tiltXDeg = Math.max(-1.8, Math.min(1.8, (zoom - 1.1) * 2.2 - offsetY * 6));

  const cameraState: CameraState = {
    offsetX,
    offsetY,
    zoom,
    tiltYDeg,
    tiltXDeg,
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
          perspective: '1350px',
          perspectiveOrigin: '50% 50%',
        }}
      >
        {children}
      </div>
    </CameraContext.Provider>
  );
};
