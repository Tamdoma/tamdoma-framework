# Review A: redirect-rebuild-route

Base `5dd899868d` (origin/main), reviewed head `1468504ca` (2 commits: `bf3a975e02` planned tests, `1468504ca` product).

## Judged against plan, brief, design

- D1: `subroutines/phases/rebuild.md` created; `inputs.required` = `project_path` (path) alone, no optional block; `outputs` = `build_report` + `dist_root`; Step 0 `scripts.build` refusal mirrors `build-mockup.md`; Step 1 `npm run build` in `project_path`; Step 2 logs command/exit/`dist_root`; no `.build-published.json` (D3). ✓
- D2: no `outputs_written` — matches `output-type: log`; `contracts:verify` shows no `output-parity-mismatch` for it. ✓
- D4: extension.yaml `redirect-rebuild` → `route: rebuild`, `scope: rebuild`, `inputs` = `project_path: website` only; `checkpoint: false`, `skill: dev-build-astro` unchanged. ✓
- D5: `rebuild: [phases/rebuild]` in `routes:`, catalog row between `pre-page-gate`/`setup`, `phases/rebuild: { libraries: [] }` in `targets.subroutines`; file at 499 lines via collapsing `phases/pre-page-gate`/`phases/setup` empty-libraries entries to single-line form. Verified D5's "dead variant" claim directly: `handoff-resolver.ts:1138` — the draft's required keys come from `resolveReceivingManifest` (the route's first entry), so a SKILL.md `when.subroutines` variant never binds for the `rebuild` route; not adding it is correct, not a gap. `## Final Verification` correctly untouched — `rebuild` carries no gate subroutine. ✓
- D6: exactly the three `technical-seo-fix | redirect-rebuild` rows deleted; two landing `content_path` rows remain. ✓
- D7: `context-loading-coverage.md` regenerated (targets 45→46, `phases/rebuild: []`). ✓
- Checklist 1-5 all hold. Checklist 6 verified live: no doc names `redirect-rebuild`'s old `build-verify` route; `.claude/extensions/README.md` calls the extension a "rebuild" extension generically and stays true.

## Criteria

- C1: `criterion-1` run-check green — zero `redirect-rebuild` walkFindings, classes `rebuild | project_path | phase-bound` ×4 blueprints, receiving manifest `project_path` only, `operatorFindings` = 2 landing rows. ✓
- C2: `criterion-2` green — no enabled blocking gate lists `rebuild`, `runCompletion(..., 'rebuild')` runs empty; `phases/rebuild.md` body runs `npm run build` and records the result. ✓
- C3: same run — `development-build-verify` rows keep `build-verify`. ✓
- C4: `criterion-4` green — `dev-build-astro: COMPLIANT` (499 ≤ 500), `contracts:verify` exit 0, context-loading drift check pass. `akrogon verify` green on `1468504ca` (receipt reused, tree identical to `260f6328ac` after message-only amend).

## Tests vs criteria

- Test deletions (two `operatorFindings` pin rows + comment clause): the deleted expectations are the exact findings the leaf removes — cited source is the `rebuild` route itself, whose manifest makes those producer gaps impossible. The same case is still caught by the new live test's zero-`walkFindings` assertion (plan D9). `Test-Change:` trailers present on both commits.
- Deliberate-break evidence recorded at synthesis (`check-c2-gates-break2`: `gates bound to rebuild: ["default-404"]`; `check-break-contracts-verify`: `phase-route-unknown`). Fail-before/pass-after holds for the new cases.

## Docs pass

No `AREA.md` in the diff. Changed behavior (`redirect-rebuild` → `rebuild`, new subroutine) — checked `kit/ownership-record.md`, `.claude/docs/validation.md`, extension README, emit-map pointer. No documented behavior is contradicted. One gap below.

## Findings

- Nit N1 — `kit/ownership-record.md` omits `phases/rebuild` from the owner table and `rebuild` from its header route list. Deferred: the table already omits 4 shipped subroutines (`phases/site-media-map`, `phases/site-media-publish`, `prep/forms-provision`, `targeted/rendered-review`) and its header list already omits `build-verify`, `analytics`, `apply-change`, `site-annotations`; nothing consumes the file mechanically (`comm` listing confirms the pre-existing misses). Promotes to a Fix if a consumer or contract starts reading it, or if a later doc sweep names completeness as its contract.

## Verdict

ready — all four done-criteria proven on the reviewed head, all plan decisions and the checklist hold, no Fix found.
