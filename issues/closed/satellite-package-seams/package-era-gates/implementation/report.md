# Implementation report — package-era-gates

Mode: `implement: subagents`, one wave of 3 workers, wave 1 all units.

Base: `0d3236aebd` (origin/main after check.fix refresh; prior bases `bacdbf1eb5`, `06df22700d`).
Head: `5c901f5e9d` on branch `package-era-gates` (repair head; prior implement head `e84d4f3c7b`, B doc-repair `ba780aadf9` pre-rebase / `d1c21c4097` post-repair).

## Changed files and reasons

| File | Why | Worker |
| --- | --- | --- |
| `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` | D1: `PACKAGE_MIN_RENDERER` import + `continue` between `hasSitePackage` and pooled lanes; docstring sentence | U1 `3a8cf70d8f` |
| `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` | D2: `catalogEligible` (sub-floor + no package) gates `faviconTargets` and the live-held scan; `readRecordedRendererVersion` sync reader; docstring | U2 `3719e0836a` |
| `.claude/skills/dev-render-satellite/scripts/render-sites.ts` | D3: resolved version read at loop top, `continue` above `hasHomepageDesign` at/above `PACKAGE_MIN_RENDERER`; pooled legs unchanged | U3 `45fd20cfe0` |
| `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` | D4: lane-aware procedure/output wording | U1 `3a8cf70d8f` |
| `.claude/skills/dev-render-satellite/SKILL.md` | D4: `SITE_PACKAGE_MISSING` claim scoped to `network-build` | U1 `3a8cf70d8f` |
| `.claude/skills/dev-render-satellite/kit/quickref.md` | D4: lane-aware "runs bundle prepare per site" | U1 `3a8cf70d8f` |
| `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | A test corrections only (see below) | A `bc3d947983`, `e84d4f3c7b` |

Worker returns folded in: `worker-u1-report.md`, `worker-u2-report.md`, `worker-u3-report.md` (same folder).

## A corrections to the planned tests (both expected-red-first tests needed setup fixes, not expectation changes)

1. `bc3d947983` — PEG-4 restored `operator_intents: []` after `resetGateArtifacts`: the ledger schema requires the key and `renderSites`'s `appendPhaseLog` post-validates on the audited success path. No existing expectation changed. `Test-Change:` trailer carried.
2. `e84d4f3c7b` — `archivePeers` now archives configured sites with no ledger row: row-less configured sites are live per `audit-core heldSiteIds`, so site-5 (cloned into config by an earlier describe, never given a ledger row) stayed in the network-comparison held set and halted `NETWORK_BUILD_FAILED` on a missing payload. The helper clones an archived row from an existing row's schema shape. Full-file run was the only witness — PEG-4 ran green standalone before and after.

## Commands run

| Command | Commit | Result | Evidence |
| --- | --- | --- | --- |
| `akrogon run-check --name u1-peg12 -- bun test ... -t "criterion 1"` | `00822ac17c` (worker wt) | pass 2 | worker-u1-report.md |
| `akrogon run-check --name u1-peg2 -- bun test ... -t "per-lane outputs"` | `00822ac17c` | pass 1 | `check-u1-peg2-1793270791915-1898002.log` |
| `akrogon run-check --name u2-peg3 -- bun test ... -t "outnumbering free catalog"` | `7ce3703f89` + U1 pick | pass 1 | worker-u2-report.md |
| `akrogon run-check --name u2-favpins -- bun test ... -t "favicon pins"` | `7ce3703f89` | pass 2 | worker-u2-report.md |
| `akrogon run-check --name u3-peg4 -- bun test ... -t "ignored legacy design"` | `63f3bc12d3` | exit 1 — mismatch: `LEDGER_SCHEMA_INVALID` on `operator_intents` (fixed by A's `bc3d947983`); gate leg itself verified site-1 rendered through | `check-u3-peg4-1793270691897-1746961.log` |
| `akrogon run-check --name photo-gate-full -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | `45fd20cfe0` | 26 pass, 1 fail — PEG-4 `NETWORK_BUILD_FAILED` site-5 payload (row-less live site) | `check-photo-gate-full-1793271264884-2178416.log` |
| `akrogon run-check --name photo-gate-full2 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | `e84d4f3c7b` | **27 pass, 0 fail, 384 expect() calls** — all PEG-1..4 green | `check-photo-gate-full2-1793271553447-2370148.log` |
| `akrogon run-check --name cheap -- bun run framework:verify:cheap` | `e84d4f3c7b` | exit 0 | `check-cheap-1793271577380-2381535.log` |
| `akrogon verify` (no positional; bare slug arg crashes the CLI with a ZodError — arg shape takes none) | `e84d4f3c7b` | `verify leaf e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa: green` | stdout |
| `akrogon run-check --name peg3-break -- bun test ... -t "outnumbering free catalog"` | `e84d4f3c7b`+uncommitted target-filter break | exit 1 `FAVICON_MARKS_EXHAUSTED` Z=0 (deliberate-break red for B-F1) | `check-peg3-break-1793272106035-2857994.log` |
| `akrogon run-check --name peg3-fixed2 -- bun test ... -t "outnumbering free catalog"` | pre-commit `5c901f5e9d` tree | pass 1 | `check-peg3-fixed2-1793272133485-2872260.log` |
| `akrogon run-check --name photo-gate-full3 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | `5c901f5e9d` | **27 pass, 0 fail** | `check-photo-gate-full3-1793272147761-2876292.log` |
| `akrogon run-check --name cheap2 -- bun run framework:verify:cheap` | `5c901f5e9d` | exit 0 | `check-cheap2-1793272165551-2881404.log` |
| `akrogon verify` | `5c901f5e9d` | `verify leaf 5c901f5e9d4cd14aecccc754290a31df798b2d01: green` | stdout |

Wall times: worker targeted runs ≈2–4 min each (fixture build per run); photo-gate full file ≈8 min; cheap ≈4 min; `akrogon verify` ≈25 min.

## Criterion → evidence mapping

- PEG-1 (fresh package-era network: folders + request only, no preview, replies complete) → `package-era gates > criterion 1` pass.
- PEG-2 (three lanes in one gate) → `criterion 2` pass.
- PEG-3 (package-era sites outnumbering marks consume none; held scan skips recordless package-era holders) → `criterion 3` pass — after the B-F1 repair the exhaustion is real (24 Z holders carry pooled build records) and the build boundary is covered by a `renderSites` leg reaching `SITE_PACKAGE_MISSING` past favicon planning.
- PEG-4 (legacy design ignored on package site; `DESIGN_BINDING_UNRESOLVED`/`DESIGN_VERSION_UNSUPPORTED` survive pooled) → `criterion 4` pass.

## Known limitations

- The `akrogon verify package-era-gates` invocation crashes the CLI's arg parser (ZodError) — `verify` takes no positional; the bare `akrogon verify` run is the recorded green.
- U2's PEG-3 proof needed U1's commit in the tree (photo-gate `SITE_PACKAGE_MISSING` preceded favicon planning on its HEAD alone); proven green once both landed, as the full-file run confirms.

## check.fix repair record (B-F1)

B's review found the criterion-3 proof never established exhaustion (holders lacked build records, so the held scan skipped them as recordless-package-era and all 24 Z marks stayed free) and never exercised the build boundary. A repaired the test (`5c901f5e9d`): holders now carry pooled `buildRecordFor` records, `renderSites` on a package-less target reaches `SITE_PACKAGE_MISSING` past the shared `planFavicons` (proving no exhaustion halt on the build path), and `restoreLedgerForRender` clears `restrictAffected`'s `update_cycles` (forbidden on the 0.3.0 ledger schema) beside the earlier `operator_intents` restore. Deliberate break of the target package-floor filter turns the proof red (`check peg3-break`).

## Unverified criteria

None — all four criteria green on the committed head `5c901f5e9d`.
