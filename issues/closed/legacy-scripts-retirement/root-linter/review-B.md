# Review B: root-linter

Base: `786aead6e0516fe5179605fb257bfde36dfab394` — Reviewed head: `959097f50`

## Verification evidence

- `bun run lint` → exit 0 (0 errors, 698 warnings, 528 infos; 660 files checked).
- `bun run framework:verify:core` → exit 0; script string ends with `bun run lint` (confirmed via JSON parse).
- `bun run hooks:verify:core`, `bun run skills:typecheck`, `bun run contracts:verify` → all exit 0.
- Revert check: re-added `while ((match = importPattern.exec(source)) !== null)` in `integrations/verify.ts` → lint exit 1; restored → exit 0.
- `package.json`/`bun.lock`: `@biomejs/biome` `2.5.13` exact; grep finds no eslint/prettier/jscpd/knip/dependency-cruiser.
- `biome.json`: `recommended: true`, `a11y: "off"` (group level), `files.includes` = seven scope globs + `!**/node_modules`; no per-rule `off`; zero `biome-ignore` comments repo-wide.
- All 44 fixes match plan-D5 patterns; regex rewrites preserve exact character classes and flags (verified each `new RegExp` string against the original literal).

## Findings

No Fix findings.

- **N1 — `lint` script text differs from the brief's literal.** Brief What says `biome lint --error-on-warnings=false .`; landed is `biome lint .`. Plan D2 documented this: Biome 2.x rejects `=false` (`Error: 'false' is not expected in this context`), the bare flag only *enables* fail-on-warnings, and warnings pass by default — so `biome lint .` is the only string implementing the design's "errors fail, warnings pass". Done-criterion 2 (verify:core tail) holds.
- **N2 — +6 warnings (698 vs 691).** The six mandated `new RegExp` rewrites each trigger `lint/complexity/useRegexLiterals`. Warnings pass by design; recorded as the plan's open limitation.
- **N3 — Four files repaired outside the plan's owned surfaces.** `write-content/SKILL.md` (missing `finalize/sync-manifest` context_loading entry), `integrations/tests/lens-closure-proof.test.ts` (handoff fixture carried removed `subroutines` → `route: 'resolve'`), `test-audit-design-impeccable/run-fixtures.ts` (adjacency read `phase.subroutines` → `phase.route`, plus consecutive-design-phase grouping for the composition triple), `test-satellite-network-paths.ts` (schema-complete config via existing `satelliteConfigFixture` helper, time-token network_id). Each reproduced red on clean base `786aead6e` (verified via stash), each is a stale-after-blueprint-phase-split/schema-version defect, and each blocked done-criterion 2 (`framework:verify:core` exits 0). Repairs are minimal and all touched files sit inside the seven covered scopes.

## Notes

- No `AREA.md` files in the diff; the area-path check is vacuous.
- `context-loading-coverage.md` regenerated correctly reflects the SKILL.md entry.
- The `noUnsafeFinally` restructure preserves semantics: cleanup failure propagates only when `runCompleted`, otherwise logged — same as the original throw-in-finally.
- The `if (false)` → never-invoked `typecheckOnly` arrow keeps the `@ts-expect-error` live (`tsc` exit 0 verified by worker, file still typechecks under `skills:typecheck`-style flags).

## Verdict

`nits`
