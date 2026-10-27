# U5 — verify: page-kind site reviews + kind/state variety lattice (plan D5)

## 1. Goal

Rewrite `verify-rendered-review.ts` for the all-kind review: P1-only site reviews, kind/state variety pairs, package-drift staleness, design-defect routing, pooled blocks. Plan decision D5. U1–U3 landed; read current shapes from `satellite-review-records.ts` and `satellite-site-capture.ts` first.

## 2. Numbered acceptance criteria

1. Delete: `measuredProfileFailures`, `expectedDesignProfile`, `profileFinding`, `mergeRepairSlots`, `RENDERED_PROFILE_DEFECT`, `RENDERED_MODULE_DEFECT`, `REVIEW_PROFILE_BOUND`, `REVIEW_MODULE_NOT_PINNED`, `ASSIGNMENT_CONFLICT`, `modulePlanPath`, `pinned_modules` reading, `pinned` param on `mergeReviewFindings`. Source guard (committed test): no `variant-assignment`, `REVIEW_PROFILE_BOUND`, `measuredProfileFailures` strings.
2. `verifySiteReview` → `verifySiteReview(siteRoot, siteId, spec, request)`; pages = `spec.page_kinds`, `photo` stays the page halt, `chrome` accumulates, `design` and `page_content` accumulate into `findings`. `p2_coverage` is synthesized from judged pairs.
3. `mergeReviewFindings(findings, request)` — no `pinned` arg.
4. `mergeVarietyFindings(findings, request)` rewrite:
   - `findings.sites` must equal `request.site_id` set.
   - `same_design` → `ok`; `different` → `fail`; `not_reviewed` → `not reviewed` (blocked).
   - `same_design` verdicts route ONLY into `request` fields `pages:`/`defects:`/`repair: file` (never profile/slot/module names).
   - A site with `sites.has && repairs_used < DESIGN_REPAIR_ALLOWANCE` emits NO request row (pooled block) — committed test asserts request rows.length === 0.
   - `repairs_used >= DESIGN_REPAIR_ALLOWANCE` → verdicts become blocked rows, no request.
5. Staleness adds package drift: `hasSitePackage(siteRoot)` + capture manifest `site_package_hash` missing or ≠ live `sitePackageHash` → `stale`; findings `capture_manifest_hashes` leg unchanged.
6. `verifyVariety` lattice: `expectedPairs` = same formula U2 built into `varietyCoverageComplete` (shared kinds × default + 2 chrome states); `rowFor` matches on `pair_sites` + `state` + `page_kind`.
7. `--apply`/`markVerified`/`verifyPooled` unchanged; `emitResult` `p2_coverage` synthesized; `pageLineOverruns`/`displayLineOverruns` unchanged.
8. The committed test `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — all 13 tests green (the remaining reds at W2 start are U5's: merge/routing/guards cases).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (1295 lines)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (landed U2: `VarietyPair`, `varietyCoverageComplete` signature, `DesignReviewRequest.source`, `sitePackageHashSync`, `captureManifestPackageHash` if exported, `reviewFreshness` legs)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (manifest `site_package_hash`)
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (committed assertions — read, never edit)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`.
- Consumes: `mergeReviewFindings`, `verifySiteReview` consumers in `run-fixture-network.ts` (U7 lands after W2 — temporary type errors there are expected); `RenderSpec` from prepare (U4 parallel — read its planned shape: `page_kinds`, `menu_states`, no `pinned_modules`; if prepare's landed diff isn't on your HEAD yet, code against the plan's RenderSpec shape and flag any conflict as a mismatch).
- Produces: verify result `p2_coverage` synthesized from judged pairs so `resolve-gate.ts` keeps working unchanged.
- Lands first (W2): U1–U3. In wave with U4 — do not import names prepare hasn't landed; use only names already exported or in the plan.

## 5. Do-not, reasons and exceptions

- Do not touch prepare-rendered-review.ts, records, capture, build-record, docs, tests, fixtures, recorder, run-fixture-network.
- Do not keep any profile/module/pinned/variant machinery — criterion 5 demands none of it remains in this file.
- Do not emit request fields for profiles/slots — a `same_design` verdict only writes `pages`/`defects`/`repair: file` on `request`.
- Do not change the `--apply` mechanism or halt output format beyond what's listed.
- A committed test red for reasons outside this file returns a mismatch; do not edit it.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read the file fully; map each delete target.
2. Rewrite `verifySiteReview` signature + loop over `spec.page_kinds`.
3. Rewrite `mergeVarietyFindings` + `expectedPairs` + `rowFor`; add the package-drift stale leg.
4. `mergeReviewFindings` signature fix; emit `p2_coverage`.
5. Run the committed test — all 13 green.
6. `bun run hooks:typecheck` — zero errors in this file (downstream consumers in U7/U10 may still type-error; ignore those).
7. Commit only this file.

Advisory size: 1 file, under 40 turns.

## 7. Commands

- `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

All committed-test cases green; verify carries no pooled/profile/module machinery; commit on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
