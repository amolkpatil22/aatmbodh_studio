import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type {
  CharacterExpression,
  CharacterPose,
  CharacterPreset,
} from '../../types/episode';
import { CHARACTER_PRESETS } from './presets';

interface CharacterRigProps {
  preset: CharacterPreset;
  expression?: CharacterExpression;
  pose?: CharacterPose;
  speaking?: boolean;
  facing?: 'left' | 'right';
  scale?: number;
  showHalo?: boolean;
  ghost?: boolean;
  x?: number;
  y?: number;
}

const PeacockFeather: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({
  x,
  y,
  rot = 18,
  s = 1,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M0 0 Q4 -26 2 -52" stroke="#1E7A56" strokeWidth={3} fill="none" />
    <ellipse cx={2} cy={-56} rx={13} ry={22} fill="#1E8B70" />
    <ellipse cx={2} cy={-58} rx={9} ry={14} fill="#E6B84C" />
    <ellipse cx={2} cy={-59} rx={6} ry={9} fill="#1C5A8E" />
    <circle cx={2} cy={-60} r={3.5} fill="#081C2E" />
  </g>
);

/**
 * Reusable lineless geometric SVG puppet rig.
 * Supports idle breathing, walk cycle, speaking mouth oscillation, expressions, poses & halos.
 */
export const CharacterRig: React.FC<CharacterRigProps> = ({
  preset,
  expression = 'calm',
  pose = 'idle',
  speaking = false,
  facing = 'right',
  scale = 1,
  showHalo = false,
  ghost = false,
  x = 0,
  y = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const st = CHARACTER_PRESETS[preset];
  const sh = st.shoulderScale ?? 1;

  // Smooth time-based motion
  const breathY = Math.sin(t * 2.2) * 3.5;
  const isWalking = pose === 'walk';
  const walkPhase = isWalking ? Math.sin(t * 7.2) : 0;
  const leftLegRot = walkPhase * 18;
  const rightLegRot = -walkPhase * 18;
  const talkPhase = speaking ? Math.abs(Math.sin(t * 14)) : 0;
  const blink = Math.sin(t * 1.45) > 0.985;
  const headBob = speaking ? Math.sin(t * 6.5) * 2.8 : Math.sin(t * 1.8) * 1.2;

  // Pose arm angles
  let leftArmRot = 12;
  let rightArmRot = -12;
  if (isWalking) {
    leftArmRot = -walkPhase * 20;
    rightArmRot = walkPhase * 20;
  } else if (pose === 'talk') {
    leftArmRot = 16;
    rightArmRot = -28 - Math.sin(t * 5.2) * 12;
  } else if (pose === 'namaste') {
    leftArmRot = -46;
    rightArmRot = 46;
  } else if (pose === 'pointRight') {
    leftArmRot = 14;
    rightArmRot = -72;
  } else if (pose === 'pointLeft') {
    leftArmRot = 72;
    rightArmRot = -14;
  } else if (pose === 'raiseHands') {
    leftArmRot = 58 + Math.sin(t * 3) * 5;
    rightArmRot = -58 - Math.sin(t * 3) * 5;
  } else if (pose === 'holdBow') {
    leftArmRot = 52;
    rightArmRot = -34;
  } else if (pose === 'holdGada') {
    leftArmRot = 14;
    rightArmRot = -48;
  }

  // Facial eyebrows & mouth
  let browTiltL = 0;
  let browTiltR = 0;
  let browY = -4;
  let mouthPath = 'M -10 12 Q 0 16 10 12';
  if (expression === 'smile') {
    mouthPath = 'M -13 11 Q 0 21 13 11';
    browY = -6;
  } else if (expression === 'serious') {
    browTiltL = 8;
    browTiltR = -8;
    mouthPath = 'M -10 14 Q 0 12 10 14';
  } else if (expression === 'shock') {
    browY = -10;
    mouthPath = 'M -7 12 A 7 8 0 1 0 7 12 A 7 8 0 1 0 -7 12';
  } else if (expression === 'sorrow') {
    browTiltL = -10;
    browTiltR = 10;
    mouthPath = 'M -10 17 Q 0 10 10 17';
  } else if (expression === 'question') {
    browTiltL = -6;
    browTiltR = 10;
    mouthPath = 'M -8 14 Q 2 15 10 11';
  }

  const flip = facing === 'left' ? -1 : 1;

  // Expressive elbow bend (forearm secondary rotation)
  let leftElbowRot = -8;
  let rightElbowRot = 8;
  if (isWalking) {
    leftElbowRot = -14;
    rightElbowRot = 14;
  } else if (pose === 'talk') {
    leftElbowRot = -10;
    rightElbowRot = -24 + Math.sin(t * 5.2) * 14;
  } else if (pose === 'namaste') {
    leftElbowRot = -86;
    rightElbowRot = 86;
  } else if (pose === 'pointRight') {
    rightElbowRot = 10;
  } else if (pose === 'pointLeft') {
    leftElbowRot = -10;
  } else if (pose === 'raiseHands') {
    leftElbowRot = -24;
    rightElbowRot = 24;
  } else if (pose === 'holdBow') {
    leftElbowRot = -16;
    rightElbowRot = -36;
  } else if (pose === 'holdGada') {
    rightElbowRot = -22;
  }

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${flip * scale}, ${scale})`}
      opacity={ghost ? 0.34 : 1}
      style={ghost ? { filter: 'blur(0.5px)' } : undefined}
    >
      {/* Optional divine golden halo */}
      {showHalo && (
        <g transform={`translate(0, ${-338 + breathY})`}>
          <circle r={88} fill="#F6D16D" opacity={0.18 + Math.sin(t * 2.5) * 0.04} />
          <circle r={66} fill="#F6D16D" opacity={0.28} />
          <circle r={58} fill="none" stroke="#FFE79E" strokeWidth={2.5} opacity={0.65} />
        </g>
      )}

      {/* Legs */}
      <g transform={`translate(-18, -148) rotate(${leftLegRot})`}>
        <rect x={-12} y={0} width={24} height={126} rx={12} fill={st.skin} />
        <ellipse cx={4} cy={132} rx={18} ry={8} fill={st.skinShade} />
      </g>
      <g transform={`translate(18, -148) rotate(${rightLegRot})`}>
        <rect x={-12} y={0} width={24} height={126} rx={12} fill={st.skin} />
        <ellipse cx={4} cy={132} rx={18} ry={8} fill={st.skinShade} />
      </g>

      {/* Dhoti / Saree lower wrap */}
      <g transform={`translate(0, ${breathY * 0.5})`}>
        <path
          d={`M ${-34 * sh} -212 L ${34 * sh} -212 L ${46 * sh} -70 Q 0 -60 ${-46 * sh} -70 Z`}
          fill={st.dhoti}
        />
        <rect
          x={-44 * sh}
          y={-82}
          width={88 * sh}
          height={10}
          rx={4}
          fill={st.dhotiTrim}
        />
        <path d="M -8 -212 L 0 -86 L 12 -212" fill={st.dhotiTrim} opacity={0.35} />
      </g>

      {/* Upper body / Torso */}
      <g transform={`translate(0, ${breathY})`}>
        {/* Back quiver with 3 red-fletched arrows for archer/warrior preset */}
        {st.defaultProp === 'bow' && (
          <g transform={`translate(${-26 * sh}, -286) rotate(-22)`}>
            <rect x={-12} y={-22} width={22} height={92} rx={6} fill="#6E4020" />
            <rect x={-13} y={-22} width={24} height={8} rx={3} fill="#DDA847" />
            {[-6, 0, 6].map((ax, i) => (
              <g key={i} transform={`translate(${ax}, -22)`}>
                <line x1={0} y1={0} x2={0} y2={-34 - (i % 2) * 5} stroke="#D5A664" strokeWidth={2.6} />
                <polygon points="0,-42 -5,-26 0,-30 5,-26" fill="#C93A35" />
              </g>
            ))}
          </g>
        )}

        {/* Back arm (left) with elbow/forearm joint */}
        <g transform={`translate(${-36 * sh}, -282) rotate(${leftArmRot})`}>
          <rect x={-11} y={0} width={22} height={52} rx={11} fill={st.skinShade} />
          <rect x={-11} y={24} width={22} height={7} rx={3} fill={st.tunicAccent} />
          <g transform={`translate(0, 44) rotate(${leftElbowRot})`}>
            <rect x={-10} y={0} width={20} height={48} rx={10} fill={st.skinShade} />
            <circle cx={0} cy={50} r={10.5} fill={st.skinShade} />
            {pose === 'holdBow' && (
              <g transform="translate(0, 46) rotate(-36)">
                <path
                  d="M 8 -96 Q 62 0 8 96"
                  stroke="#7A4924"
                  strokeWidth={7}
                  fill="none"
                  strokeLinecap="round"
                />
                <line x1={8} y1={-92} x2={8} y2={92} stroke="#F5EBDC" strokeWidth={2.2} />
              </g>
            )}
          </g>
        </g>

        {/* Torso */}
        <path
          d={`M ${-42 * sh} -286 Q 0 -300 ${42 * sh} -286 L ${32 * sh} -205 L ${-32 * sh} -205 Z`}
          fill={st.tunic}
        />
        {/* Angavastra / Sash drape */}
        <path
          d={`M ${-34 * sh} -290 L ${26 * sh} -205 L ${4 * sh} -205 L ${-38 * sh} -266 Z`}
          fill={st.tunicAccent}
          opacity={0.92}
        />
        {/* Waist belt */}
        <rect
          x={-34 * sh}
          y={-216}
          width={68 * sh}
          height={12}
          rx={5}
          fill={st.dhotiTrim}
        />
        {/* Optional marigold/white garland */}
        {st.garland && (
          <g>
            <path
              d="M -24 -282 Q 0 -174 24 -282"
              stroke="#B85318"
              strokeWidth={4}
              fill="none"
            />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => {
              const frac = i / 10;
              const gx = -24 + frac * 48;
              const gy = -282 + Math.sin(frac * Math.PI) * 58;
              return (
                <circle
                  key={i}
                  cx={gx}
                  cy={gy}
                  r={6.2}
                  fill={i % 2 === 0 ? '#EB6D1E' : '#FFF7E4'}
                  stroke="rgba(40,18,8,0.28)"
                  strokeWidth={1.2}
                />
              );
            })}
          </g>
        )}

        {/* Front arm (right) with elbow/forearm joint */}
        <g transform={`translate(${36 * sh}, -282) rotate(${rightArmRot})`}>
          <rect x={-11} y={0} width={22} height={52} rx={11} fill={st.skin} />
          <rect x={-11} y={24} width={22} height={7} rx={3} fill={st.tunicAccent} />
          <g transform={`translate(0, 44) rotate(${rightElbowRot})`}>
            <rect x={-10} y={0} width={20} height={48} rx={10} fill={st.skin} />
            <circle cx={0} cy={50} r={10.5} fill={st.skin} />
            {pose === 'holdGada' && (
              <g transform="translate(0, 46) rotate(-24)">
                <rect x={-5} y={-110} width={10} height={116} rx={4} fill="#D59D36" />
                <circle cx={0} cy={-124} r={26} fill="#E9BC56" />
                <circle cx={0} cy={-152} r={8} fill="#F8DD8F" />
              </g>
            )}
          </g>
        </g>

        {/* Neck */}
        <rect x={-12} y={-312} width={24} height={24} rx={8} fill={st.skinShade} />

        {/* Head */}
        <g transform={`translate(0, -342) rotate(${headBob})`}>
          {/* Hair back */}
          <ellipse cx={0} cy={-6} rx={39} ry={40} fill={st.hair} />

          {/* Ears */}
          <circle cx={-34} cy={4} r={8} fill={st.skin} />
          <circle cx={34} cy={4} r={8} fill={st.skin} />
          <circle cx={-34} cy={12} r={4} fill="#EAB94C" />
          <circle cx={34} cy={12} r={4} fill="#EAB94C" />

          {/* Face oval */}
          <rect x={-32} y={-34} width={64} height={72} rx={30} fill={st.skin} />

          {/* Hair fringe */}
          <path d="M -32 -12 Q -12 -40 32 -14 Q 20 -40 -20 -38 Z" fill={st.hair} />

          {/* Tilak / Bindi */}
          {st.tilak === 'vaishnava' && (
            <g>
              <path
                d="M -4 -22 L -4 -10 Q 0 -6 4 -10 L 4 -22"
                stroke="#FBF2DD"
                strokeWidth={2.6}
                fill="none"
              />
              <line x1={0} y1={-19} x2={0} y2={-9} stroke="#D9453A" strokeWidth={2.2} />
            </g>
          )}
          {st.tilak === 'gold' && (
            <ellipse cx={0} cy={-14} rx={3} ry={6} fill="#F4C75C" />
          )}
          {st.tilak === 'bindi' && <circle cx={0} cy={-11} r={3.5} fill="#C62E35" />}

          {/* Eyebrows */}
          <g transform={`translate(0, ${browY})`}>
            <rect
              x={-20}
              y={-4}
              width={14}
              height={3.6}
              rx={2}
              fill={st.hair}
              transform={`rotate(${browTiltL}, -13, -2)`}
            />
            <rect
              x={6}
              y={-4}
              width={14}
              height={3.6}
              rx={2}
              fill={st.hair}
              transform={`rotate(${browTiltR}, 13, -2)`}
            />
          </g>

          {/* Eyes */}
          {blink ? (
            <g stroke="#1C1917" strokeWidth={2.6} strokeLinecap="round" fill="none">
              <path d="M -18 0 Q -12 3 -6 0" />
              <path d="M 6 0 Q 12 3 18 0" />
            </g>
          ) : (
            <g>
              <ellipse cx={-12} cy={0} rx={6} ry={4.6} fill="#FFFFFF" />
              <ellipse cx={12} cy={0} rx={6} ry={4.6} fill="#FFFFFF" />
              <circle cx={-11} cy={0} r={3.2} fill="#181210" />
              <circle cx={13} cy={0} r={3.2} fill="#181210" />
              <circle cx={-10} cy={-1.2} r={1.1} fill="#FFFFFF" />
              <circle cx={14} cy={-1.2} r={1.1} fill="#FFFFFF" />
            </g>
          )}

          {/* Nose */}
          <path d="M 0 0 L -2 8 L 3 9" stroke={st.skinShade} strokeWidth={2} fill="none" />

          {/* Beard / Moustache */}
          {st.beard && (
            <path d="M -26 14 Q 0 56 26 14 Q 18 32 0 36 Q -18 32 -26 14 Z" fill={st.hair} />
          )}
          {st.moustache && (
            <path
              d="M -18 11 Q -8 6 0 11 Q 8 6 18 11 Q 10 15 0 13 Q -10 15 -18 11 Z"
              fill={st.hair}
            />
          )}

          {/* Mouth (animated when speaking) */}
          {speaking && talkPhase > 0.25 ? (
            <ellipse
              cx={0}
              cy={15}
              rx={8}
              ry={3 + talkPhase * 5.5}
              fill="#5D2220"
            />
          ) : (
            <path
              d={mouthPath}
              stroke="#5D2220"
              strokeWidth={2.6}
              fill={expression === 'shock' ? '#5D2220' : 'none'}
              strokeLinecap="round"
            />
          )}

          {/* Crown / Hair ornament */}
          {st.crown === 'gold_peacock' && (
            <g>
              <PeacockFeather x={16} y={-40} rot={20} s={0.95} />
              <path
                d="M -30 -30 L -24 -58 L -8 -44 L 0 -64 L 8 -44 L 24 -58 L 30 -30 Z"
                fill="#EAB94C"
              />
              <rect x={-32} y={-34} width={64} height={9} rx={4} fill="#C68D24" />
              <circle cx={0} cy={-44} r={4.5} fill="#C8323B" />
            </g>
          )}
          {st.crown === 'bun_peacock' && (
            <g>
              <circle cx={0} cy={-44} r={16} fill={st.hair} />
              <PeacockFeather x={10} y={-42} rot={26} s={0.78} />
            </g>
          )}
          {st.crown === 'bun' && <circle cx={0} cy={-44} r={15} fill={st.hair} />}
          {st.crown === 'band' && (
            <g>
              <circle cx={0} cy={-46} r={13} fill={st.hair} />
              <rect x={-34} y={-28} width={68} height={8} rx={4} fill="#B2323A" />
              <circle cx={0} cy={-24} r={5} fill="#F2C85B" />
            </g>
          )}
          {st.crown === 'turban' && (
            <g>
              <ellipse cx={0} cy={-36} rx={40} ry={22} fill="#E47E35" />
              <path d="M -34 -30 Q 0 -48 34 -30" stroke="#F6C968" strokeWidth={5} fill="none" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};
