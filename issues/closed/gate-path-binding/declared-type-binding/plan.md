# Plan: declared-type-binding

Debate: off (`debate: "no"` in state.yaml); synthesized directly from brief.md and design.md.
No brief/design conflict found.

## Decisions

- **D1 — one declaration loader for binder and check.** `loadDeclaredArgTypes(skillDir)` is added to `.claude/hooks/infrastructure/subroutine-registry.ts`. It reads `SKILL.md` `inputs:` from disk, then every `subroutines/**/*.md` frontmatter block via the existing `canonicalSubroutineMarkdownFiles` walker (sorted path order), recording `inputs.required`/`optional`/`variants[].required` entries first, then `outputs[]` `{key,type}` entries, into a `Map<string, string | undefined>`: key present with `undefined` = declared-untyped; key absent = undeclared. First declaration wins, so SKILL.md inputs beat subroutine inputs beat subroutine outputs. It answers "Open for the plan": types are loaded through an existing-loader-adjacent helper, not threaded from the registry's `skill.inputs`, so the criterion-6 live-list check exercises the exact function the binder uses (registry reads could diverge from disk during test fixture churn).
- **D2 — receiving declaration set is the whole skill.** A gate key resolves against SKILL.md inputs plus every subroutine `inputs`/`outputs` declaration. Reason: the only phase-bound real gates carry legacy `phases`/`phase` names (`analytics-apply-execute`, `per-site-design-system`) that are not subroutine ids and have no reliable route back to "the procedures the phase runs"; a narrower set would silently miss `deliverable_dir`, which is only declared as a subroutine `outputs` key. Answers the design's second open question.
- **D3 — declaration homes for missing keys.** Input-carried keys get `optional` `type: path` entries in SKILL.md `inputs:`: `project_path` in `dev-build-astro` (the 16-use anchor consumed by `resolveGateDistRoot` and every post-build gate) and `dev-create-pitch`, `design_system_path` in `design-create-design-system`. Output-carried `deliverable_dir` keeps its subroutine `outputs` home (`prep/load-handoff.md`, `finalize/brand-tokens.md`, `finalize/satellite-tokens.md`); the brief's mis-typed `type: string` declarations in `arch-create-analytics-config/subroutines/apply/{declined-import,offer-import,offer-import-preflight,offer-import-verify}.md` are corrected to `type: path`. SKILL.md `produces:` carries no `type` field and is not a type source.
- **D4 — bind order inside `resolveGateArg`.** `dist_root` keeps `resolveGateDistRoot` untouched. Every other key: undeclared → `GATE_INPUT_UNBOUND` reason `is undeclared`; declared with no type → reason `is untyped`; declared but no non-empty string in `handoff.inputs[key]` then `handoff.outputs[key]` → reason `has no bound value`. A `path`-typed value is resolved once through the shared `resolveRepoPathField` (returns absolute); every other type passes through unchanged. The input-then-output probe replaces the `log_path`/`deliverable_dir` special cases, so `log_path` needs no special-casing (open question 3): real gate files do not use it, and where a fixture declares it (subroutine `outputs`, `type: path`) it resolves like any output key.
- **D5 — `project_path` binds through the same rule.** `resolveGateProjectPath` delegates to the declared-type bind, so `${project_path}` and `dist_root`'s project anchor take `resolveRepoPathField`; undeclared/untyped still surfaces `GATE_INPUT_UNBOUND` on `project_path`, preserving the foreign-build and project-path-unbound codes (criterion 5).
- **D6 — `evidence.path` consumes the bound value through `resolveRepoPathField`.** Replaces the strip-leading-slashes + `resolveInRepo` join. Literal paths keep identical behavior (repo-rooted non-`.spec`, spec-rooted `.spec/`); absolute bound paths pass through, covering criterion 3 and the `${dist_root}` relative `built_root` case already in residue-gate-runner.
- **D7 — failure surface.** `GateArgResolution`'s `GATE_INPUT_UNBOUND` variant gains a `reason` string; the two `GATE_INPUT_UNBOUND` message sites (script argv, evidence path) append it. Codes unchanged; `GateArgBinding` gains `types`, built once per `runVerificationGates` from `loadDeclaredArgTypes(path.dirname(skill.path))`.

## Conflicts and notes

- `dev-build-emdash/scripts/run-gates.ts` does its own template substitution inside the skill's convert pipeline; it is not the completion binder and stays out of scope (design: no other production binder found, medium confidence).
- Pre-existing declaration drift visible to the map but untouched by this leaf: `component_map` (`path` vs `object`), `mode` (`string` vs `enum`), `branch_artifact_path` (`path` vs `string`). No gate file references them; first-wins precedence keeps behavior deterministic.
- No real gate file uses `${log_path}` today; the `evidence.path` fallback still reads `handoff.outputs.log_path` directly, now resolved by `resolveRepoPathField`.

## Read first

- `.claude/hooks/posttool/skill-completion.ts` — `resolveGateArg`, `GateArgBinding`, `resolveGateProjectPath`, `runVerificationGates` (lines ~982-1450)
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `canonicalSubroutineMarkdownFiles`, `readSubroutineFrontmatter`, `loadSubroutineInputs` (pattern for the new loader)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `resolveInRepo`, `specBaseDir`
- `.claude/hooks/types/contracts.ts` — `InputManifest`, `ManifestEntry`, `HandoffOutputs`
- `.claude/hooks/tests/gate-route-binding.test.ts`, `gate-route-binding-live-list.test.ts`, `residue-gate-runner.test.ts` — harness patterns and the tests updated by the committed test change
- `.claude/hooks/tests/gate-declared-type-binding.test.ts` — new criterion tests (committed)
- The five real gate files and skill trees: `.claude/skills/{dev-build-astro,dev-build-emdash,dev-create-pitch,design-create-design-system,arch-create-analytics-config}/`

## Interfaces needed

- `loadDeclaredArgTypes(skillDir: string): Map<string, string | undefined>` — new export in `subroutine-registry.ts`; `canonicalSubroutineMarkdownFiles` already exported for reuse.
- `GateArgBinding.types` — per-completion map consumed by `resolveGateArg`/`bindDeclaredKey`/`resolveGateProjectPath`.
- `GateArgResolution` `GATE_INPUT_UNBOUND` variant gains `reason: string`.

## Units and waves

### Wave 1 (two units, disjoint owned paths, no shared test resource, no cross-dependency)

- **U1 — declared-type binder.** Owns `.claude/hooks/infrastructure/subroutine-registry.ts` (add `loadDeclaredArgTypes`) and `.claude/hooks/posttool/skill-completion.ts` (D4-D7). Prerequisite: none.
- **U2 — real declarations.** Owns SKILL.md `inputs:` edits in `dev-build-astro`, `dev-create-pitch`, `design-create-design-system` and `type: string` → `type: path` corrections in the four `arch-create-analytics-config/subroutines/apply/*.md` files. Prerequisite: none.

Tests are already committed on this branch (b5284feea); U1 and U2 together turn them green.

## Doc checklist

- `.claude/workflow/orchestrator/invoke-contract.md` — reviewed; describes handoff `outputs` classes, not arg binding. No change.
- `.claude/docs/validation.md` — reviewed; names gates and their enforcement surfaces only. No change.
- `.claude/skills/dev-build-emdash/kit/quickref.md` — reviewed; describes `run-gates.ts`, the skill's own runner. No change.
- One line stands for the leaf: no agent or human doc describes gate-arg substitution semantics, so no doc is affected.

## Acceptance criteria → proof

| # | Criterion | Proof | Command | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | `${deliverable_dir}` resolves absolute for `/.spec/...` and `.spec/...`; #181 case passes, `ANALYTICS_APPLY_BRANCH_MISSING` preserved on an empty dir | Real `arch-create-analytics-config/verification-gates.json` gate launches `verify-analytics-apply.js` through `completeDispatch` against a deliverable dir holding a valid `analytics-apply-branch.json`; pending gate null. Product failure caught: raw `/.spec/` substitution resolving to filesystem root | `akrogon run-check --name c1-declared-binding -- bun test ./.claude/hooks/tests/gate-declared-type-binding.test.ts` | seconds | any change to `resolveGateArg`, `loadDeclaredArgTypes`, or the arch-config skill tree |
| 2 | Suffixed placeholder resolves the file path; literal neighbour unchanged | `echo-suffix` marker records `<abs>/tokens.yaml indexability.yaml` | same file | seconds | same |
| 3 | `evidence.path` resolves to the same absolute path as a same-key script arg | `evidence-same` gate passes against the file and `echo-same` marker equals the same absolute path | same file | seconds | same |
| 4 | String-typed key unchanged; undeclared and untyped keys fail `GATE_INPUT_UNBOUND` naming the distinction; no script launch | `echo-string` marker `bound-token`; `echo-ghost`/`echo-untyped` pending output contains `undeclared`/`untyped`, markers null | same file | seconds | same |
| 5 | `dist_root` behaves as before: foreign-build and project-path-unbound codes preserved | existing `gate-route-binding.test.ts` dist_root cases stay green under the new bind path | `akrogon run-check --name c5-route-binding -- bun test ./.claude/hooks/tests/gate-route-binding.test.ts` | seconds | binder or dist_root resolver changes |
| 6 | Every placeholder in the five real gate files resolves to a declared type; an undeclared placeholder fails | `gate-route-binding-live-list.test.ts` new case: reads the five real `verification-gates.json` + declarations through `loadDeclaredArgTypes`, asserts every key (except `dist_root`) has a defined type and a sentinel key is absent | `akrogon run-check --name c6-live-list -- bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` | seconds | declaration edits or new placeholders |
| R1 | Gate-runner regression | `residue-gate-runner.test.ts` (dist build binding, evidence dist path) stays green | `akrogon run-check --name residue-runner -- bun test ./.claude/hooks/tests/residue-gate-runner.test.ts` | seconds | binder changes |
| R2 | End-to-end posttool run | `verification-gates.test.ts` spawns the real `posttool-skill` runner against the real design-system gate file | `akrogon run-check --name verification-gates -- bun test ./.claude/hooks/tests/verification-gates.test.ts` | seconds-minutes | binder or design-system declarations |
| R3 | Leaf checks | `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` | minutes | any change |

## Implementation notes

- 2026-10-17: refines D1 — `loadDeclaredArgTypes` resolves the subroutine walk from the caller's `skillDir` (`<skillDir>/../..`), not `repoRoot()`, so a caller asking about another checkout's skill (the criterion-6 live check on `SOURCE_ROOT` skills) reads that checkout's declarations. Discovered in implementation: fixture test roots hold no `subroutines/` for the real skills, so `deliverable_dir` (subroutine `outputs` only) would report undeclared. Committed as 7205cfa9b.

## Red evidence recorded (pre-fix runs, base d8815709c + test commit)

- C1-C4: `implementation/check-c1-c4-declared-binding-red2-*.log` — 5 fail: rooted `/.spec/...` repro (`Expected null, received pending gate`), suffixed arg `/.spec/testing/deliv/tokens.yaml` raw, evidence path raw, `ghost_key` missing the `undeclared` reason, `untyped_key` substituted raw instead of failing. Dotted `.spec/...` and the empty-dir `ANALYTICS_APPLY_BRANCH_MISSING` case pass pre-fix, as the brief predicts for the non-rooted form.
- C2/C3 route-binding: `implementation/check-c2-c5-route-binding-red-*.log` — 2 fail: argv marker `.spec/testing/logs/...` raw instead of absolute; `missing` key error lacks `undeclared`.
- C6: `implementation/check-c6-live-list-red-*.log` — `loadDeclaredArgTypes is not a function` (helper absent pre-fix).
- Green baselines: `implementation/check-base-gate-route-*.log`, `implementation/check-residue-runner-green-base-*.log`.

## 2026-10-17 check.fix repair note

Review F1 (B): criterion 6 skipped disabled/non-blocking gates, so an undeclared placeholder there passed silently. Repaired in `3172b8e9c`: the census collects placeholders from every gate entry in the five real files and proves a sentinel injected into disabled and non-blocking entries reaches the check. Test-Change trailer cites brief criterion 6 and review-B F1. Proof: `check c6-fix-rerun: 0 implementation/check-c6-fix-rerun-1792252980238-2626679.log` (15 pass); `verify cheap: 0` on 3172b8e9c (`implementation/check-cheap-1792253023416-2638747.log`).

## 2026-10-17 check.fix repair note (F2, attempt 4d3c1261-a635-4805-9dca-dde013d8db62)

Merge `akrogon verify` on 3172b8e9c ran the full hooks suite: 3786 pass, 1 fail — `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts`. The leaf's new optional `project_path`/`design_system_path` skill declarations conflicted with six subroutine-required declarations. Red repro on the rejected head: `check f2-conflict-red: 1 implementation/check-f2-conflict-red-1792253450611-3502151.log`. Repair `7012dba71`: both keys moved from `optional` to `variants[].required` scoped by `when: {subroutines: [...]}` (project_path on the five requiring astro subroutines; design_system_path on targeted/apply-change), preserving the declared type for gate binding while matching the subroutines that require them. Green: `check f2-conflict-fixed: 0`, `check f2-c6-live-list: 0` (15 pass), `check f2-schema-full: 0` (327 pass), `check f2-binding-rerun: 0` (8 pass), `verify cheap: 0` on 7012dba71 (`implementation/check-cheap-1792253513949-3512759.log`).
