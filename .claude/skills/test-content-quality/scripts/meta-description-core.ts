import type { Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';
import { resolveMatchedUnitSpec, type UnitSpec } from './content-depth-core';

const META_DESCRIPTION_LIMIT = 160;
const EXCERPT_LIMIT = 120;

export function validateMetaDescription(filePath: string, contentRoot: string, specIndex: Map<string, UnitSpec>): Violation[] {
  const { outputRelpath, spec } = resolveMatchedUnitSpec(filePath, contentRoot, specIndex);
  const description = spec.inputs.seo.description;
  const length = [...description].length;
  if (length <= META_DESCRIPTION_LIMIT) return [];
  return [{
    file: filePath,
    line: 0,
    paragraph_excerpt: excerpt(description),
    rule: 'meta-description-length',
    evidence: `length ${length} > ${META_DESCRIPTION_LIMIT}; unit_id ${spec.unit_id}; output_relpath ${outputRelpath}`
  }];
}

function excerpt(value: string): string {
  const chars = [...value];
  return chars.length <= EXCERPT_LIMIT ? value : `${chars.slice(0, EXCERPT_LIMIT).join('')}...`;
}
