# Implementation report: overlay-contrast

## Scope and files

Two units, one wave, delegated (`implement: subagents`):

- **U1** — `.claude/skills/test-verify/scripts/measure-text-contrast.ts` (worker commit `e135d12b8c`, landed `08121b6272`): `LayerEvidence` gains `position`; the ancestor walk records computed `position` per layer and detects `aria-hidden="true"` on the element or an ancestor into `ElementEvidence.ariaHidden`. `resolveBackground` order: pseudo → opacity → `aria-hidden: decorative unless reviewed` → layer walk (image/gradient → unresolved; positioned `absolute|fixed|sticky` → `out-of-flow overlay` placed after the layer's own `alpha === 1` break so an opaque positioned box is its own backing). No new report state; `Finding`/report schema unchanged.
- **U2** — `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` (worker commit `922a009787`, landed `c50737b4f3`): step 2 enumeration names both new reasons; Unresolved handling gains the aria-hidden review outcome (record decorative, or measure with pixel evidence and record) and the "never a measured pass" line; G18 path and repairs-row line unchanged.
- Tests were committed red-first in plan.synthesis (`088f034a17` after rebase): five `collector/overlay-*` cases + `fixtures/text-contrast/overlay/`, cited via `Test-Change:` trailers.

Docs: the only affected agent doc is the subroutine md (U2). No human doc affected. `e2e.spec.ts` confirmed unaffected (plan D5); no edit.

## Refresh

- Rebase onto `origin/main` before units: prior base `fcea18c252` → new base `bacdbf1eb5`; prior head `1e087e141` → rebased head `088f034a17`. Clean, no conflicts.

## Commands and proofs

All output kept through `akrogon run-check`; logs under `implementation/`.

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` (U1 worker run, `--name u1-overlay-selftest`) | `e135d12b8c` | exit 0, all 22 cases `[PASS]` | `check-u1-overlay-selftest-1793270604887-1671141.log` (~1m45s) |
| doc grep (`out-of-flow overlay`, `aria-hidden: decorative unless reviewed`, `never a measured pass`, `records the text as decorative`) | worker `922a009787` | exit 0 | `check-u2-doc-strings-1793270548221-1642088.log` |
| same self-test on lane after U1 cherry-pick | `08121b6272` | exit 0, all `[PASS]` | `check-overlay-selftest-1793270650352-1698774.log` (~1m40s) |
| doc grep on lane after U2 cherry-pick | `c50737b4f3` | exit 0 | `check-doc-criterion-1793270654388-1700093.log` |

## Done-criteria

1. **C1** — transparent `absolute` header text → `unresolved` "out-of-flow overlay" at 360px and 1440px; exit 0 on unresolved-only (`collector/unresolved-only`); `fail` at base (red log `check-overlay-selftest-red-1793270283897-1468337.log`). Green: `check-overlay-selftest-1793270650352-1698774.log` on `08121b6272`.
2. **C2** — `fixed`/`sticky` same case; opaque absolute scores (`collector/overlay-opaque-scores`); dim pair on it fails; `aria-hidden` → unresolved aria reason (`collector/overlay-aria-hidden`); `measured_elements` = 18, findings = 10 (`collector/overlay-measured-count`). Same log.
3. **C3** — all pre-existing self-test cases `[PASS]` in the same log.
4. **C4** — doc names both reasons, aria-hidden review outcome, never-a-measured-pass. `check-doc-criterion-1793270654388-1700093.log` on `c50737b4f3`.

## Full check

`akrogon verify` on committed head `c50737b4f3d55a5899d43797df9c3e07af5d437e`: **green** — `verify cheap: 0 implementation/check-cheap-1793270686968-1708070.log` (~10m, includes bun install + full `framework:verify:cheap` suite).

Base: `bacdbf1eb5` (current `origin/main` at implement start). Head: `53f8f99a76` — trailer-only commit citing the implementation's touch of the test-matched script (`requireFrozenCitations` guard); verify ran on `c50737b4f3` with an identical tree.

## Worker returns (folded)

- U1 (sa-1): commit `e135d12b8c8ab09d45e613f6a7ef6da514796c1f`; self-test all 22 `[PASS]`; no limitations; all criteria verified.
- U2 (sa-2): commit `922a009787bd1e09c5595caa6db34fa2810dd25a`; doc greps green; no limitations; all criteria verified.
- Both worker worktrees removed (`git worktree remove`); no conflicts on either cherry-pick.

## Known limitations / unverified criteria

None. No retries needed; no known-red; no operator blockers; no env vars required.

## check.fix pass 2026-10-29 (after red merge ending, attempt `42d4c4df-017c-4f35-8cf8-318b9563a34d`)

- Rejected run: `akrogon verify --attempt 42d4c4df…` on tested top `bca9c15234` (base `0d3236aebd`), failing output `[FAIL] no network attempts during build: GET /; GET /` in `test:remote-image` — `implementation/check-verify-1793271530042-2180840.log`. B's unchanged-head retry red on `test:remote-image` instead — `check-verify-1793271874091-2400216.log`; known-red base comparison showed base green.
- Reproducing command: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`.
- `git diff 0d3236aebd...HEAD`: no touched file in the remote-image runner, fixture or kit — no cause in leaf diff.
- Reruns through `akrogon run-check` on unchanged head `bca9c15234`: `check-remote-image-repro-1793271994282-2733776.log` (`run.js` alone, exit 0), `check-remote-image-combined-1793272077662-2830452.log` (combined command, exit 0), `check-variant-parity-repro-1793272060318-2743301.log` (exit 0). Both rejected units green → `inconsistent`; no repair needed, no commits this pass.
- `akrogon verify` on unchanged head `bca9c15234`: green — `implementation/check-cheap-1793272101487-2839061.log`.
- Prior reviewed base/head: `bacdbf1eb5` / `53f8f99a76`. Handed-off base/head: `0d3236aebd` / `bca9c15234` (B's attempt rebase; equivalent commits per B's range-diff).
