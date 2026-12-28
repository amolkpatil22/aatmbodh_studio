import React from 'react';
import { Easing, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, FONTS } from '../theme';

interface TimelineItem {
  label: string;
  sublabel?: string;
}

export const Timeline: React.FC<{ items: TimelineItem[]; startSec: number }> = ({
  items,
  startSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const elapsed = Math.max(0, frame / fps - startSec);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
        padding: '32px 44px',
        background: 'rgba(3, 30, 28, 0.84)',
        border: `2px solid ${BRAND.captionBorder}`,
        borderRadius: 28,
        width: '82%',
      }}
    >
      {items.map((item, i) => {
        const appear = Easing.out(Easing.cubic)(
          Math.min(1, Math.max(0, (elapsed - i * 0.35) / 0.45)),
        );
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              opacity: appear,
              transform: `translateX(${(1 - appear) * -28}px)`,
            }}
          >
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: BRAND.goldMain,
                boxShadow: `0 0 18px ${BRAND.goldLight}`,
                flexShrink: 0,
              }}
            />
            <div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontWeight: 800,
                  fontSize: 34,
                  color: BRAND.cream,
                }}
              >
                {item.label}
              </div>
              {item.sublabel && (
                <div
                  style={{
                    fontFamily: FONTS.body,
                    fontWeight: 500,
                    fontSize: 24,
                    color: BRAND.goldLight,
                  }}
                >
                  {item.sublabel}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
