/**
 * LOG COVERAGE HELPERS
 *
 * Shared Summary-region extraction for the Coverage: line contract.
 * Consumers pass raw file content; this module owns frontmatter
 * stripping and region bounds so the validator and consumers cannot
 * disagree on where the Coverage line must live.
 */

import { removeFrontmatter } from './frontmatter-utils';

const SUMMARY_HEADING_PATTERN = /^## Summary[ \t]*$/m;
const NEXT_HEADING_PATTERN = /^## /m;
const RESIDUE_COVERAGE_PATTERN = /^Coverage:\s*residue:\s*\S/m;

/**
 * Return the text after the '## Summary' heading up to the next '## '
 * heading or end of body. Null when no '## Summary' heading exists.
 */
export function logSummaryRegion(content: string): string | null {
  const body = removeFrontmatter(content);
  const heading = SUMMARY_HEADING_PATTERN.exec(body);
  if (!heading) {
    return null;
  }
  const rest = body.slice(heading.index + heading[0].length);
  const nextIndex = rest.search(NEXT_HEADING_PATTERN);
  return nextIndex === -1 ? rest : rest.slice(0, nextIndex);
}

/**
 * True when the Summary region contains a 'Coverage: residue: <x>' line.
 */
export function logHasResidueCoverage(content: string): boolean {
  const region = logSummaryRegion(content);
  return region !== null && RESIDUE_COVERAGE_PATTERN.test(region);
}
