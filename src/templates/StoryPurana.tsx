import React from 'react';
import type { EpisodeRenderProps } from '../types/episode';
import { EpisodeRenderer } from './EpisodeRenderer';

export const StoryPurana: React.FC<EpisodeRenderProps> = (props) => (
  <EpisodeRenderer {...props} />
);
