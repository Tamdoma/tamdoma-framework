# Design: test-cleanup-content-design

## Binding decisions, verbatim

### Outcome inventory (chart verify-gate, forks/outcome-inventory.md)
Operator 2026-10-02, verbatim: "1a | 2a | 3a" (after a simpler restatement on request, "elid, keep the structur")

- Q1 1a: judge each assertion or scenario by one question: if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it? Keep (repair brittle wiring at the cheapest level), merge or replace (another check catches it, or the proof is a test-local copy; the survivor or replacement is named and proven before removal), advisory (a named person uses the signal), delete (none of these). Mixed files are split. Rows with missing evidence keep running unchanged. Slow, old, red or snapshot are never reasons. Fixture inputs may derive from the source of truth, but expected answers never come from the code under test. Lint and typecheck stay as locked policy checks. Reason: change-detector tests fail on harmless changes and protect nothing (Google TotT, SWE at Google ch. 12). Foreclosed: 1b, keeping all membership and deciding later.
- Q2 2a: an exact-output check blocks only when a named contract requires that representation or a consumer depends on it. Otherwise it checks meaning (parsed fields, real output) or becomes advisory. A re-record names the requirement that changed. Reason: stops re-record-to-green while keeping contractual snapshots (Jane Street). Foreclosed: 2b, all exact checks blocking until replaced.
- Q3 3a: migrate by outcome group with an old-to-new proof mapping. The replacement proof lands before the old check is removed, in the same leaf. Undecided checks keep running. Leaves follow independently checkable outcomes. Reason: replacements before removal (Meta, Shopify), and fixes land early. Foreclosed: 3b, finishing the whole inventory first.
- Held for step 4's audit row: whether the SKILL.md line budget falls under the no-size-gate lock (B yes, A unsure).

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

### Off route (chart verify-gate)
- Fixing the 9 red steps of #115 (already fixed on main).
- Editing `issues/config.yaml` in a leaf. After the leaves merge, the operator points `checks` at `framework:verify:fast` and `test_changed` at `test:changed` on main.


## Standing design

Standing design: `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`

- No vanity tests: the verdict question is whether a real guarantee breaking (required behavior, security, money or spend, data) would be caught.
- Fixture inputs may derive from the source of truth (for example phase indices read from the blueprint). Expected answers never come from the code under test.
- Negative cases are criterion-driven: criterion 2's seeded break is the fail-first proof for each replacement.
- No auth, secrets, backend mutations or outside calls are involved.

## Leaf architecture

- Group rule shared by all six test-cleanup leaves: a test file belongs to the group whose folders hold it. A `framework:verify:core` step belongs to the group whose folders hold the path its command names. A step naming no path or paths in several groups belongs to test-cleanup-shared. Each file and step has exactly one owner.
- Owned: test files, runners and fixtures in the folders above, and their `package.json` script entries and chain segments.
- Locked policy checks stay: Biome lint and the typecheck scopes are kept regardless of verdict.
- Held, not decided here: whether the SKILL.md line budget in `scan-skill-shape.ts:410-419` falls under the no-size-gate lock. It keeps running unchanged.
- Slow, old, red or snapshot are never reasons on their own.
- Exclusions: alias composition and the full-run reporting shape (verify-aliases), selection (area-selector), contact pairs (contact-pairs), other groups' folders.
- Overlapping `package.json` edits with other leaves are rebase work, not a dependency.
