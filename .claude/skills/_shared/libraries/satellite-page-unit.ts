// The one field predicate answering "does this manifest unit describe a
// satellite page": an evidence_path under a site's 04-content/evidence/ dir
// and a unit_type outside the non-page kinds (absent unit_type counts as a
// page). No load-time work, no imports: readers that re-evaluate a stored
// record load the heavy page-evidence library only after this matches.
export const NON_PAGE_UNIT_TYPES = ['dilutor_choice', 'chrome', 'display'];

const EVIDENCE_DIR_MARKER = '/04-content/evidence/';

export function hasPageUnitFields(unit: { unit_type?: unknown; evidence_path?: unknown }): boolean {
  return !NON_PAGE_UNIT_TYPES.includes(String(unit.unit_type ?? ''))
    && String(unit.evidence_path ?? '').includes(EVIDENCE_DIR_MARKER);
}
