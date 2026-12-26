import React from 'react';

export const SafeZoneOverlay: React.FC<{ visible?: boolean; mode?: 'video' | 'thumbnail' }> = ({
  visible = false,
  mode = 'video',
}) => {
  if (!visible) return null;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 999 }}>
      {mode === 'video' ? (
        <>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 270, background: 'rgba(255,0,0,0.22)' }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 450, background: 'rgba(255,0,0,0.22)' }} />
          <div style={{ position: 'absolute', top: 270, bottom: 450, right: 0, width: 130, background: 'rgba(255,165,0,0.22)' }} />
          <div style={{ position: 'absolute', top: 270, bottom: 450, left: 0, width: 65, background: 'rgba(255,165,0,0.16)' }} />
        </>
      ) : (
        <>
          {/* 3:4 grid crop (cuts 240px top/bottom) and 4:5 feed crop (cuts 285px top/bottom) */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 285, background: 'rgba(255,0,0,0.28)' }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 285, background: 'rgba(255,0,0,0.28)' }} />
          <div style={{ position: 'absolute', top: 240, left: 0, right: 0, borderTop: '2px dashed #FFD700' }} />
          <div style={{ position: 'absolute', bottom: 240, left: 0, right: 0, borderBottom: '2px dashed #FFD700' }} />
          <div style={{ position: 'absolute', top: 285, bottom: 285, left: 80, borderLeft: '2px dashed #00E5FF' }} />
          <div style={{ position: 'absolute', top: 285, bottom: 285, right: 80, borderRight: '2px dashed #00E5FF' }} />
        </>
      )}
    </div>
  );
};
