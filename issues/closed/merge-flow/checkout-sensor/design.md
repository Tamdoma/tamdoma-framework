# Design: checkout-sensor

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/sandbox.md, Taken, operator 2026-10-11 `1a | 2a | 3a`:
- Q2 2a: own leaf after check-scratch merges. Extends run-with-root-state-guard.ts to fail on changed tracked files and new untracked non-ignored files, treats a failed git read on the real checkout as an error, scoped to hooks:selftest first. Reason: does not reopen check-scratch. Foreclosed: adding scope to check-scratch.
- Binding pitfall removals: callers fixed in one commit (hooks tests are not typechecked, tsconfig.hooks.json:14-16). A child env built from scratch is caught by the Q2 sensor.
Excluded here: Q1 (spec-restore), Q3 (done).
Chart Off route: weakening the root-state guard is excluded. The existing sentinel check stays.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Each criterion is proven at the real boundary: the checkout guard runs as a process around a small child command in a temporary git repo, with the real git binary. No git mock.
- New behavior shows one deliberate break turning its test red: a child that writes a tracked file.
- hooks:selftest passing on the leaf head under the new guard is proof the suite owns no checkout writes; it is not a done-criterion of its own. (B,C)

## Leaf architecture
- Scope boundary (A; B and C flagged that the decision needs one): a second entry script, `.claude/hooks/scripts/run-with-checkout-guard.ts`, wraps the hooks:selftest command (package.json:8). It reuses the sentinel guard's repo-root detection and abandoned-lane sweep from a shared module, so no logic is copied and no mode flag is added. run-with-root-state-guard.ts behavior is unchanged for framework:verify (:167) and hooks:verify (:178). When selftest runs inside framework:verify, the two guards nest, the outer one checking only its sentinel.
- Snapshot before and after, taken after the abandoned-lane sweep (:57-59) (C):
  - tracked: path plus content hash of every tracked file git lists as changed before or after the run, so a second edit to an already modified file shows (B)
  - untracked: `git status --porcelain=v1 -z --untracked-files=all`, each path listed (B)
  - `.spec/`: a filesystem walk, because `.spec/` is gitignored (.gitignore:4) (C)
- A non-zero git exit throws with command, cwd, exit code and stderr.
- Owned: the new script, the shared module extracted from run-with-root-state-guard.ts, the hooks:selftest line, the guard's own test.
- Excluded: wiring the checkout guard into framework:verify or hooks:verify (later), check-scratch's scratch relocation, the sentinel rule.
