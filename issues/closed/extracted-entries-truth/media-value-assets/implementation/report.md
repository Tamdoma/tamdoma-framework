# Implementation report: media-value-assets

Serial-solo run (plan holds one unit; config `implement: subagents` but every wave holds one unit). No workers, no grants, no env values, no live calls.

## Changed files

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — port of Buffalo `61909e327` item 2: `leafRoleOf` gains `value` param; `MEDIA_VALUE` (root-relative + `ASSET_EXT`) returns `'asset'` before name classification; all three call sites pass the value (`collectValues`, `checkLeafTargets`, `valueBinding` `allSkipped`); `checkLeafTargets` link branch reuses `ASSET_EXT` instead of the inline duplicate regex.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `module.exports` adds `ASSET_EXT`.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/` — new fixture case (13 files): pass/missing-file/route-miss runs.

## Commits (branch `media-value-assets`, base `15cadc6011d0701328641e2eaed69ef6b68426ec`)

- `faea3d7508` test fixture (planned red: `check-media-fixture-red` exit 1, `media-candidates data/page.json expected exit 0, got 1: plumbing work unresolved-ref image.candidates[0].url=/media/heater-640w.webp dev-extract-batch`)
- `2f6067f0d` test correction (`Test-Change:` trailer): run 3 target `/contact/` → `/cart/add`; `/contact/` is a valid route so the run exited 0 and could not observe route-checking — real output `check-media-fixture-green` log. Criterion text unchanged: "a root-relative route value is still route-checked" is observed by a route-set miss failing.
- `736cb8f2c` product fix + `ASSET_EXT` export.
- `e07cf3faa` trailer-only commit: per-file `Test-Change:` lines for the two corrected fixture files (phase move refused the single-line citation).

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name media-fixture-red -- bun run test:check-extracted-entries` | `faea3d7508` (uncommitted plan-red run on `15cadc6011` code) | exit 1, intended red above |
| `akrogon run-check --name media-fixture-green -- bun run test:check-extracted-entries` | uncommitted fix + `/contact/` fixture | exit 1: `data/page-route.json expected exit 1, got 0` — expectation wrong, corrected per plan.synthesis proof rule |
| `akrogon run-check --name media-fixture-green2 -- bun run test:check-extracted-entries` | uncommitted (=`736cb8f2c` tree) | exit 0, all 36 cases pass |
| `akrogon verify` | `736cb8f2c` | `verify leaf 736cb8f2c598347e2ae3a119e596a8c07a0b7ec2: green` |

Criterion proof: media-candidates runs 1–3 prove the three criterion clauses — media file present passes, media file missing fails `unresolved-ref`, root-relative non-route value still fails via the route branch. Size seconds; rerun on any edit to the checker, `candidate-binding.js`, or the fixture.

## Docs

None affected (per plan: no doc names the changed mechanism beyond the inline comment, which the diff carries).

## check.fix repair — 2026-11-21 (review-B F1)

F1: run 3 (`/cart/add`) failed identically in both branches, so the route clause did not prove route lookup. Repaired by adding run `data/page-route-valid.json` (`candidates[0].url=/contact/` — a route in the fixture IA, absent under `public/`): it passes only via `leafTargetVerdict`'s route hit. `/cart/add` miss case kept. Commit `c07d830e7`.

- Deliberate break (uncommitted, reverted): `MEDIA_VALUE` dropped the `ASSET_EXT` term, forcing every root-relative value through the media branch. Red: `check-route-valid-deliberate-break` — `data/page-route-valid.json expected exit 0, got 1: plumbing work unresolved-ref image.candidates[0].url=/contact/ dev-extract-batch` (11 cases affected by the break; revert restored all).
- Green: `check-route-valid-green` exit 0, 37 cases.
- `akrogon verify` on `c07d830e7bc588a2ec7a85ca6e88672d292a3eef`: `verify leaf c07d830e7bc588a2ec7a85ca6e88672d292a3eef: green`.
- plan.md gained an `## Implementation notes` entry recording the added case.

## Known limitations

- `leafRoleOf` `url` special-case reads `roles.get` unconditionally; unreachable with `roles === null` on current call paths (plan note carried).
- `ASSET_EXT` export is additive; no other consumer of `candidate-binding.js` changes.
