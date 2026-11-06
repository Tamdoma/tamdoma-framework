# Implementation report: owned-name-refusal

Serial-solo run (plan wave 1, unit U1). Base `49c5e2f7`, head `b30897538`. Branch refresh: already on `origin/main` tip, no rebase move.

## Changed files

- `.claude/skills/admin-factory-update/scripts/root-files.ts` (b30897538) — new `ownedNameReason(key)` builds the shared refusal reason (`<key> is a name the release owns at the repo root; <routes>`); `dep.` keys get the site-folder/set-release-value routes, `scripts.` keys get rename/set-release-value. Both `refuse` calls ("consumer value never shipped", "newly claimed consumer name") now pass `ownedNameReason(key)`. Exit 1 and `--overwrite` non-application unchanged.
- `test/fixture-harness.ts` (ece03a1f) — exports `OWNED_NAME`, `DEP_ROUTES`, `SCRIPT_ROUTES` fragments.
- `test/root-package-owned-name-markerless.fixtures.ts` (ece03a1f, corrected bf56fa2a) — C1 + markerless C3.
- `test/root-package-owned-name-marker-backed.fixtures.ts` (ece03a1f) — C2 + marker-backed C3 incl. `--overwrite`.
- `test/root-package-conflict.fixtures.ts`, `test/root-markerless.fixtures.ts` (ece03a1f) — reason assertions on the existing scripts-key refusals.

## Test correction (allowed exception, one commit)

`bf56fa2a`: markerless fixture Case 2 declared `scripts.lint` only on the consumer — a consumer-only name, kept not refused (runner exited 0). Switched to a never-shipped `scripts.build` value, the name the release declares, per brief criterion 3. `Test-Change` trailer cites the criterion.

## Commands and results

| Check | Head | Exit | Log |
|---|---|---|---|
| `bun test/root-package-owned-name-markerless.fixtures.ts` (markerless-owned-name) | pre-fix | 1 | red evidence: `dep.@astrojs/sitemap ... consumer value never shipped` (`check-markerless-owned-name-1793898499649-176069.log`) |
| same | b30897538 | 0 | `check-markerless-owned-name-1793898616453-181119.log` — after scenario correction (prior run on fix code red for wrong scenario: `check-markerless-owned-name-1793898599191-180215.log`) |
| `bun test/root-package-owned-name-marker-backed.fixtures.ts` (marker-backed-owned-name) | pre-fix | 1 | `dep.astro ... newly claimed consumer name` (`check-marker-backed-owned-name-1793898502701-176365.log`) |
| same | b30897538 | 0 | `check-marker-backed-owned-name-1793898620170-181536.log` |
| `bun test/root-package-conflict.fixtures.ts` (conflict-owned-script) | pre-fix | 1 | `scripts.lint ... newly claimed consumer name` (`check-conflict-owned-script-1793898504820-176633.log`) |
| same | b30897538 | 0 | `check-conflict-owned-script-1793898620506-181863.log` |
| `bun test/root-markerless.fixtures.ts` (markerless-script-owned) | pre-fix | 1 | `scripts.build ... consumer value never shipped` (`check-markerless-script-owned-1793898507656-177063.log`) |
| same | b30897538 | 0 | `check-markerless-script-owned-1793898622941-182224.log` |
| `bun test/run-fixtures.ts` (factory-fixtures, C4+C5) | b30897538 | 0 | all 54 fixture files passed — `check-factory-fixtures-1793898661829-183248.log` |
| `akrogon verify` (cheap) | b30897538 | 0 | leaf green — `check-cheap-1793898683491-202543.log` |

Wall time: fixture proofs seconds each; full suite ~40 s (registry-backed lock staging included); verify ~3.5 min.

## Criterion coverage

1. Markerless dep names: Case 1 — exit 1, exactly two `refusal: package.json dep.<name>` lines each with ownership + dep routes. Green.
2. Marker-backed dep name: Case 1 — same reason text for `dep.astro`, exit 1 with and without `--overwrite`, consumer value kept. Green.
3. Scripts keys: markerless `scripts.build` and marker-backed `scripts.lint` lines carry ownership + script routes. Green.
4. Other outcomes: full suite (54 files) passes — shipped-value take, equal keep, consumer-only stay, exit-2 both-changed, `--overwrite` semantics. Green.
5. Existing fixtures: same suite. Green.

## Launch counting / env

No grants, no paid or live launches, no env required. All runs local; fixture registry is `Bun.serve` loopback.

## Limitations

None. No doc changes needed (plan D3; SKILL.md carries no refusal-text claims).
