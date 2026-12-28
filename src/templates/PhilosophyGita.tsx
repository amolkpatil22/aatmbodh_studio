import React from 'react';
import type { EpisodeRenderProps } from '../types/episode';
import { EpisodeRenderer } from './EpisodeRenderer';

export const PhilosophyGita: React.FC<EpisodeRenderProps> = (props) => (
  <EpisodeRenderer {...props} />
);
