export const THEMES = {
  'sacred-gold-indigo': {
    bgRadial: 'radial-gradient(circle at 50% 35%, #1E2448 0%, #090B16 78%)',
    gold: '#D4A53A',
    goldBright: '#F6C96A',
    parchmentText: '#FFF8E7',
    captionBg: 'rgba(11, 13, 28, 0.62)',
    captionBorder: 'rgba(212, 165, 58, 0.45)',
  },
  'vedic-parchment': {
    bgRadial: 'radial-gradient(circle at 50% 35%, #3B2818 0%, #140D08 80%)',
    gold: '#E2B45A',
    goldBright: '#FFE09E',
    parchmentText: '#FDF6E3',
    captionBg: 'rgba(24, 15, 9, 0.68)',
    captionBorder: 'rgba(226, 180, 90, 0.5)',
  },
  'rudra-crimson': {
    bgRadial: 'radial-gradient(circle at 50% 35%, #4A141C 0%, #0D0508 80%)',
    gold: '#E09F3E',
    goldBright: '#FFB74D',
    parchmentText: '#FFF5F0',
    captionBg: 'rgba(20, 6, 10, 0.68)',
    captionBorder: 'rgba(224, 159, 62, 0.45)',
  },
} as const;

export type ThemeName = keyof typeof THEMES;
