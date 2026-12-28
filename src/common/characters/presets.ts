import type { CharacterPreset } from '../../types/episode';

export interface CharacterStyle {
  skin: string;
  skinShade: string;
  hair: string;
  tunic: string;
  tunicAccent: string;
  dhoti: string;
  dhotiTrim: string;
  crown?: 'gold_peacock' | 'band' | 'bun' | 'bun_peacock' | 'turban' | 'none';
  garland?: boolean;
  tilak?: 'gold' | 'vaishnava' | 'bindi' | 'none';
  moustache?: boolean;
  beard?: boolean;
  gender: 'male' | 'female';
  shoulderScale?: number;
  defaultProp?: 'bow' | 'gada' | 'none';
}

export const CHARACTER_PRESETS: Record<CharacterPreset, CharacterStyle> = {
  krishna: {
    skin: '#365CA8',
    skinShade: '#264380',
    hair: '#1A2438',
    tunic: '#365CA8',
    tunicAccent: '#EAB94C',
    dhoti: '#EBB949',
    dhotiTrim: '#9F6A18',
    crown: 'gold_peacock',
    garland: true,
    tilak: 'vaishnava',
    gender: 'male',
    shoulderScale: 1.0,
    defaultProp: 'none',
  },
  brahmin: {
    skin: '#A57E5F',
    skinShade: '#876449',
    hair: '#2B221D',
    tunic: '#E5A14B',
    tunicAccent: '#F8EED8',
    dhoti: '#F4EDE0',
    dhotiTrim: '#C99B58',
    crown: 'bun_peacock',
    tilak: 'vaishnava',
    gender: 'male',
    shoulderScale: 0.96,
    defaultProp: 'none',
  },
  warrior: {
    skin: '#BC8C66',
    skinShade: '#9B704F',
    hair: '#241B17',
    tunic: '#A52F38',
    tunicAccent: '#E5B451',
    dhoti: '#3B5673',
    dhotiTrim: '#E5B451',
    crown: 'band',
    tilak: 'gold',
    gender: 'male',
    shoulderScale: 1.02,
    defaultProp: 'bow',
  },
  rishi: {
    skin: '#B98E6A',
    skinShade: '#987152',
    hair: '#D9D4C8',
    tunic: '#DA7F38',
    tunicAccent: '#F2C57C',
    dhoti: '#E88F46',
    dhotiTrim: '#F9E7C4',
    crown: 'bun',
    tilak: 'vaishnava',
    beard: true,
    moustache: true,
    gender: 'male',
    shoulderScale: 0.98,
    defaultProp: 'none',
  },
  bhim: {
    skin: '#A97A56',
    skinShade: '#875F41',
    hair: '#1D1815',
    tunic: '#F4EFE4',
    tunicAccent: '#DDA944',
    dhoti: '#EFE6D2',
    dhotiTrim: '#C68C2E',
    crown: 'gold_peacock',
    moustache: true,
    tilak: 'gold',
    gender: 'male',
    shoulderScale: 1.24,
    defaultProp: 'gada',
  },
  youth_male: {
    skin: '#BD8E6B',
    skinShade: '#9B7051',
    hair: '#231C19',
    tunic: '#1B6F66',
    tunicAccent: '#E5B451',
    dhoti: '#F1E5CB',
    dhotiTrim: '#C9983A',
    crown: 'none',
    tilak: 'gold',
    gender: 'male',
    shoulderScale: 0.95,
    defaultProp: 'none',
  },
  adult_male: {
    skin: '#AE805E',
    skinShade: '#8D6447',
    hair: '#1F1B18',
    tunic: '#7D3B32',
    tunicAccent: '#E7BA5B',
    dhoti: '#F2E7D1',
    dhotiTrim: '#C28A2E',
    crown: 'turban',
    moustache: true,
    tilak: 'gold',
    gender: 'male',
    shoulderScale: 1.04,
    defaultProp: 'none',
  },
  youth_female: {
    skin: '#C89B79',
    skinShade: '#A97E5E',
    hair: '#201815',
    tunic: '#18756C',
    tunicAccent: '#F0C764',
    dhoti: '#B9463E',
    dhotiTrim: '#F0C764',
    crown: 'bun',
    tilak: 'bindi',
    gender: 'female',
    shoulderScale: 0.86,
    defaultProp: 'none',
  },
  adult_female: {
    skin: '#C29270',
    skinShade: '#A17557',
    hair: '#1E1714',
    tunic: '#8F3340',
    tunicAccent: '#EAB94E',
    dhoti: '#D67B3A',
    dhotiTrim: '#F1CA6B',
    crown: 'bun',
    tilak: 'bindi',
    gender: 'female',
    shoulderScale: 0.88,
    defaultProp: 'none',
  },
};
