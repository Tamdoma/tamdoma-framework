# Review A: declared-type-binding

Base `d8815709c` → reviewed head `7205cfa9b` (5 commits). Debate: off — no position files, expected.

## Scope checked

- `subroutine-registry.ts` `loadDeclaredArgTypes`: SKILL.md `inputs` (required/optional/variants[].required) then `subroutines/**/*.md` inputs-then-outputs, first-wins, resolved beside `skillDir`. Matches D1/D2 and the 2026-10-17 implementation note.
- `skill-completion.ts`: `bindDeclaredKey` covers undeclared/untyped/no-value with `GATE_INPUT_UNBOUND` + reason; `path` → `resolveRepoPathField` absolute; inputs-then-outputs probe; `resolveGateProjectPath` delegates; `dist_root` resolver untouched; `evidence.path` consumed via `resolveRepoPathField`; reason appended at both failure sites. Matches D4–D7.
- Declarations: `project_path` path in `dev-build-astro`/`dev-create-pitch` SKILL.md, `design_system_path` path in `design-create-design-system` SKILL.md, `deliverable_dir` `string`→`path` in four arch-config apply subroutines. Matches D3; `deliverable_dir` output declarations untouched; no `log_path` declared (correct per D4).
- Tests: committed first (`b5284feea`), `Test-Change:` trailers on `6e930bd4a` cite the brief for all three edited test files; red evidence recorded in plan.md against base.

## Verification evidence

- `verify cheap: 0` on 7205cfa9b (report cites `check-cheap-1792252496309-1198891.log`).
- `c1-c4-rerun`, `c5-route-binding-final`, `c6-live-list-fix`, `residue-runner-rerun`, `verification-gates`, `schema-spine`, adj-single-1..5 — all green per report; spot-checked `check-c6-live-list-fix` (15 pass) and `check-c1-c4-rerun` (8 pass) logs.
- Combined `bun test` multi-file runs red on residue/dispatch suites are stale-`repoRoot()` pollution identical at base (`check-base-combined` vs `check-pick1-route-binding`); not a leaf regression.

## Doc check

No `AREA.md` in the diff. `invoke-contract.md` and `docs/validation.md` name gates and handoff `outputs` classes but do not describe `${key}` arg binding semantics; nothing in them contradicts the change. No documented behavior changed.

## Findings

### Fixes

None.

### Nits

- **N1** — `bindDeclaredKey` widens the outputs fallback to every declared key (previously only `log_path`/`deliverable_dir`). A declared input key absent from `inputs` now binds from `outputs` instead of failing. Deferred: deterministic, needed for output-declared keys, no gate file hits it today; promotion evidence would be a real handoff carrying a key in the wrong bag and a gate behaving badly because of it.
- **N2** — `evidence.path` via `resolveRepoPathField` can now resolve any existing absolute filesystem path (e.g. `/${absent-repo-dir}` that exists on the host root), where the old strip+join always landed under the repo. Deferred: gate files are committed skill config (trusted), content is token-checked not returned, and no gate or test uses such a path today.
- **N3** — `loadDeclaredArgTypes` walks every skill's `subroutines/` to filter one, and runs per gate-bearing completion. Deferred: bounded per completion, ~50 files; promotion evidence a measured gate-run cost.

Verdict: **nits**.
