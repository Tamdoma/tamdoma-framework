# Design: area-selector

## Binding decisions, verbatim

### Gate composition (chart verify-gate, forks/gate-composition.md)
Operator 2026-10-02, verbatim: "1a | 2c | 3b | question: how much time are these changes gonna save us?" (after two simpler restatements on request)

- Q1 1a: `checks` runs the shared baseline every pass: hooks parity and selftest, contracts, four typecheck scopes (hooks, hook state-fixtures, skills, fingerprint), whole-repo Biome, both secret-env validators, plus `test_changed`. Duplicate registrations are removed after their consumers are checked. ahrefs and migrate-deploy-workers typechecks are placed by the audit. Reason: the leaf finds shared breakage in about 90 s of measured time instead of at merge (Google ch. 23 "only fast, reliable"). Foreclosed: 1b, lint and typecheck at merge only.
- Q2 2c: every retained suite blocks at every merge (merge_checks full verify, the live config). Area selection only speeds in-leaf `test_changed` runs and never removes merge proof. Reason: not-rocket-science; the merged candidate passes everything, so no selector can miss an interaction. At 4-7 merges a day, about 15 min of machine time per merge is accepted. Foreclosed: 2a, selected area suites at merge; 2b, whole area suites every pass. B's position: 2a later if merges pile up.
- Q3 3b: package.json aliases. `framework:verify:fast` is the baseline and is named in `checks`. `framework:verify` composes it plus the remaining groups, keeps the root-state guard, and is named in merge_checks. contracts-verify alias traversal must keep working. Reason: under 2c no per-area role exists at merge, so a manifest has no consumer. Foreclosed: 3a, an executable inventory file.
- Prerequisite before the operator switches config: one full `framework:verify` run through its guard (B1).
- Operator question on time saved: answered in the round reply 2026-10-02. It asks for explanation and does not reopen the choice.

### Area selection (chart verify-gate, forks/area-selection.md)
Operator 2026-10-03, verbatim: "1a | 2a |" (after a simpler restatement on request, "eli, keep response structure same")

- Q1 1a: `test_changed` selects area suites by folder ownership. A selector diffs `$AKROGON_BASE...HEAD` and runs every area script whose owned folder holds a changed path. Ownership is read from the `.claude/skills/<skill>/` folder in each script's command (74 of 86 today). The 4 multi-skill and 8 non-skill scripts are listed by hand. A check fails when an area script has no owner, so a new script cannot be skipped silently. Reason: path-based selection catches data-file reads that import graphs miss (Hammant 2017). Foreclosed: 1b `bun test --changed` alone, 1c no selection.
- Q2 2a: a changed path outside every owned folder (`_shared/`, `.claude/hooks/`, schemas, `package.json`, lockfile and any other shared path) runs every area suite. Reason: no consumer list to drift. Foreclosed: 2b per-shared-folder consumer lists.
- Merge still runs the full set (gate-composition 2c), so selection only changes how early a worker sees a break.

### Leaf criteria (chart verify-gate, 2026-10-03)
Dissolved by evidence, no operator question: akrogon `skills/chart-issues/assets/shapes.md:134` (af8d363) bars `merge_checks` commands from done-criteria, so no brief names `framework:verify`. `framework:verify:fast` is a `checks` command and stays nameable.

### Excluded here
- Reporting and main runs: owned by verify-aliases (Q1). Q2 needs no code.
- Satellite size cap: owned by contact-pairs.
- Outcome inventory: owned by the six test-cleanup-* leaves, one folder group each.

### Off route (chart verify-gate)
- Fixing the 9 red steps of #115 (already fixed on main).
- Editing `issues/config.yaml` in a leaf. After the leaves merge, the operator points `checks` at `framework:verify:fast` and `test_changed` at `test:changed` on main.


## Standing design

Standing design: `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`

- Tests use temporary git repos or fixture package.json scripts with real `git` calls, never a mocked diff.
- The unowned-script refusal is the single rule. No second copy of ownership lives elsewhere.
- No auth, secrets, backend mutations or outside calls are involved.

## Leaf architecture

- Owned: a new selector script under `.claude/workflow/scripts/`, its hand-written ownership list next to it, its tests, and the `test:changed` package.json alias.
- Measured 2026-10-03: 74 of 86 `test:`/`validators:` scripts name exactly one `.claude/skills/<skill>/` folder, 4 name several, 8 name none.
- Dependency: blocked-by verify-aliases, which produces `framework:verify:fast`. The selector reads both aliases from `package.json` at run time.
- Exclusions: alias composition (verify-aliases), test verdicts (test-cleanup-*), `issues/config.yaml` (operator switches `test_changed` to `bun run test:changed` after merge).
