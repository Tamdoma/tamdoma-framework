# review-A — package-layout-repair

Base: `4d6c1ff7f` / reviewed head: `cd5298836441f19ff07c6ff72c2978af458fb6bc`.
Diff: `4d6c1ff7f...HEAD` — 9 files, +393/−141 (tests 05186bab3, records+schema 549e813d0, docs 30bcce34b, verify script cd529883).

## Verdict: nits (requesting merge)

## Evidence

- Every done-criterion proof rerun green on this head (report table): c1-parse 15/15, c5-rubric 25/25, c1-e2e, c2-e2e, c3-e2e, c3-e2e-blocked, c4-e2e all `check <label>: 0`; `check cheap: 0`; `akrogon verify` green on cd529883.
- Plan trace: D1 (schema/type/parser drop `heading`, legacy tolerated — proven by T-parse-2), D2 (`${url_path}: ${failure}` at verify:715), D3 (`rerunComparison` accepts `pass`/`skipped` at :192), D4 (merge + writes unconditional; variety-file legs + p2_coverage inside `>= 2` at :738 and :887), D5 (`spec_path` stamped at row creation, `:534/:557/:565`, stripped from blocked file rows), D6/D7 (rubric ownership rule + verify doc lines), D8 (halt-first preserved — c4-e2e proves no request before PHOTO halt).
- Live contracts: `resolve-gate.ts:84` ignores `spec_path` (repair hold is `repairs.length` only) so the new finding-driven value breaks nothing; `design-prep.test.ts` 12/12 green keeps criterion 1's second half; no remaining `heading` references in records or verify.
- Docs: changed pages match code (pass/skipped rerun, any-count merge, per-row spec_path, INSUFFICIENT_SITES removed from halt list — consistent since verify never throws it). `.claude/skills/AREA.md` does not describe this behavior (generic catalog); no documented behavior changed there. No lesson lines touched.
- Test-Change trailers: only commit `05186bab3` changed test files and carries them; later commits touch no `src/test-files.ts`-matched path.

## Nits

- **N1** — `findings!.pairs` non-null assertion in the second `>= 2` block (verify-rendered-review.ts:890). Two sibling `siteIds.length >= 2` blocks now hold the invariant that `findings` is non-null inside them; a later reorder moving p2_coverage above the variety read would produce `Cannot read properties of null` at runtime rather than a type error. Deferred: safe today — the first block always assigns `findings` before its `}` (parse throws otherwise) and both blocks share the same condition; the plan's restructure is a faithful translation. Promotion: any future edit reordering the blocks or a typecheck-time `strict` complaint.
- **N2** — `rerunComparison` accepts `skipped` at any site count, so a ≥2-site network missing a comparison payload proceeds past the rerun where it used to halt `INSUFFICIENT_SITES`. Deferred: D3/D7 accepted `skipped` unconditionally by design (one call site, no second comparison run), and missing review/capture state still halts later (SITE_REVIEW_MISSING, REVIEW_CAPTURE_RECAPTURE); the pairwise comparison result has no downstream consumer. Promotion: a real network whose verify advances with an unjudged pairwise comparison, or a consumer added for the comparison output.

## Fixes

None. Criteria 1–5 all have green proofs on the reviewed head; halt order, request `source`, and B's dissent exclusion held; no report gap material to correctness.
