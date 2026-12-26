import React from 'react';
import { Composition, Still } from 'remotion';
import { ParallaxStage } from '../common/components/ParallaxStage';
import { SacredGeometry3D } from '../common/components/SacredGeometry3D';
import { HookTitle } from '../common/components/HookTitle';
import { ScripturePlaque } from '../common/components/ScripturePlaque';
import { DevanagariCaptions } from '../common/components/DevanagariCaptions';
import { ThumbnailFrame } from '../common/components/ThumbnailFrame';
import { SafeZoneOverlay } from '../common/components/SafeZoneOverlay';

const SampleShort: React.FC = () => (
  <ParallaxStage durationSec={75}>
    <SacredGeometry3D />
    <HookTitle
      eyebrow="ऋग्वेद 10.129"
      text="ब्रह्मांड से पहले क्या था?"
      endSec={4.5}
    />
    <ScripturePlaque
      source="ऋग्वेद, मण्डल 10, सूक्त 129 (नासदीय सूक्त)"
      shloka="नासदासीन्नो सदासीत्तदानीं"
      meaning="उस समय न असत् था, न सत् — केवल असीम रहस्य था।"
    />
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

const SampleThumb: React.FC = () => (
  <ThumbnailFrame
    accentTag="ऋग्वेद 10.129"
    headline="ब्रह्मांड से पहले क्या था?"
    subline="नासदीय सूक्त का रहस्य"
  >
    <SacredGeometry3D emberCount={16} />
  </ThumbnailFrame>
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
      component={SampleThumb}
      width={1080}
      height={1920}
    />
  </>
);
