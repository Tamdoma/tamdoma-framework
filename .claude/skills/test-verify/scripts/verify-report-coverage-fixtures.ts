#!/usr/bin/env bun

// Corpus coherence check for the agent-executed verify/report-coverage
// subroutine. The spec contract is owned by verify-spec-contracts.ts; this
// file validates only the declared corpus surface: every case is parseable,
// its sections stay inside the spec's compared set, its declared codes are
// known, and the corpus carries both verdicts. Corpus case expectations are
// hand-authored answers, never derived from the spec text.

import { checkReportCoverageCorpus } from './verify-spec-contracts';
import { readFileSync } from 'node:fs';

const spec = readFileSync('.claude/skills/test-verify/subroutines/verify/report-coverage.md', 'utf8');
const failures = checkReportCoverageCorpus(spec);
for (const failure of failures) console.log(`  [FAIL] ${failure}`);
console.log(`Results: ${failures.length === 0 ? 'all checks passed' : `${String(failures.length)} failed`}`);
process.exit(failures.length > 0 ? 1 : 0);
