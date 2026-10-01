# Brief FIX1: repair review-B F1-F6 (Bash business gating)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/info-gathering-business-writes-u4`
Base commit: `e9aac949f` (reviewed head). Prerequisites landed: U1, U2, U3, A
repairs. This unit owns every path below.

## 1. Goal

Repair review-B findings F1-F6 per plan repair notes R1-R6 (2026-10-01), which
refine D5-D8 without changing locked decisions. B's live traces through the
registered Bash entry are the acceptance evidence to reproduce-then-close.

## 2. Numbered acceptance criteria

- AC1 (F1): `rm cwd-original.txt` with stdin cwd inside
  `.spec/shared/business/from-client` denies during a non-info phase; `cd
  .spec/shared/business/from-client && rm cd-original.txt` from the project root
  denies. Business operands resolve against the existing `effectiveCwdChain`
  (reuse it; do not reinvent cd tracking). Relative reads (`cat`) from a
  business cwd still allow.
- AC2 (F2): `rm -rf .spec/shared`, `rm -rf .spec/shared/business`, and `mv
  .spec/shared /tmp/x` deny in every phase (deletion-class ancestor-or-self of
  the business root). Non-ancestor `rm`/`mv` behavior unchanged.
- AC3 (F3): `cp -l`, `cp --link`, and bundles like `cp -fl` with a business dest
  deny in every phase including info-gathering. `cp -s` with a business dest
  denies (dest-symlink rejection locked in). A real-`cp` execution test proves a
  plain allowed copy leaves dest inode != source inode.
- AC4 (F4): `cp "-r" <from-client dir> <business dir>` denies; quoted
  `"--target-directory=<business dir>"` is honored as the option (not an
  operand); `cp` sources for a business copy must be existing ordinary files
  (directory or missing sources deny).
- AC5 (F5): `cp <outside-symlink> <business dest>` denies when the source has
  any symlink component, with cwd-aware absolutization; `cp` out of the
  business root and other reads unchanged.
- AC6 (F6): `truncate -s 0`, `touch`, `ln`, `install`, `shred`, `dd of=<business
  path>`, `sed -i`, `perl -i` with business operands deny in every phase. `dd
  if=<business path> of=/tmp/x` allows (read). `cat`/`ls`/`grep`/`git status`
  with business operands allow (reads unchanged).
- AC7: One appended Bash-entry process case proves `truncate -s 0
  <from-client file>` exits non-zero with the block code during a non-info
  phase.
- AC8: All pre-existing suites in the owned files still pass;
  `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/info-gathering-business-writes/review-B.md` (F1-F6 traces, binding evidence)
- Plan repair notes R1-R6 in `plan.md` under the same folder
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`decideBusinessSegment`,
  `businessSegments` entry loop, `effectiveCwdChain`, `resolveTokenToNormalized`,
  `simpleCommand`, `READ_ONLY_COMMANDS`)
- `.claude/hooks/validation/business-write-gate.ts` (`resolveBusinessRealPath`,
  `decideBusinessWrite`, bash operations)
- `.claude/hooks/tests/classify-spec-bash-mutation.test.ts` (extend in place)
- `.claude/hooks/tests/business-write-process.test.ts` (append one case)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- `classify-spec-bash-mutation.ts`: thread effective cwd into the business pass
  (R1, via `effectiveCwdChain(segments, cwd)` + `resolveTokenToNormalized`);
  ancestor-or-self rule for deletion-class operands (R2); cp link-mode denial +
  ordinary-file sources + quote-decoded option parsing (R3/R4, unquote tokens
  before flag checks in cp/mkdir/rm/mv parsing); external source symlink
  rejection for business copies (R5); known-mutator branch
  (truncate/touch/ln/install/shred/dd-of/sed-i/perl-i) with business-operand
  denial (R6). `cp -s` needs no new code beyond a locking test.
- `business-write-gate.ts` (extend only): helpers as needed, e.g.
  ancestor-of-root check and source-symlink check; do not alter Write/Edit or
  landed Bash decisions.
- Tests in the two owned test files. `classifySpecBashMutation(cmd, workspace,
  cwd)` already takes cwd: pass a business-dir cwd for F1 tests. Real-`cp`
  inode test executes system `cp` (child_process `spawnSync` precedent in
  `harness/run-hook.ts`).
- Consumed output: U1/U2/A adapters as landed at HEAD. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not alter Write/Edit behavior, phase resolution, or message codes (landed
  and reviewed; regressions reopen C1/C4).
- Do not default-deny unknown commands (would break reads like `git status`
  with business operands; R6 names the mutator set explicitly).
- Do not touch any other source or test file (keeps the repair pick-clean).
- Do not regenerate `checksums.json` (A does it once after the last hook edit).
- Do not edit docs (no doc is affected).
- Do not add dependencies.
- Return a mismatch with evidence instead of changing scope or an interface; the
  exception is a revised brief from A authorizing that change.
- Restated: exclusions keep the repair minimal and the diff reviewable; the only
  way past one is a revised brief from A.

## 6. Ordered steps

1. In the worktree, `bun install`, then read review-B F1-F6 and R1-R6 (all ACs).
2. Reproduce each finding first with a failing test through `classifySpecBashMutation`
   (mirror B's commands, incl. cwd/cd for F1): run red with `bun test ./<file>`.
3. Implement R1+R2 (cwd threading, ancestor rule) until their tests green.
4. Implement R3+R4 (cp link denial, quote decoding, ordinary-file sources).
5. Implement R5+R6 (source symlinks, mutator branch), plus the AC7 process case.
6. Run `bun run hooks:typecheck` and the section 7 command, then commit only this
   unit's paths.
- Advisory size: about 4 files, under 16 turns. Beyond that, return a mismatch
  with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=50a0f06451ff1bd911997083dea288ed24b83bce bun run hooks:parity && bun run contracts:verify
```

Targeted red/green loop (dev only): `bun test ./<owned-test-file>` from the worktree root.

## 8. Done-when, evidence and report

Done when AC1-AC8 hold with red/green evidence per finding, the section 7
command passes, and exactly this unit's paths are committed. Nits get no work.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
