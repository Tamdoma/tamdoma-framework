# Implementation report: review-image-kind

Date: 2026-11-29. Seat: A, implement. Serial-solo run (one unit, per plan.md): no workers, no sub-briefs.

## Base and head

- Refresh at pass start: prior base `9c04920ffc` (the plan-time `AKROGON_BASE`), new base `3674ca9aca` (origin/main carrying the merged sibling leaf `review-html-no-store`); prior head `9a3e689bcd` (plan-time test commit) rebased cleanly to `4dc0024d6d` with no conflicts. A second refresh before implement end found the branch already up to date.
- Committed head: `bf8b485b5b` on branch `review-image-kind` over `3674ca9aca`.

## Changed files and reasons

- `integrations/lens/review-csp-contract.ts` — the locked product change (design decision 2a, plan D1): `'image-element'` appended to `REVIEW_REQUEST_KINDS` and its requirement row `{ requiredSource: REVIEW_API_ORIGIN, baseDirective: 'img-src', directiveChains: [['img-src', 'default-src']] }` added to `REVIEW_CSP_REQUIREMENTS`. No logic change anywhere.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — the `image-element` branch as the fifth `oneOf` member of `$defs.reviewCspVerdict` (plan D2): `governing_directives` one item from `[null, "img-src", "default-src"]`, other properties byte-copied from the `api-connection` branch. 13-line insertion; the file's compact formatting preserved (a first `json.dump` reserialization reformatting 2060 lines was reverted before commit).
- `integrations/lens/README.md` — plan D7: fifth row in the CSP requirements table (Image element, `img-src` → `default-src`, the API origin), "four" → "five".
- `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` — one wrong expectation corrected in the planned tests: the two inline-style override literals (`explicit-inline-style-overrides`, `admitted-inline-style-overrides`) lacked the `image-element` key, a transcription gap found red on the first green run; the governing value `[null]` is real output. Committed in the implementation commit with its `Test-Change:` trailer.

## Commands run and proof results

Each proof records command, commit and result. All output kept through `akrogon run-check` or the verify receipt.

### Criterion 1 — reconcile/evaluate at the contract boundary and the shared case table

- `akrogon run-check --name lens-contract -- bun test ./integrations/tests/lens.test.ts` on `bf8b485b5b` → exit 0, 88 pass 0 fail (0.13s). `check lens-contract: 0 implementation/check-lens-contract-1795910655564-2458348.log`. Covers the matrix test (exact outputs for `img-src 'self'`, `default-src 'self'` append, `img-src 'none'`, before/after evaluate verdicts, chain-absent `[null]` case) and the precedence test.
- `akrogon run-check --name deploy-core-review -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` on `bf8b485b5b` → exit 0, 468 pass 0 fail (39s). `check deploy-core-review: 0 implementation/check-deploy-core-review-1795910686927-2459964.log`. Covers the shared case table iterated by the wrapper parity test (exact reconciled outputs through the installed wrapper, governing directives, idempotence) and the connector probe loop over the three new image cases.

### Criterion 2 — deploy-log schema branch

- Same `deploy-core-review` run, same commit, exit 0: `review CSP verdict schema binds request kinds to canonical directive chains` green — the three-occurrence proof governed by `img-src`/`default-src`/`null` validates, the `connect-src`-governed image verdict is rejected.

### Criterion 3 — probe refusal naming image-element

- Same `deploy-core-review` run, same commit, exit 0: `review widget probe refuses an image-blocking enforced policy naming image-element` green — `REVIEW_CSP_REFUSED` with `failing_request_kinds` exactly `["image-element"]` at the real `probeReviewWidget` boundary.

### Checks

- `akrogon verify` on `bf8b485b5b` → `verify leaf bf8b485b5bbea521bb037ac38e97a86369cec8f0: green`; `verify setup: 0` and `verify cheap: 0` (`implementation/check-setup-1795910691794-2473233.log`, `implementation/check-cheap-1795910715680-2473233.log`). No advisory configured. No merge_checks run, per rule.

### Intermediate red (in-leaf cause), repaired

- `deploy-core-review-green` first run (`implementation/check-deploy-core-review-green-1795910618480-2422094.log`) on the uncommitted product edit: 467 pass 1 fail — the parity test failed on the two literals missing the `image-element` key (cause inside the leaf's diff, the planned-test transcription gap). Corrected as above; the rerun is fully green. No retry/known-red judgment needed: the cause was in the leaf's own test file.

## Docs

- `integrations/lens/README.md` edited (above). Sweep for other staleness after the diff: the only "four required request kinds" hit is inside a recorded fixture transcript under `test-audit-technical-seo/kit/fixtures/recordings/` — recording data, not a doc; no live doc names the kind count. `dev-cf-workers-deploy` SKILL.md, quickref, review-deploy phase doc verified in the plan and unchanged. No AREA.md affected.

## Known limitations and unverified criteria

- None unverified. Limitations carried from the plan: browser-level and live-deploy behavior stay unproven per signpost 5a (deterministic local boundaries only); the wrapper byte-copy reaches consumers on their next `prep` run (`REVIEW_WRAPPER_MISMATCH` enforces parity).
- One accepted intermediate state, recorded at planning: the plan-time test commit alone does not typecheck (`image-element` key against the four-kind type); implement-end typecheck is green with the product row in place (`verify cheap` includes the typecheck lanes and passed).

## Red-first evidence (from planning, cited)

- Base red: `implementation/check-lens-contract-plan-red-1795910371266-2368089.log` (4 fail) and `implementation/check-deploy-core-plan-red-1795910401941-2368432.log` (5 fail), plus the three violation-shape demos V1–V3 recorded in plan.md. Green-after: the two criterion proof runs above on the committed head.

## Wall time

No command sized minutes or hours: lens-contract 0.13s, deploy-core-review 39s, verify cheap ~24s. No paid launches, no grants consumed, no operator actions needed.
