import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { MOOD_PALETTES } from '../theme';
import type { VisualMood } from '../../types/episode';

interface LandscapeProps {
  mood: VisualMood;
  kind: 'desert' | 'meadow' | 'night_camp' | 'dawn_hills' | 'temple' | 'cosmos';
  layer: 'far' | 'mid' | 'ground' | 'foreground';
}

export const Landscapes: React.FC<LandscapeProps> = ({ mood, kind, layer }) => {
  const p = MOOD_PALETTES[mood];
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wave = Math.sin((frame / fps) * 3.8) * 8;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg viewBox="0 0 1200 1000" preserveAspectRatio="xMidYMax slice" width="100%" height="100%">
        {layer === 'far' && (
          <g>
            {kind === 'cosmos' ? (
              <g opacity={0.28}>
                <circle cx="600" cy="480" r="240" fill="none" stroke={p.accent} strokeWidth={2} />
                <circle cx="600" cy="480" r="340" fill="none" stroke={p.accent} strokeWidth={1.5} strokeDasharray="8 12" />
                <circle cx="600" cy="480" r="440" fill="none" stroke={p.accent} strokeWidth={1} opacity={0.6} />
              </g>
            ) : (
              <path
                d="M -100 660 Q 160 540 380 610 T 860 590 T 1320 620 L 1320 1000 L -100 1000 Z"
                fill={p.hillFar}
              />
            )}
            {kind === 'temple' && (
              <g transform="translate(830, 445)" fill={p.hillMid} opacity={0.9}>
                <path d="M 40 160 L 65 70 L 82 20 L 99 70 L 124 160 Z" />
                <rect x="20" y="150" width="124" height="55" />
                <circle cx="82" cy="14" r="6" fill={p.accent} />
              </g>
            )}
          </g>
        )}

        {layer === 'mid' && (
          <g>
            <path
              d="M -120 710 Q 220 610 520 695 T 1320 675 L 1320 1000 L -120 1000 Z"
              fill={p.hillMid}
            />
            {kind === 'night_camp' && (
              <g transform="translate(180, 628)">
                <polygon points="0,78 52,18 104,78" fill="#D59A4B" />
                <line x1="52" y1="18" x2="52" y2="-18" stroke="#F6E5BD" strokeWidth={3} />
                <polygon points={`52,-18 ${86 + wave},-6 52,4`} fill="#CE473B" />
                <g transform="translate(760, 0)">
                  <polygon points="0,78 52,18 104,78" fill="#3B5B82" />
                  <line x1="52" y1="18" x2="52" y2="-18" stroke="#F6E5BD" strokeWidth={3} />
                  <polygon points={`52,-18 ${86 - wave},-6 52,4`} fill="#E8B84E" />
                </g>
              </g>
            )}
            {kind === 'meadow' && (
              <g transform="translate(930, 320)">
                <path d="M 0 430 Q 20 280 -10 150 L 36 150 Q 46 280 72 430 Z" fill="#6D4B32" />
                <ellipse cx="-20" cy="120" rx={120} ry={78} fill="#3E7446" />
                <ellipse cx="64" cy="95" rx={105} ry={70} fill="#4C8653" />
                <ellipse cx="14" cy="150" rx={110} ry={66} fill="#35663C" />
              </g>
            )}
            {kind === 'desert' && (
              <g transform="translate(980, 480)">
                <path d="M 0 240 L 14 90 L 28 240 Z" fill="#5B442D" />
                <path d="M 14 140 L -36 104" stroke="#5B442D" strokeWidth={8} />
                <ellipse cx="-42" cy="92" rx={76} ry={22} fill="#4D6037" />
                <ellipse cx="30" cy="76" rx={88} ry={24} fill="#5E7342" />
              </g>
            )}
          </g>
        )}

        {layer === 'ground' && (
          <g>
            <path
              d="M -120 790 Q 320 760 660 792 T 1340 785 L 1340 1000 L -120 1000 Z"
              fill={p.groundTop}
            />
            <rect x="-120" y="845" width="1460" height="160" fill={p.groundBottom} />
          </g>
        )}

        {layer === 'foreground' && kind !== 'cosmos' && (
          <g opacity={0.42}>
            {[
              { x: 40, s: 1.0 },
              { x: 185, s: 0.72 },
              { x: 960, s: 0.85 },
              { x: 1120, s: 1.1 },
            ].map((tuft, idx) => (
              <g key={idx} transform={`translate(${tuft.x}, 995) scale(${tuft.s})`} fill={p.groundBottom}>
                <path d="M -28 20 Q -18 -54 -4 -84 Q 4 -34 10 20 Z" />
                <path d="M -4 20 Q 12 -64 34 -96 Q 22 -32 24 20 Z" />
                <path d="M -44 20 Q -48 -42 -66 -68 Q -34 -34 -22 20 Z" />
              </g>
            ))}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
