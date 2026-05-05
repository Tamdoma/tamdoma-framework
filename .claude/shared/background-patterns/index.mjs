import * as diagonalLines from './diagonal-lines.mjs';
import * as dotGrid from './dot-grid.mjs';
import * as radialFade from './radial-fade.mjs';
import * as solidWithAccentBand from './solid-with-accent-band.mjs';
import * as subtleNoise from './subtle-noise.mjs';
import * as topographic from './topographic.mjs';

export const backgroundPatterns = {
  'diagonal-lines': diagonalLines,
  'dot-grid': dotGrid,
  'radial-fade': radialFade,
  'solid-with-accent-band': solidWithAccentBand,
  'subtle-noise': subtleNoise,
  topographic
};
