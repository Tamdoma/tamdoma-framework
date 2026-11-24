// Section Band Gate (whole-skill-default Step 9): validates a
// _component-library.html against the contracts.md Wrapper Rules band rule.
//
//   bun .claude/skills/design-create-components/scripts/verify-section-root-band.ts --library <path>
//
// Prints one SECTION_BAND_OUTSIDE_ROOT line per violation naming the
// component and exits 1; silent with exit 0 when the library passes.
import { readFileSync } from 'node:fs';
import { findSectionRootViolations } from './lib/section-root-band.js';

const flagIndex = process.argv.indexOf('--library');
if (flagIndex === -1 || !process.argv[flagIndex + 1]) {
  console.error('usage: verify-section-root-band.ts --library <component-library.html>');
  process.exit(2);
}

const violations = findSectionRootViolations(readFileSync(process.argv[flagIndex + 1]!, 'utf8'));
for (const v of violations) {
  console.log(`SECTION_BAND_OUTSIDE_ROOT: ${v.componentId} data-section="${v.dataSection}" nested inside <${v.ancestorTag}>`);
}
process.exit(violations.length > 0 ? 1 : 0);
