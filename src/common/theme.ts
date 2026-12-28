import { loadFont as loadNotoDevanagari } from '@remotion/google-fonts/NotoSansDevanagari';
import { loadFont as loadRozhaOne } from '@remotion/google-fonts/RozhaOne';
import type { VisualMood } from '../types/episode';

const noto = loadNotoDevanagari('normal', {
  weights: ['500', '700', '800'],
  subsets: ['devanagari', 'latin'],
});

const rozha = loadRozhaOne('normal', {
  weights: ['400'],
  subsets: ['devanagari', 'latin'],
});

export const FONTS = {
  body: noto.fontFamily,
  display: rozha.fontFamily,
};

/**
 * Brand tokens derived from root `aatmbodh_logo.png`:
 * Deep dark teal/emerald backdrop, antique golden flute, peacock emerald feather, warm cream wordmark.
 */
export const BRAND = {
  tealDeep: '#022826',
  tealMid: '#07433E',
  tealBright: '#158478',
  goldLight: '#F7D77F',
  goldMain: '#E2B04A',
  goldDeep: '#B57F25',
  cream: '#F8F0DC',
  ink: '#081817',
  captionBg: 'rgba(6, 26, 25, 0.82)',
  captionBorder: 'rgba(226, 176, 74, 0.42)',
};

export interface MoodPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sun: string;
  hillFar: string;
  hillMid: string;
  groundTop: string;
  groundBottom: string;
  accent: string;
  particle: string;
  dark: boolean;
}

export const MOOD_PALETTES: Record<VisualMood, MoodPalette> = {
  aatmbodh_teal_gold: {
    skyTop: '#032B28',
    skyMid: '#09504A',
    skyBottom: '#1C796E',
    sun: '#F6D379',
    hillFar: '#0A4741',
    hillMid: '#073632',
    groundTop: '#0E4E46',
    groundBottom: '#042523',
    accent: '#E2B04A',
    particle: '#F8DE94',
    dark: true,
  },
  saffron_desert: {
    skyTop: '#D67032',
    skyMid: '#EE9E4A',
    skyBottom: '#FAD089',
    sun: '#FFF2C2',
    hillFar: '#D88F4E',
    hillMid: '#BC6F35',
    groundTop: '#DF9B52',
    groundBottom: '#A65F2A',
    accent: '#F6D379',
    particle: '#FFF0B8',
    dark: false,
  },
  emerald_forest: {
    skyTop: '#7FB79E',
    skyMid: '#B9DAC1',
    skyBottom: '#E7E9C8',
    sun: '#FFF6CE',
    hillFar: '#6C9B7C',
    hillMid: '#4A7B5B',
    groundTop: '#C9B483',
    groundBottom: '#5D7D4E',
    accent: '#F3C75B',
    particle: '#E8F7C6',
    dark: false,
  },
  indigo_night: {
    skyTop: '#071226',
    skyMid: '#132547',
    skyBottom: '#263C66',
    sun: '#F4E3B2',
    hillFar: '#162846',
    hillMid: '#101F37',
    groundTop: '#1A2D46',
    groundBottom: '#091221',
    accent: '#F5C443',
    particle: '#FFD86B',
    dark: true,
  },
  dawn_peach: {
    skyTop: '#5E6C9E',
    skyMid: '#C98A86',
    skyBottom: '#F6C89F',
    sun: '#FFF0C6',
    hillFar: '#9D7B7E',
    hillMid: '#6E5B62',
    groundTop: '#A8825E',
    groundBottom: '#5F4B3B',
    accent: '#F7D275',
    particle: '#FFE4A8',
    dark: false,
  },
  cosmic_vedic: {
    skyTop: '#040C18',
    skyMid: '#072A34',
    skyBottom: '#0C484D',
    sun: '#F5D376',
    hillFar: '#083339',
    hillMid: '#052227',
    groundTop: '#0A3C3B',
    groundBottom: '#031518',
    accent: '#E9BD5A',
    particle: '#FFE79A',
    dark: true,
  },
};

export const SAFE_ZONES = {
  short: {
    width: 1080,
    height: 1920,
    captionTopPct: 11.5, // top-center safe zone
    igGridCropTopPx: 240, // 9:16 -> 3:4 center crop cuts top 240px & bottom 240px
    igGridCropBottomPx: 240,
    igThumbTitleTopPx: 290,
    igThumbTitleMaxY: 1100,
    reelsBottomUiPx: 450,
  },
  long: {
    width: 1920,
    height: 1080,
    captionBottomPct: 10,
  },
};
