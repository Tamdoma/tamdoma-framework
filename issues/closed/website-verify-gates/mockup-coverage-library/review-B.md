# Review B: mockup-coverage-library

Base: `dc6688cb7` · Reviewed head: `3ee86b777` (code `cc9f4f2f4` + lesson commit)

## Verdict: nits

All four done-criteria verified against the diff and live runs. No Fix findings.

## Criteria check

1. **Sentence granularity + four defect fixes** — `writer-extractor` emits blocks (paragraphs, list items, table rows, blockquote parts) split into sentences by `splitSentences`; `pages` filter applied at manifest-unit and HTML-pairing level; `<!-- -->` comment lines skipped; markdown stripped in `normalizeText`. Five `defects/*` fixtures cover the defects plus the sentence-split proof; all were red pre-fix (worker-1 evidence) and green post-fix.
2. **Summary + report path** — `run-coverage.ts` prints `COVERAGE <status> matched=N missing=N invented=N` and the report lands at `<deliverable_dir>/_coverage-report.json`; `log_path` never written (asserted by harness `!existsSync` guards on both handoffs' log paths). Verified by a real CLI run: `COVERAGE pass matched=1 missing=0 invented=0`, exit 0, report file present.
3. **In-skill invocation** — `page-builder.md` Step 7.1 runs the gate with `--pages <page_type>`; `page-assembler.md` Step 6.5 runs it on the full handoff before the execution log; exit 1 = `FAIL: MOCKUP_COVERAGE`, exit 2 = `HALT: <code>`. Producer-handoff shape detection makes this work without a fabricated verifier handoff.
4. **bun test green** — `verify-fixtures.test.ts`: 26 pass, 0 fail (25 fixtures + CLI test). `hooks:parity` 36/36, `contracts:verify` ok, `test:mockup-refine` pass, `tsc --strict` clean.

## Nits

- **N1.** `--pages ""` or `inputs.pages: []` yields a vacuous pass (empty filter → zero writers → zero missing). Upstream handoff validation makes `pages` required and non-empty, so this is unreachable through the sanctioned path; a `MISSING_INPUT` halt on an explicitly empty filter would be stricter.
- **N2.** `page-builder.md` runs the gate at Step 7.1, after the per-page log is written at Step 7 — the build log cannot record the gate result. A49's "before writing the log" intent is fully honored in `page-assembler` (Step 6.5 precedes Step 7); the builder ordering is cosmetic.
- **N3.** `emitBlock` pairs `rawSentences[i]` with `normalizedSentences[i]`; markdown stripping can only merge sentences, so `text` display could misattribute in an edge case. Report `text` is diagnostic only; status/normalized are unaffected.
- **N4.** `isCommentLine` covers only whole-line `<!-- ... -->`; inline-suffix comments (`<!-- c --> trailing`) count as prose. Documented multi-line limitation covers the residue class.

## Notes

- `invented` counts boilerplate (nav/footer) by design — informational, never gates. `structuredText` (whitespace-preserving) replaced `root.text` so adjacent elements don't merge into false invented sentences.
- `verify-refine-fixtures.ts` updated for the `sentences` rename — required consumer fix, verified by `test:mockup-refine`.
- `test-verify/verify/mockup-content-coverage.md` still says "paragraph" — stale wording, outside owned surface, already flagged in plan notes.
- Reusable lesson recorded on branch: leaf artifacts belong to the registered checkout (`learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md`).

## Evidence

- `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` → 26 pass, 0 fail
- `bun run hooks:parity` → 36 pass, 0 fail; `bun run contracts:verify` → contracts: ok
- `bun run test:mockup-refine` → PASS
- CLI: `run-coverage.ts --handoff <producer-handoff>` → `COVERAGE pass matched=1 missing=0 invented=0`, exit 0, `_coverage-report.json` written under deliverable dir
- `tsc --noEmit --strict` on library scripts + consumers → exit 0
