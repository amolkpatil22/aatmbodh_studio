import React from 'react';
import { ThumbnailFrame } from '../../common/components/ThumbnailFrame';
import { SacredGeometry3D } from '../../common/components/SacredGeometry3D';
import type { ThemeName } from '../../common/themes/palette';
import scriptData from './script.json';

export const Thumbnail: React.FC<{ showSafeZones?: boolean }> = ({ showSafeZones = false }) => {
  const theme = (scriptData.theme as ThemeName) || 'sacred-gold-indigo';

  return (
    <ThumbnailFrame
      accentTag={scriptData.thumbnail?.accentTag}
      headline={scriptData.thumbnail?.headline ?? scriptData.title}
      subline={scriptData.thumbnail?.subline}
      theme={theme}
      showSafeZones={showSafeZones}
    >
      <SacredGeometry3D emberCount={16} />
    </ThumbnailFrame>
  );
};
