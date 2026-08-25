# HANDOFF 2026-08-25 session28

## Decisions

1. Restored the two dependency-cruiser artifacts this repo never had. `.dependency-cruiser-known-violations.json` (502 entries) and `.dependency-cruiser-softened-edge-census.json` (568) were **generated, not copied**, using the recipe already encoded upstream in `skills/init-issues/scripts/payload-sync/quality-consumer-self-test.ts:106-155`: dependency-cruiser `--output-type baseline` over the resolved quality scope, then a census pass counting softened edges. Committed `e853c147`. Do not replace either with `[]` — an empty baseline waives nothing and turns all 479 payload circular dependencies into hard errors. All 502 entries are violations **inside `issues/.scripts` itself**, so this waives upstream's accepted debt, not anything this repo wrote.
2. Formatted `issues/config.yaml` and landed the operator's pending settings in `2cd0c89e`: all four claude model roles on `claude-opus-5[1m]`, `checkpoint_context_threshold.claude` and `context_ceiling.claude` raised 150000 -> 200000. Formatting proven inert two ways — with quotes stripped the before/after files are byte-identical, and both parse to the same structure.
3. Patched the maintainer chain in `f82935e5` so a stage whose consumer input is absent records a skip instead of failing. Operator chose this over releasing each park on debt. It applies the contract `planMaintainerStep` already states for its operand list ("the list is canonical, the repository is not") to whole stages, matching what `build:maintainer` and the format stage already do. Skips are logged, never silent.
4. Deleted the untracked `integrations/tests/lens-annotation-assets.test.ts` from main (operator ran the `rm`; the classifier blocks it for the agent). It was never committed anywhere, and `lossy-annotation-summary` holds a byte-identical copy **plus the implementation** at `integrations/lens/shared.ts:979`. `test:integrations` went 220 pass/5 fail -> 218 pass/0 fail.

## In Flight

All six lanes unparked, `anomaly=-` on every one, health `ok`. `client-link-scope` reached C-ready and is at `repair.execute` with slot A working. `design-tokens-path` and `lossy-annotation-summary` executing. `mobile-render-verification`, `satellite-layout-uniformity`, and `research-artifact-reachability` queued behind the footprint WIP guard — that is the guard working, not a stall.

All three commits were propagated to all 8 worktrees. `research-artifact-reachability` takes them by `git checkout <sha> -- <paths>` rather than cherry-pick, because its index carries staged lane work.

## Critical Findings

- **The deadman latches and never delivers. This is why an entire overnight run was lost with no notification.** `checkpoint-policy.ts:126-129` deliberately permits delivery into a working pane once the deadman latches, and its comment explains why. `checkpoint-policy.ts:225` then refuses that same delivery unless the surface reads `empty-input`. An issue-master pane held at `working` by its own background tasks classifies as `{"kind":"non-input","reason":"unsettled-pane"}` — verified by running the watchdog's own `readDefaultSurface` against `wS:p6`. So the selector authorizes and the next branch discards, every cycle. `lastWake` has been null for the life of this workspace; the transport latched at 23:53:47Z and never moved. **Restarting the watchdog does not help** — a fresh process hits the same contradiction. Filed urgent as `deadman-never-delivers`.
- The same `empty-input` gate strands rotation (`session-rotation-policy.ts:58`). Rotation for this session latched `failed` at 05:50:12Z with reason `handoff deadline exceeded`. A replacement issue-master session must be started manually with a new session ID.
- **The maintainer gate hides its own failures.** It raises only the first failure in contract order, so each repair exposes the next. Four separate consumer-completeness holes surfaced one at a time. Enumerate all five chain steps directly before believing a gate is green, and never trust a background task notification's "exit code 0" — that is the pipeline's exit. Capture `PIPESTATUS`/`$?` explicitly.
- `docs:check-merge-recipe-coverage` is red for every lane and it is not install drift. `residue-sweep.transcript.md` has required `series:reconcile` since 2026-05-29 and is clean; both the installed and canonical `merge-issue/SKILL.md` are byte-identical, dated 2026-08-24, and neither contains it. Recorded as debt `merge-skill-drops-series-reconcile`; `satellite-layout-uniformity` and `research-artifact-reachability` released on `house-rule-debt` against it.
- `research-artifact-reachability`'s original park was a **flake**: `test-declared-output-window` passes 23/23 on a clean re-run. It lost a hook-state lock race. Do not run two `framework:verify` passes concurrently — they contend through `run-with-root-state-guard` and the loser parks with an error that reads like a real regression.
- For `pre-existing-quality-failure` blocks the vocabulary offers only `house-rule-debt`; `environmental-preflight-cleared` is refused. Use `resume-source` when the cause is genuinely repaired — same mechanics, honest record.

## Next Actions

1. Start a replacement issue-master session manually; rotation cannot self-clear until `deadman-never-delivers` is fixed.
2. Three urgent FIXER seeds are open and unprocessed: `payload-baseline-omission`, `gate-consumer-completeness`, `deadman-never-delivers`. Note workspace wV filed `architecture-baseline-undelivered` and `watchdog-selftest-red` on 2026-08-24 that may overlap the first and third.
3. `lossy-annotation-summary`'s acceptance test is untracked in its own worktree (`??`). If it finalizes without staging it, its spec disappears at merge.
4. Two uncommitted local payload edits fail lint on main (`watchdog-loop-runtime.ts` complexity/max-depth, `supervision-self-healing-self-test.ts` max-lines). Main-only; worktrees use committed versions.
