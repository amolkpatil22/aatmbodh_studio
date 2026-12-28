import React from 'react';

export const CastShadow: React.FC<{ x: number; y: number; width?: number }> = ({
  x,
  y,
  width = 110,
}) => (
  <ellipse
    cx={x}
    cy={y}
    rx={width * 0.52}
    ry={14}
    fill="rgba(5, 16, 15, 0.34)"
  />
);
