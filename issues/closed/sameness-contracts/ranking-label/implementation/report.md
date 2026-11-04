# Implementation report: ranking-label

Mode: serial-solo (one unit in the plan's single wave; A implemented, no workers).
Base: 09e80803763418b4852c06ad7fbd353df3fb4a66 (origin/main at refresh; rebase was a no-op).
Head: f3ad7b6d3dcdba8684da10abab65c50688094f62.

## Changed files

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (f3ad7b6d3): `parseRanking` deleted the raw-key fallthrough — stored label wins
  trimmed, `google_rating`/`google_review_count` keep "Google rating"/"number of
  Google reviews", any other label-less criterion throws `PROVIDERS_SCHEMA_INVALID`;
  `validateDossierRanking` gained the dossier-path halt (`<path>: geography <city>
  ranking criterion <criterion> requires a label`) and a `providersPath` parameter
  threaded through `validateDossierGeography` from `loadProvidersDossier`.
- `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts`
  (d0334387b, Test-Change trailer): new halt cases per geography + stored-label
  custom criterion; `parseRanking` case now expects the halt.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
  (d0334387b, Test-Change trailer): prep halt-before-writes case, stored-label
  propagation case.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
  (d0334387b, Test-Change trailer): allowlist geography criterion →
  `google_rating` (label-less custom criterion is illegal post-change).
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts`
  (d0334387b, Test-Change trailer): pre-fix brief geography carries a stored
  label for the same reason.

Tests were committed before product code per the plan.

## Proofs

All commands run in the leaf worktree on head f3ad7b6d3 unless noted. Wall time
recorded for every command (all sized seconds in plan.md).

- `check crit-proofs: 0 .../check-crit-proofs-1793663340108-64129.log` —
  `bun test --isolate` on the four touched test files: 207 pass, 0 fail, 1.76s.
  - C1 (halt before any brief, naming path/geography/label): `loadProvidersDossier
    labels > a label-less custom criterion in geographies[0/1] halts naming the
    dossier path, geography and missing label` and `prepare-briefs > a label-less
    custom ranking criterion halts before any brief is written` — pass.
  - C2 (labelled dossier loads, label reaches briefs + methodology check):
    `a stored label on a custom criterion loads verbatim`,
    `a stored label on a custom criterion reaches every brief`, plus existing
    methodology-note stored-label/raw-key cases — pass.
  - C3 (Google derivations unchanged): `parseRanking` test.each,
    `a pre-fix dossier without label loads with derived labels` — pass.
- `check satellite-content-regression: 0 .../check-satellite-content-regression-
  1793663356568-64446.log` — whole skill suite `bun test --isolate
  ./.claude/skills/write-satellite-content/test/`: 569 pass, 0 fail, 14.71s.
  Covers the verify-network criterion-label 4/5 case named in plan.md C3.
- `akrogon verify` on head f3ad7b6d3: `verify leaf
  f3ad7b6d3dcdba8684da10abab65c50688094f62: green`.

Plan-time evidence (recorded in plan.md): candidate-change probe
`check-probe-satellite-content-*-53028.log`, trim-violation `-55471`,
Google-derivation violation `-57306`, criterion tests red on main
`check-crit-tests-red2-1793663299566-62532.log` (same 4 tests that now pass).

## Known limitations / unverified criteria

None. All three done-criteria have green proofs on the committed head. No
schema or doc changes (plan D4); no env, grants, or paid stages.
