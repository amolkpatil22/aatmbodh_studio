import React from 'react';
import { ParallaxStage } from '../../common/components/ParallaxStage';
import { SacredGeometry3D } from '../../common/components/SacredGeometry3D';
import { HookTitle } from '../../common/components/HookTitle';
import { ScripturePlaque } from '../../common/components/ScripturePlaque';
import { DevanagariCaptions, type CaptionCue } from '../../common/components/DevanagariCaptions';
import { SafeZoneOverlay } from '../../common/components/SafeZoneOverlay';
import { StoryAudioTracks, type TimedAudioClip } from '../../common/components/StoryAudioTracks';
import type { ThemeName } from '../../common/themes/palette';
import scriptData from './script.json';

export interface SceneProps {
  showSafeZones?: boolean;
  narration?: TimedAudioClip[];
  bgm?: TimedAudioClip;
  sfx?: TimedAudioClip[];
}

export const Scene: React.FC<SceneProps> = ({
  showSafeZones = false,
  narration = [],
  bgm,
  sfx = [],
}) => {
  const theme = (scriptData.theme as ThemeName) || 'sacred-gold-indigo';
  const cues: CaptionCue[] = scriptData.lines.map((line) => ({
    startSec: line.startSec,
    endSec: line.endSec,
    text: line.text,
    speaker: line.speaker,
  }));

  return (
    <ParallaxStage theme={theme} durationSec={scriptData.targetDurationSec}>
      <SacredGeometry3D />
      <HookTitle
        eyebrow={scriptData.hook?.eyebrow}
        text={scriptData.hook?.headline ?? scriptData.title}
        endSec={scriptData.hook?.endSec ?? 4.0}
        theme={theme}
      />
      <ScripturePlaque
        source={scriptData.scriptureProof.source}
        shloka={scriptData.scriptureProof.shloka}
        meaning={scriptData.scriptureProof.meaning}
        theme={theme}
        // Optional beat window: startSec={10} endSec={20}
      />
      <DevanagariCaptions cues={cues} theme={theme} />
      <StoryAudioTracks narration={narration} bgm={bgm} sfx={sfx} />
      <SafeZoneOverlay visible={showSafeZones} mode="video" />
    </ParallaxStage>
  );
};
