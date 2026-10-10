# Review A: section-content-authority

Base: `09f8b8047` | Reviewed head: `5aba93631` | Debate: no (no positions/rebuttals expected)

## Verification evidence

- Re-ran on lane head: `hooks:parity` 17/17, `contracts:verify` ok, `test:composition-rules` 17/17, `test:canonical-section-coherence` 2/2, `test:extract-template-family` all pass incl. new two-source/props-only/conditional-partial fixtures, `test:n1-content-source` all pass, `test:canonical-data-sources` 18/18, `bun test composition-spine.test.ts` 19/19, `bun run hooks:selftest` 2246/0 in 113s.
- Diff inspected file-by-file: `content-authority.js`, `extract-template-family.ts`, `verify-composition-coverage.js`, all doc edits, spine test, recordings' `session.json`/`meta.json`/transcript greps.
- No `Test-Change:` trailers owed: no existing file under a test path was modified (`verify-composition-rules-fixtures.js` is under `scripts/`, not matched by `src/test-files.ts`).
- No `AREA.md` in diff; no dead-pointer claims found in edited docs.

## Findings

### Fixes

None. Done-criteria 1–10 each have a passing proof: ordering/reversal by extract fixtures, named errors by normalizer + composition-rules negatives, orphan-by-removal fixture, props-only zero-consumer count + empty-payload `SECTION_FIELD_EMPTY`, slice binding/collision/stale-vocabulary fixtures, conditional-partial `UNRESOLVED_CONTENT_SOURCE`, unchanged scalar keys (all old fixtures pass), shared normalizer across validator verifier + coverage + spine stage 3, spine runs in `hooks:selftest`, and stage-10 is a real recorded worker run (session.json verified: `claude -p --model claude-sonnet-5-5 ... --allowedTools Skill`, dispatch `dev-assemble-batch`, child tier check asserted in-test).

### Nits

- **N1**: `consumer: "props"` is accepted (kebab-valid) though it aliases the reserved marker. No real source produces it today — collision detection catches equal IDs. Promote if a legit `props` writer ID is ever needed.
- **N2**: Recordings live under `.temp/proof-34b/consumer-spine`, not the design's `consumer` path — a concurrent-lane conflict; same trust path, disclosed in report.md. Promote only if another leaf hard-requires the exact dir name.
- **N3**: Recording provenance sits in `meta.json` + `capture.ts` header rather than a README as brief-4 §2.6 named. Same information content (source, revision, date, command); format deviation only.
- **N4**: `validateSourceMarkers` in the fixture verifier skips `CONTENT_SOURCE_UNKNOWN` when a page has no `writtenSections` entry (validator prose resolves the page file unconditionally). Fixture-shape limitation disclosed by U2; low consequence — missing-file case is covered by Gate 11's unresolvable-page HALT in prose, not exercised by the runner.

## Verdict

`ready`
