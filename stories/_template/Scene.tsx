import React from 'react';
import { ParallaxStage } from '../../common/components/ParallaxStage';
import { SacredGeometry3D } from '../../common/components/SacredGeometry3D';
import { DevanagariCaptions, CaptionCue } from '../../common/components/DevanagariCaptions';
import { SafeZoneOverlay } from '../../common/components/SafeZoneOverlay';
import scriptData from './script.json';

export const Scene: React.FC<{ showSafeZones?: boolean }> = ({ showSafeZones = false }) => {
  const cues: CaptionCue[] = scriptData.lines.map((line) => ({
    startSec: line.startSec,
    endSec: line.endSec,
    text: line.text,
    speaker: line.speaker,
  }));

  return (
    <ParallaxStage>
      <SacredGeometry3D />
      <DevanagariCaptions cues={cues} />
      <SafeZoneOverlay visible={showSafeZones} mode="video" />
    </ParallaxStage>
  );
};
