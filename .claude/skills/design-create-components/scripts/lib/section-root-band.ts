// Section-band rule check (kit/contracts.md Wrapper Rules): inside a
// comp-section-* comp-wrapper the data-section root is the first element
// child. An ancestor between wrapper and root (a band or wrap div) is refused —
// dev-build-astro copies from the root, so the band would be lost (#842).
// Parser: dev-build-astro/scripts/lib/comp-section-scan.js. Element A is an
// ancestor of root R inside wrapper W when A.start > W.start, A.start < R.start
// and A.end > R.start: preceding closed siblings (comp-label) end before
// R.start, self-closing elements end at their open tag. comp-block-* and
// standalone comp-{root} wrappers and bare section[data-section] markup are
// out of scope.
const { extractCompSections, attrValue } = require('../../../dev-build-astro/scripts/lib/comp-section-scan.js') as {
  extractCompSections: (html: string) => {
    sections: { compId: string; class: string | null; start: number; end: number }[];
    elements: { tag: string; start: number; end: number; openTag: string }[];
  };
  attrValue: (openTag: string, name: string) => string | null;
};

export interface SectionRootViolation {
  componentId: string;
  dataSection: string;
  ancestorTag: string;
}

export function findSectionRootViolations(html: string): SectionRootViolation[] {
  const { sections, elements } = extractCompSections(html);
  const violations: SectionRootViolation[] = [];
  for (const wrapper of sections) {
    if (!wrapper.compId.startsWith('comp-section-')) continue;
    if (!(wrapper.class ?? '').split(/\s+/).includes('comp-wrapper')) continue;
    for (const el of elements) {
      if (el.start <= wrapper.start || el.start >= wrapper.end) continue;
      const value = attrValue(el.openTag, 'data-section');
      if (value === null) continue;
      const ancestor = elements.find((a) => a.start > wrapper.start && a.start < el.start && a.end > el.start);
      if (ancestor) {
        violations.push({ componentId: wrapper.compId, dataSection: value, ancestorTag: ancestor.tag });
      }
    }
  }
  return violations;
}
