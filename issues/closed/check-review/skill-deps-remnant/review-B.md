# Review B: skill-deps-remnant

Date: 2026-11-13. Phase: check.review. Verdict: **fix**.

- Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`.
- Reviewed head: `b0d93e3bc1209a9b4f8cfe587b0f0be648462b97`.
- Reviewed the complete two-file diff against brief, design, plan and report. No peer review read or peer contacted. No code edited or commits made.

## Fix

### F1: The replacement AREA.md line denies an existing freshness check

Location: `.claude/skills/AREA.md:33`, specifically “nothing checks that it is current.”

Realistic source and trace: a developer changes a skill's declared producer metadata without regenerating `.claude/workflow/skill-dependencies.yaml`, then runs the configured cheap verification. `package.json:182` includes `contracts:verify` in `framework:verify:cheap`; `package.json:10` maps that command to `.claude/workflow/scripts/contracts-verify.ts`. Its `verifyContractsDetailed` reads the committed YAML, generates the expected YAML from the live skill contracts, compares normalized contents at lines 1283–1289, and sets `skillDependencies.stale`. `toExitCode` returns 1 for that state at line 1307, and the CLI reports the stale file and requests `bun run generate:deps` at lines 1378–1383. The implementation's own saved cheap log also shows `contracts:verify | contracts: ok`, confirming the check actually runs.

Consequence today: an agent following the changed AREA.md is told that freshness has no check, although the configured verification already rejects stale generated producer data. The leaf replaces one false enforcement claim with another. This is a documentation correctness defect against the brief's purpose, “so it says what is true,” and the design's requirement to name what still catches the failure.

The brief's criterion 2, the locked design and plan D2/D4 repeat this incorrect premise. Route the finding through B's repair handoff to A under the locked brief/design exception. Preserve the unused-validator deletion and scan descriptions, but correct the locked premise and document `contracts:verify` as the existing freshness check. Update the affected criterion proof and report with that correction. The current C2 grep enforces the false prose literally and cannot establish factual correctness. Judge the corrected documentation against the live command and implementation rather than requiring a particular prose phrase. No product behavior or new guard is needed.

Kept trace: `check b-freshness-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/skill-deps-remnant/implementation/check-b-freshness-trace-1794602375689-3381245.log`, read back with `akrogon log`.

## Verification and scope

- C1 passes: the validator is deleted, the tracked source/reference audit finds no remaining filename or symbol reference outside issues, and hooks register explicit modules without loading this deleted file. `check b-reference-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/skill-deps-remnant/implementation/check-b-reference-audit-1794602375928-3381306.log`, read back with `akrogon log`. The implementation's planned whole-tree C1 log also passed.
- Read back the planned C1, C2 and typecheck logs. The recorded commands match plan.md, with no correction, test filtering, runner change or later code change. The initial typecheck exit 127 was missing installed dependencies and the same command passed after setup. C2's green result proves the demanded phrase exists, not that its claim is true, as F1 explains.
- The verify receipt `6be357ad-6318-4323-996b-c9b13b9c9f63` records setup 0 and cheap 0 on the reviewed head/tree. Read back `implementation/check-cheap-1794602232071-3323622.log`. No required check remains red, and the unchanged head needs no repeated suite. This green result does not resolve F1.
- Opened `docs/reference-index.md`, the skills/hooks/workflow AREA files, and the affected skill-scan documentation in `.claude/hooks/README.md`, `.claude/docs/validation.md` and `.claude/guides/creating-skills.md`. Scan wiring and regeneration command are correct. The changed freshness description is the only blocking documentation finding.
- Listed every code-formatted path named by the changed AREA.md in one command from the repository root: `check b-area-all-paths: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/skill-deps-remnant/implementation/check-b-area-all-paths-1794602394561-3381836.log`, read back with `akrogon log`. Repository and skill-relative source paths exist. Consumer output names/templates, including `pools/`, are generated artifacts rather than missing repository pointers; `@playwright/test` is a package identifier. No dead-pointer Fix.
- `Test-Change:` trailers in base..HEAD: none. Neither changed path matches `src/test-files.ts`; no existing test, assertion, fixture, configuration or recorded output changed. No new test is required for this deletion and documentation correction under the design.
- No lesson changes, reusable Nits, operator actions, covered operations, paid launches or live launches. Earlier local run logs and timing entries account for the implementation's verification. The first B path-list attempt used stdin through run-check and produced no listing; it is superseded by the complete command above and is not evidence.

## Verdict

**fix**, requesting `check.repair` for F1. B must hand the locked-premise correction to A rather than editing the design itself.

## check.repair — 2026-11-13

Read both initial reviews and the current brief, design, plan and implementation report. HEAD remains `b0d93e3bc1209a9b4f8cfe587b0f0be648462b97`, and the worktree is clean. A reported no Fixes; B's F1 is the sole outstanding Fix.

No Fix is eligible for B to repair: F1 requires correcting the locked brief/design premise and the criterion's proof command. No code or test inputs changed, so existing verification remains applicable and no checks were repeated. No commits, operator actions or live operations.

### Handed to A

- F1: Correct the brief's criterion 2 and locked design premise, then AREA.md, the affected plan proof and report, to acknowledge the existing `contracts:verify` freshness check. Exceptions: locked brief/design change and proof-command correction. The source trace and current-head verification evidence are recorded above.

Requested destination: `check.fix`.

## check.review re-check — 2026-11-13

Verdict: **ready**. F1 resolved. No new Fixes or Nits.

- Prior reviewed base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`; prior reviewed head: `b0d93e3bc1209a9b4f8cfe587b0f0be648462b97`.
- Handed-off base remains `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`; reviewed repair head: `4d3d656d0fb9497794d820f135705bb0dcf3181c`. Worktree clean.
- Computed the required range-diff after the reported refresh: original commit unchanged, only repair commit `4d3d656d0f` added. Reviewed that commit's one-line AREA.md change and the amended brief/design/plan/report. Kept evidence: `check b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/skill-deps-remnant/implementation/check-b-repair-range-1794603188542-3975600.log`, read back with `akrogon log`.
- F1: AREA.md now correctly names `contracts:verify` inside `framework:verify:cheap` as checking YAML freshness. Reopened the skills/workflow AREA pages, confirmed command wiring in package.json and the live regenerate/compare/exit-1 implementation at `contracts-verify.ts:1283–1307`. The leaf artifacts record the operator's amendment to the earlier locked premise. Validator deletion and scan descriptions remain intact.
- Accepted the recorded C2 proof correction against the amended criterion: report and plan give old/new commands, reason and equivalence evidence. Scan-membership and old-claim observations remain; the false currency assertion is replaced with the existing check's fixed command reference and its cheap-runner membership. Same boundary and runner, no skipped tests or broadened live action. The corrected command was red on the prior head (`check-c2-area-line-1794603047801-3811490.log`) and green after repair (`check-c2-area-line-1794603057204-3816456.log`); both read back through `akrogon log`. Independent source review above establishes the prose's truth.
- Read back current-head C1 and typecheck evidence: `check-c1-deps-remnant-1794603060102-3817678.log` and `check-c1-typecheck-1794603066286-3822340.log`, both exit 0. The proof runs follow the repair commit and no proof inputs changed afterward.
- Current-head verify receipt `b155f400-a8de-4669-9bd8-dc77d8650d8f` records setup 0 and cheap 0 on tree `1feea5c582a807967716c0e2430fdcf73bd61e5a`. Read back `implementation/check-cheap-1794603112406-3836553.log`, including successful `contracts:verify`. No required red or missing check; no suite rerun needed.
- Repeated the AREA.md path listing in one command from the repository root: `check b-repair-area-paths: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/skill-deps-remnant/implementation/check-b-repair-area-paths-1794603188895-3975605.log`, read back with `akrogon log`. No missing repository source pointer; consumer artifacts and package identifiers retain their previously recorded interpretation.
- `Test-Change:` trailers: none in the repair or full leaf range. No paths matched by `src/test-files.ts` changed. No tests, fixtures, runner configuration, lesson entries, grants or paid/live operations changed. No operator actions or reusable Nits remain.

Requested destination: `merge`.
