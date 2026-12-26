import React from 'react';
import { Composition, Still } from 'remotion';
import { ParallaxStage } from '../common/components/ParallaxStage';
import { SacredGeometry3D } from '../common/components/SacredGeometry3D';
import { DevanagariCaptions } from '../common/components/DevanagariCaptions';
import { SafeZoneOverlay } from '../common/components/SafeZoneOverlay';

const SampleShort: React.FC = () => (
  <ParallaxStage>
    <SacredGeometry3D />
    <DevanagariCaptions
      cues={[
        {
          startSec: 0,
          endSec: 4,
          text: 'जब न आकाश था, न धरती… तब क्या था?',
        },
      ]}
    />
    <SafeZoneOverlay visible={false} mode="video" />
  </ParallaxStage>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="nasadiya-sukta-01"
      component={SampleShort}
      durationInFrames={30 * 75}
      fps={30}
      width={1080}
      height={1920}
    />
    <Still
      id="nasadiya-sukta-01-thumb"
      component={SampleShort}
      width={1080}
      height={1920}
    />
  </>
);
