# Brief: declared-type-binding

## What
- The verification-gate binder in `.claude/hooks/posttool/skill-completion.ts` resolves each `${key}` placeholder in gate `args` and `evidence.path` by the key's declared type. A path-typed key is resolved once with the shared `resolveRepoPathField` (`.claude/skills/_shared/libraries/repo-paths/index.ts`), so a script receives the absolute repo path for `/.spec/...`, `.spec/...` and the other forms that resolver accepts. A non-path key passes unchanged.
- The declared type comes from the receiving skill's input or output declarations. An undeclared key, or a declared key with no type, fails the binding with a `GATE_INPUT_UNBOUND`-class error naming the gate, the key and the reason, and no gate script runs.
- `dist_root` keeps its own resolver (`resolveGateDistRoot`). The binder does no leading-slash guessing and no gate script gets its own path fix.
- Every key used by the five real gate files (`dev-build-astro`, `dev-build-emdash`, `dev-create-pitch`, `design-create-design-system`, `arch-create-analytics-config` `verification-gates.json`) is declared with its real type. Today `project_path` is missing from the `dev-build-astro` and `dev-create-pitch` declarations, `deliverable_dir` has no skill-level declaration in `arch-create-analytics-config` or `design-create-design-system`, `design_system_path` is missing from `design-create-design-system`, and `apply/declined-import.md` declares `deliverable_dir` as `string`.

## Why
#181: gate placeholders are substituted raw. A handoff carries `deliverable_dir` as `/.spec/workspaces/...` (the repo-rooted form output parity requires), and `verify-analytics-apply.js` resolves it against the filesystem root, so `analytics-apply-output` fails with `ANALYTICS_APPLY_BRANCH_MISSING` although the file exists. Any gate taking a leading-slash path has the same fault, and the phase cannot advance. A fixed list of key names would let the next new path key recreate the bug.

## Done-criteria
1. A gate whose arg is `${deliverable_dir}` receives the absolute repo path when the handoff carries `/.spec/...` or `.spec/...`. On the #181 case, `analytics-apply-output` passes on a deliverable directory that holds a valid `analytics-apply-branch.json`, and fails with `ANALYTICS_APPLY_BRANCH_MISSING` before the fix.
2. A suffixed placeholder such as `${deliverable_dir}/tokens.yaml` resolves to the absolute path of that file, and a literal project-relative filename next to a placeholder in argv reaches the script unchanged.
3. An `evidence.path` placeholder resolves to the same absolute path a script arg with the same key receives.
4. A string-typed key reaches the script unchanged. An undeclared key, and a declared key with no type, each fail the gate with an error naming the gate, the key and whether it is undeclared or untyped, and launch no script.
5. `dist_root` binding behaves as before: the existing foreign-build and project-path-unbound cases keep their codes.
6. Every placeholder in the five real gate files resolves to a declared type in its skill, read from the gate files and declarations themselves, and a placeholder added to a gate file without a declaration fails that check.
