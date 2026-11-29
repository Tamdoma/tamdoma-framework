# Review A: review-image-kind

Date: 2026-11-29. Seat: A, check.review (initial, blind). Base `3674ca9aca` (origin/main), reviewed head `bf8b485b5b`. Diff: 2 commits, 6 files, +210/-51.

## Verdict: nits

## Evidence reviewed

- Full diff of both commits read against brief, design 2a, plan D1–D8 and the binding decisions verbatim.
- Proof evidence in `implementation/report.md`: `lens-contract` 88/88 green (`implementation/check-lens-contract-1795910655564-2458348.log`), `deploy-core-review` 468/468 green (`implementation/check-deploy-core-review-1795910686927-2459964.log`), `akrogon verify` green receipt on `bf8b485b5b` with setup and cheap logs. Timestamps verified: both criterion runs started after commit `bf8b485b5b` (00:04:15Z and 00:04:46Z vs commit 00:04:03Z), so no proof ran before the last change to the files it exercises. The in-leaf intermediate red (inline literals missing the key) is honestly recorded with its log.
- Red-first evidence: `check-lens-contract-plan-red` (4 fail) and `check-deploy-core-plan-red` (5 fail) at base, plus V1–V3 violation-shape reds recorded in plan.md with discarded edits.
- `Test-Change:` trailers: 3 in the test commit, 1 in the implementation commit, each naming added content and citing real output for the corrected expectation. Path rule conformance spot-checked: all three files are `test/`-segment paths and each is named.
- Live checks: no other reader of `ReviewCspVerdict`/`request_kind` beyond what plan.md enumerates (verified by independent re-grep); `dev-lens-connector` untouched; `reviewGrantFindings`/`REVIEW_ORIGINS` unchanged so production CSP stays Lens-free; the wrapper install copies the canonical contract byte-equal, so the row reaches the served path with no wrapper edit, exactly as designed.

## Judgment against criteria

1. Criterion 1: the contract row is verbatim the locked literal; reconcile outputs, before/after evaluate verdicts and the chain-absent `[null]` case are covered by the matrix test plus the case table through the real installed wrapper. Deliberate-break evidence for new behavior exists (V1/V2). Chain precedence is proven by both the lens-level `default-src ${RAO}; img-src 'none'` evaluation and the `image-element-img-src-beats-default` output shape. Passes.
2. Criterion 2: schema branch byte-matches the api-connection pattern with only the two intended substitutions (const, enum). Positive three-occurrence proof and `connect-src` rejection both in the green run; V3 shows the rejection discriminates. Passes.
3. Criterion 3: probe test exercises the real `probeReviewWidget` with correct placement HTML and `img-src 'none'` enforced; the `["image-element"]` literal is sound by construction (nothing else in the policy can fail). Passes.
4. Hand-copied literal rewrites (design standing line): verdict counts and kind lists now derive from `REVIEW_REQUEST_KINDS` or state per-kind-per-policy properties; the surviving literals (the locked row, the one-element `["image-element"]`) name why in comments.
5. No skipped, filtered or disabled planned tests; no model-choice proxies anywhere; nothing paid or live; docs checklist executed (README fifth row; no other live doc carries the count — the one hit is fixture recording data).

## Findings

### Fixes

None.

### Nits

- N1 — The metadata test's chain-invariant loop asserts structure stronger than the contract requires today: `chain[chain.length - 1] === 'default-src'` for every multi-entry chain of every kind. This reflects the current CSP3 model for the five kinds, but a future kind whose chain legitimately ends elsewhere (or a single-purpose chain like `form-action` if one ever joins) fails the test without any behavior being wrong. Reproduction/concern: test-authoring fragility only; deferred because no such kind exists and the invariant is true for every current row. Promoted to a Fix if a legitimate row ever violates it.
- N2 — The `image-element-img-src-beats-default` case's probe connector entry adds no discriminating value at the probe boundary: on the raw input `default-src 'self'` already refuses script/connect kinds, so the probe refusal would occur with or without the image kind. Its real value is the parity-test output shape, which the case does provide. Deferred because the case as a whole pulls its weight and the connector entry costs nothing; no evidence would promote this beyond a wording-level concern.
- N3 — The per-kind-per-policy loop in `parses policy lists` matches verdicts to policies by `verdict.index` alone; for header-only inputs (all current uses) this is exact, but a future meta-bearing input with shared indexes would conflate. Deferred: today's inputs are header-only and the property it asserts is exactly what the standing line requires; no current input misjudges.

## Docs

README documents the changed behavior accurately (fifth row, correct chain and origin). The dev-cf-workers-deploy SKILL.md and phase docs use generic wording that stays true. No dead pointers introduced; no AREA.md in the diff. Nothing else stale found by sweep.

## Checks

`akrogon verify` green receipt on the reviewed head; both criterion proof commands green on the reviewed head. No rerun needed — nothing changed since. No red-with-no-cause judgment arose.
