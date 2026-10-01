# Brief U2: Bash classifier business gating + unit tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/info-gathering-business-writes-u2`
Base commit: `2cac1eedf` (U1 predicate + Write/Edit adapter + A consumer repair).
Prerequisite landed: U1. This unit owns every path below.

## 1. Goal

Implement plan D1 (Bash side), D5, D6, D7, D8, D9 for Bash: literal `cp` and
`mkdir -p` allowlisted, every other business-root Bash write denied. Proves done
criteria C2 and C3 (Bash side).

## 2. Numbered acceptance criteria

- AC1: During resolved `info-gathering`, literal `cp <from-client file>
  <business media/photos dest>` is allowed; the fixture then performs the copy
  and asserts the original is byte-identical.
- AC2: `mkdir -p` with explicit directory operands outside `from-client/` is
  allowed during info-gathering and project-init; into `from-client/` denied;
  outside those phases denied. Bare `mkdir` and flags other than `-p`/`--parents`
  are denied (fail closed).
- AC3: Denied in every phase when touching the business root: `cp -r`/`-R`/`-a`,
  globs, `mv` (destination and source), `rm`, `>`/`>>`, `tee`, compound commands
  (`;`/`&&`/`|`) and command substitution. Every Bash write into the business root
  is denied outside info-gathering except `mkdir -p` during project-init.
- AC4: `cp` into a directory is judged per resulting destination file (directory
  joined with each source basename), including the `--target-directory` form; one
  bad destination denies the command.
- AC5: `cp` is denied during resolved `project-init`.
- AC6: Symlink alias inside the root, into `from-client/`, outside the root,
  relative-path spellings and the `.spec/shared/business-x/` lookalike are denied
  on the Bash path, for sources and targets.
- AC7: Business Bash denials carry code `user-phase-write` (extend the
  `SpecBashMutationResult` code union) with a message naming the resolved phase
  (or unavailable reason) and stating writes open only during info-gathering.
- AC8: All pre-existing classifier tests still pass; `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/info-gathering-business-writes/plan.md` (D5-D9 binding)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`copyMoveTargets`
  ~:587-598 returns only the final operand; `decideTarget` ~:1026-1033;
  `mutationTargets`; `TARGETED_WRITE_COMMANDS`)
- `.claude/hooks/validation/business-write-gate.ts` (U1 landed: `resolveBusinessRealPath`,
  `resolveBusinessPhasePermission`, `decideBusinessWrite`; statuses
  outside-root/inside-root/inside-from-client/rejected)
- `.claude/hooks/tests/classify-spec-bash-mutation.test.ts` (extend in place)
- `.claude/hooks/tests/user-phase-gate.test.ts` (temp-root + real-blueprint fixture
  pattern; live indices: project-init 0, info-gathering 1, information-architecture 2,
  deployment-intake 26, seo-audit-offer 44; assert resolved names, not indices)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` (verify only: routes through
  the classifier and emits code + message generically)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- `business-write-gate.ts` (extend only): widen `DecideBusinessWriteInput.operation`
  with Bash operations (e.g. `bash-cp`, `bash-mkdir`, `bash-write`, `bash-delete`)
  and decide them in `decideBusinessWrite`: `bash-cp` allows inside-root only in
  info-gathering; `bash-mkdir` allows inside-root in info-gathering and
  project-init; `bash-write`/`bash-delete` always deny; `rejected` and
  inside-from-client targets always deny; invalid selection keeps
  `extension-selection-invalid`. Do not alter Write/Edit behavior.
- `classify-spec-bash-mutation.ts`: business gating inside target resolution plus
  new `mkdir` operand handling and new `rm` / `mv`-source deletion targets (the
  classifier currently emits no target for them). `cp` derives each resulting
  destination file; `cp` sources are checked only for containment and symlinks via
  `resolveBusinessRealPath` (ordinary `from-client/` files allowed as sources;
  `rejected` sources deny). Feed raw tokens to the realpath helper so `..` and
  lookalike rejection applies. Run segment-wide checks before any command-word
  branch. Keep `classifySpecBashMutation(command, workspace, cwd)` signature.
- `classify-spec-bash-mutation.test.ts`: Bash matrix incl. byte-identical `cp`
  fixture, per-destination directory judgment, invalid-selection and resolved-null
  cases.
- Consumed output: U1's `resolveBusinessRealPath` / `resolveBusinessPhasePermission`
  (statuses and messages as landed). No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not alter Write/Edit behavior in the gate or validator (U1 owns it; a
  regression there breaks the landed matrix).
- Do not change `index.ts`, `validate-orchestrator-work.ts` or the Bash pretool
  entry (no change needed; entry already routes through the classifier).
- Do not add process tests (U3 owns the new file).
- Do not regenerate `checksums.json` (A does it once after the last hook edit).
- Do not edit docs (plan checklist 12: no doc is affected).
- Do not add dependencies.
- Return a mismatch with evidence instead of changing scope or an interface; the
  exception is a revised brief from A authorizing that change.
- Restated: exclusions keep waves pick-clean and the diff minimal; the only way
  past one is a revised brief from A.

## 6. Ordered steps

1. In the worktree, `bun install`, then read the plan decisions and the owned files (all ACs).
2. Derive the Bash matrix tests first (AC1-AC6): run them red with
   `bun test ./<file>`, then extend the gate and classifier until green.
3. Verify the pretool entry emits the extended `user-phase-write` code path
   without modification (AC7) and run the full classifier suite (AC8).
4. Run `bun run hooks:typecheck` and the section 7 command, then commit only this
   unit's paths.
- Advisory size: about 3 files, under 14 turns. Beyond that, return a mismatch
  with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=50a0f06451ff1bd911997083dea288ed24b83bce bun run hooks:parity && bun run contracts:verify
```

Targeted red/green loop (dev only): `bun test ./<owned-test-file>` from the worktree root.

## 8. Done-when, evidence and report

Done when AC1-AC8 hold with red/green evidence, the section 7 command passes, and
exactly this unit's paths are committed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
