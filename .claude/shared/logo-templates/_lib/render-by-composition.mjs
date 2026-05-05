import { renderRoundelIconOnly } from './compositions/roundel-icon-only.mjs';
import { renderRoundelWithMonogram } from './compositions/roundel-with-monogram.mjs';
import { renderWordmarkInline } from './compositions/wordmark-inline.mjs';
import { renderWordmarkStacked } from './compositions/wordmark-stacked.mjs';

const renderers = {
  'wordmark-stacked': renderWordmarkStacked,
  'wordmark-inline': renderWordmarkInline,
  'roundel-with-monogram': renderRoundelWithMonogram,
  'roundel-icon-only': renderRoundelIconOnly
};

export function renderByComposition(compositionVariant, model) {
  return renderers[compositionVariant](model);
}
