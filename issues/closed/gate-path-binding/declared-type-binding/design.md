# Design: declared-type-binding

## Binding decisions, verbatim
Source chart: issues/chart/analytics-apply-declined (CHART.md, INTAKE.md, GitHub Tamdoma/tamdoma-framework#181). Line numbers inside the verbatim text are from 2026-10-17 at d8815709c, and the plan locates each place by function or heading.

Exclusions for this leaf: Election home, Greenfield IDs and Execute inputs bind the analytics-apply-run leaves (preflight-inputs, execute-entry) and change no gate binding. Carried systemic structure Taken 4a (check what exists outside the route before any change) does not bind gate argument binding.

### Fork: Gate arg binding (issues/chart/analytics-apply-declined/forks/gate-arg-binding.md)

#### Taken
2026-10-17, operator: "1a"

1. 1a: the gate binder resolves each placeholder by its declared type in the receiving procedure's input or output declarations, once, with the shared `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts:178`) for path-typed values; mis-typed declarations are corrected. An undeclared key or a missing type fails the binding like `GATE_INPUT_UNBOUND` (`skill-completion.ts:991,1068`), never raw substitution. `dist_root` keeps its own resolver, plain values stay unchanged, no leading-slash guessing and no per-script fixes. Suffixed placeholders such as `${deliverable_dir}/tokens.yaml` and literal project-relative filenames in argv are each covered by a case. Deterministic, no model cost, under 0.1 minute (estimate). Reason: a new gate key declared as a path is covered automatically, while a forgotten list entry recreates #181 (A,B,C after rebuttals, C's fail-on-undeclared condition). Open at plan level: whether completion needs the type metadata passed into the binding (B), and whether another binder substitutes handoff paths into argv (C; A found none). Foreclosed: 1b a fixed list of the nine key names (C's first view); per-script resolution.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- All proof is plain code at the real boundary: `completeDispatch` run in-process by the existing `.claude/hooks/tests/gate-route-binding.test.ts` harness, with real gate scripts where a criterion names one (criterion 1 runs the real `arch-create-analytics-config/scripts/verify-analytics-apply.js`). No model call and no live run.
- Criterion 1 is the #181 bug fix, so its case is shown red on the base before the fix.
- Criterion 6 reads the five real `verification-gates.json` files and the skills' declarations and asserts that each placeholder resolves to a declared type. It keeps no hand-copied list of keys or gates. The existing `.claude/hooks/tests/gate-route-binding-live-list.test.ts` already reads the real gate list and is the first place to extend.
- Existing expectations that change under the declared-type rule (for example `gate-route-binding.test.ts` expecting `deliverable_dir` `.spec/testing/deliv` to reach the script raw, and undeclared fixture keys such as `${token}`) change with a `Test-Change:` trailer citing this brief.

## Leaf architecture
Existing (d8815709c, door Explore 2026-10-17, spot-checked):
- `resolveGateArg` (`skill-completion.ts`) matches `\$\{(\w+)\}`. `dist_root` goes to `resolveGateDistRoot`. `log_path` and `deliverable_dir` come from `handoff.outputs`, every other key from `handoff.inputs`. A miss returns `GATE_INPUT_UNBOUND` with the key. No declared type is read.
- `GateArgBinding` is `{ handoff, openedAt, projectPath?, distRoot? }`, built once per completion beside the gate loop. The skill registry entry (`skill`, with `skill.routes`) is in scope there.
- Script args: each resolved value is pushed raw into argv, and the script is spawned with `cwd` at the repo root. Evidence gates: `evidence.path` is bound by `resolveGateArg`, then resolved with `resolveInRepo` after stripping leading slashes. A gate with no `evidence.path` reads `outputs.log_path`.
- `resolveRepoPathField` maps a rooted `/x` into the repo when `x` is not a repo-root marker and exists on disk, maps `.spec/...` under the spec root and otherwise joins under the repo root. Over 100 callers use it, none for gate args.
- Gate files: 40 gates and 84 placeholders across five files. Only `dev-build-astro` binds by `routes`. The other four bind by legacy `phases`/`phase` (for example `arch-create-analytics-config` `analytics-apply-output` on phase `analytics-apply-execute`).
- Declarations with types exist in SKILL.md `inputs` (for example `dist_root` path in `dev-build-astro` and `dev-build-emdash`) and in subroutine `inputs`/`outputs` blocks (for example `deliverable_dir` path under outputs in `arch-create-analytics-config/subroutines/prep/load-handoff.md` and `design-create-design-system` `brand-tokens.md`). Loaders exist: `loadSubroutineInputs` (`subroutine-registry.ts`), the handoff validator's manifest reading (`validate-handoff-schema.ts`) and the skill registry. Types are named in `MANIFEST_INPUT_TYPES` (`contracts.ts`). `HandoffObject.outputs` carries no per-field type.
- Other substitutions: `deferred-gates-enable.test.ts` and `schema-spine.test.ts` hold their own test-only substitutions. No other production binder was found (medium confidence).

Owned surfaces: `resolveGateArg`, the binding construction and the evidence-path resolution in `skill-completion.ts`; the input/output declarations of the five gate-owning skills where a gate key is missing or mis-typed; the binder's tests.

Consumers of the changed state:
- Every gate script in the five files now receives absolute paths for path-typed keys. Scripts that already call `path.resolve` on an absolute path keep working. The plan checks each script that compares or prints its arg as given (for example `verify-analytics-id.js` reads its arg as a path) against the absolute form.
- A gate whose key lacks a declaration now fails instead of running. Criterion 6 is what keeps that from reaching a real build.

Open for the plan:
- How the binder gets declared types: passed in from completion's skill registry entry, or loaded through an existing loader. For a phase-bound gate, which declaration set counts as the receiving procedure's (the skill's own `inputs` plus the procedures its phase runs, or the whole skill).
- Where each missing declaration belongs (SKILL.md `inputs`, or the receiving subroutine) for `project_path`, `deliverable_dir` and `design_system_path`.
- Whether `log_path` needs a declaration once it is bound by type, since today no real gate file uses it but the evidence fallback reads it.
