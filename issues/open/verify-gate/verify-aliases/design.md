# Design: verify-aliases

## Binding decisions, verbatim

### Gate composition (chart verify-gate, forks/gate-composition.md)
Operator 2026-10-02, verbatim: "1a | 2c | 3b | question: how much time are these changes gonna save us?" (after two simpler restatements on request)

- Q1 1a: `checks` runs the shared baseline every pass: hooks parity and selftest, contracts, four typecheck scopes (hooks, hook state-fixtures, skills, fingerprint), whole-repo Biome, both secret-env validators, plus `test_changed`. Duplicate registrations are removed after their consumers are checked. ahrefs and migrate-deploy-workers typechecks are placed by the audit. Reason: the leaf finds shared breakage in about 90 s of measured time instead of at merge (Google ch. 23 "only fast, reliable"). Foreclosed: 1b, lint and typecheck at merge only.
- Q2 2c: every retained suite blocks at every merge (merge_checks full verify, the live config). Area selection only speeds in-leaf `test_changed` runs and never removes merge proof. Reason: not-rocket-science; the merged candidate passes everything, so no selector can miss an interaction. At 4-7 merges a day, about 15 min of machine time per merge is accepted. Foreclosed: 2a, selected area suites at merge; 2b, whole area suites every pass. B's position: 2a later if merges pile up.
- Q3 3b: package.json aliases. `framework:verify:fast` is the baseline and is named in `checks`. `framework:verify` composes it plus the remaining groups, keeps the root-state guard, and is named in merge_checks. contracts-verify alias traversal must keep working. Reason: under 2c no per-area role exists at merge, so a manifest has no consumer. Foreclosed: 3a, an executable inventory file.
- Prerequisite before the operator switches config: one full `framework:verify` run through its guard (B1).
- Operator question on time saved: answered in the round reply 2026-10-02. It asks for explanation and does not reopen the choice.

### Reporting and main runs (chart verify-gate, forks/reporting-main-run.md)
Operator 2026-10-03, verbatim: "1a | 2a"

- Q1 1a: the full run uses `bun run --sequential --no-exit-on-error` over the same steps, inside the root-state guard, so one run shows every failing step and still exits non-zero. Runners that stop at their own first failure are fixed with their outcome group (outcome-inventory 3a). Reason: #115 hid 9 failures behind each other. Foreclosed: 1b stop at first failure.
- Q2 2a: no separate scheduled main run. Every merge runs the full set on the exact commit that lands, and an outside break surfaces as red on base at the next leaf. Reason: fewest moving parts. The #115 drift came from the parked merge check, now restored. Foreclosed: 2b daily timer with Discord alert.

### Leaf criteria (chart verify-gate, 2026-10-03)
Dissolved by evidence, no operator question: akrogon `skills/chart-issues/assets/shapes.md:134` (af8d363) bars `merge_checks` commands from done-criteria, so no brief names `framework:verify`. `framework:verify:fast` is a `checks` command and stays nameable.

### Excluded here
- Area selection: owned by area-selector.
- Satellite size cap: owned by contact-pairs.
- Outcome inventory: owned by the six test-cleanup-* leaves, one folder group each.

### Off route (chart verify-gate)
- Fixing the 9 red steps of #115 (already fixed on main).
- Editing `issues/config.yaml` in a leaf. After the leaves merge, the operator points `checks` at `framework:verify:fast` and `test_changed` at `test:changed` on main.


## Standing design

Standing design: `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`

- No vanity tests: each test above fails on the break it names. Criterion 3 is fail-first against the base traversal.
- Cheapest sufficient test: fixture package scripts with `exit 1` steps prove the reporting shape. The full 15-minute run is not a criterion, because merge runs `framework:verify` as `merge_checks`.
- No auth, secrets, backend mutations or outside calls are involved.

## Leaf architecture

- Owned: `package.json` scripts `framework:verify`, `framework:verify:core`, new `framework:verify:fast`, and duplicate registrations found while composing them. `.claude/workflow/scripts/contracts-verify.ts` `collectFrameworkVerifyEvidence` (lines ~674-696). Its regex `\bbun\s+run\s+([A-Za-z0-9:_-]+)` currently captures `--sequential` or `--parallel` as a script name and skips the list. `.claude/hooks/scripts/run-with-root-state-guard.ts` stays the outer wrapper and is changed only if the new shape needs it.
- Interfaces: `bun run framework:verify:fast` (named later in config `checks` by the operator). `bun run framework:verify` (config `merge_checks`).
- Exclusions: which area suites a leaf runs (area-selector), test verdicts and runner internals (test-cleanup-*), contact pairs (contact-pairs), `issues/config.yaml` (operator).
- Merge conflicts on the `framework:verify:core` line with test-cleanup leaves are rebase work, not a dependency.
