# Brief FIX2: install/ln destination-role gating (review-B F7)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/info-gathering-business-writes-u5`
Base commit: `85a9898dd` (round-1 repair head). Prerequisites landed: U1, U2,
U3, A repairs, FIX1. This unit owns every path below.

## 1. Goal

Repair review-B F7 per plan repair note R7 (2026-10-01 round 2): the `install`
branch gates all operands as mutation targets, blocking source-only business
reads with external dests. Give `install` and `ln` (identical flaw, same repair
diff) destination-role parsing. B's F7 trace is the acceptance evidence to
reproduce-then-close.

## 2. Numbered acceptance criteria

- AC1: `install -m 644 .spec/shared/business/from-client/original.txt
  website/public/original.txt` allows during info-gathering AND during a
  non-info phase (pure business read plus external write).
- AC2: `install` with any business mutation dest denies in every phase
  including info-gathering: plain file dest, multi-source into a business
  directory, `--target-directory`/short `-t` business dir, `-d` business dir,
  and single-operand form with a business path.
- AC3: `ln -s <business file> /tmp/l` and `ln <business file> /tmp/l` allow
  every phase; `ln /tmp/a <business dest>`, `ln -s /tmp/a <business dest>`,
  `ln <from-client file> <business media dest>` (hard-link analog), and
  single-operand `ln x` with effective cwd inside business deny every phase.
- AC4: All pre-existing tests in the owned file still pass;
  `bun run hooks:typecheck` passes. `mv` sources, touch/truncate/shred/sed-i/
  perl-i/dd-of behavior unchanged.
- AC5: Section 7 command passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/info-gathering-business-writes/review-B.md` (F7 trace, binding)
- Plan repair notes R6/R7 in `plan.md` under the same folder
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`parseInstallTargets`,
  `parseLnTargets`, install/ln business branches, `cpBusinessDests` per-dest
  expansion pattern to copy, `effectiveCwdChain`, `businessTokenToGatePath`)
- `.claude/hooks/tests/classify-spec-bash-mutation.test.ts` (extend in place)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- `classify-spec-bash-mutation.ts`: install dest derivation (last operand;
  `--target-directory`/short-`-t` expansion over sources; existing-directory
  dest expansion like `cpBusinessDests`, cwd-aware; `-d` mode treats every
  operand as a dest) gating dests with `bash-write` (deny every phase; install
  is not in the cp/mkdir allowlist); ln dest derivation (last operand, `-t`
  expansion, single-operand dest as effective-cwd/basename of the source)
  gating dests with `bash-write`. Sources are never gated in either branch.
  Redirection handling in both branches stays as-is.
- `classify-spec-bash-mutation.test.ts`: F7 regression tests mirroring B's
  commands plus the AC2/AC3 matrices, red first.
- `businessGateDeny(path, 'bash-write')` denies any business path every phase;
  `businessTokenToGatePath(token, cwd)` / `businessFirstRelatedCwd` resolve
  cwd-relative spellings.
- Consumed output: FIX1 adapters as landed at HEAD. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not alter Write/Edit behavior, phase resolution, message codes, `mv`
  source gating, or any other mutator branch (landed and reviewed; regressions
  reopen earlier findings).
- Do not touch any other source or test file (keeps the repair pick-clean).
- Do not regenerate `checksums.json` (A does it once after the last hook edit).
- Do not edit docs (no doc is affected).
- Do not add dependencies.
- Return a mismatch with evidence instead of changing scope or an interface; the
  exception is a revised brief from A authorizing that change.
- Restated: exclusions keep the repair minimal and the diff reviewable; the only
  way past one is a revised brief from A.

## 6. Ordered steps

1. In the worktree, `bun install`, then read review-B F7 and R7 (all ACs).
2. Reproduce F7 plus the ln analog with failing tests: run red with
   `bun test ./<file>`.
3. Implement install dest derivation until AC1/AC2 green; then ln until AC3 green.
4. Run the full owned suite (AC4), `bun run hooks:typecheck`, and the section 7
   command, then commit only this unit's paths.
- Advisory size: about 2 files, under 10 turns. Beyond that, return a mismatch
  with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=50a0f06451ff1bd911997083dea288ed24b83bce bun run hooks:parity && bun run contracts:verify
```

Targeted red/green loop (dev only): `bun test ./<owned-test-file>` from the worktree root.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with red/green evidence, the section 7 command passes,
and exactly this unit's paths are committed. Nits get no work.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
