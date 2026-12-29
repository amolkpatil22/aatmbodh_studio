import React from 'react';

interface CastShadowProps {
  x: number;
  y: number;
  width?: number;
  longShadow?: boolean;
  facing?: 'left' | 'right';
}

export const CastShadow: React.FC<CastShadowProps> = ({
  x,
  y,
  width = 110,
  longShadow = false,
  facing = 'right',
}) => {
  if (longShadow) {
    const dir = facing === 'right' ? -1 : 1;
    return (
      <g>
        <ellipse cx={x} cy={y} rx={width * 0.48} ry={13} fill="rgba(5, 16, 15, 0.36)" />
        <polygon
          points={`${x - width * 0.28},${y - 4} ${x + width * 0.28},${y - 4} ${x + dir * width * 2.1},${y + 38} ${x + dir * width * 1.4},${y + 42}`}
          fill="rgba(5, 16, 15, 0.22)"
        />
      </g>
    );
  }
  return (
    <ellipse
      cx={x}
      cy={y}
      rx={width * 0.52}
      ry={14}
      fill="rgba(5, 16, 15, 0.34)"
    />
  );
};
