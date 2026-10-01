# Plan: info-gathering-business-writes

Direct synthesis (debate: no). Sources: brief.md, design.md, live tree at 50a0f0645.

Precondition verified: `strategy-output-relocation`, `media-manifest-relocation`,
`team-data-relocation` are all ancestors of this worktree HEAD. No producer writes
the business root, so deny-by-default is safe.

No credential is named by the design. No env check applies.

## Decisions

- D1: One shared predicate module (e.g. `.claude/hooks/validation/business-write-gate.ts`)
  owns phase, path and operation permission. Both adapters call it. No phase logic
  is duplicated in either adapter.
- D2: Phase is matched by resolved phase name (`info-gathering`, `project-init`),
  never by index. A state/index name mismatch resolves to null and denies.
- D3: Every non-info-gathering resolution denies: other user phases, system phases
  other than project-init, skill phases, `mode: single`, missing state,
  unparseable state (`unreadable-blueprint`), invalid selection, and resolved-null
  (no current phase). Invalid selection keeps the `extension-selection-invalid`
  code; all other denials use `user-phase-write`.
- D4: The Write/Edit adapter receives the real tool name (Write or Edit), whether
  the target exists, and the proposed content. Project-init blank rule: Write +
  missing target + empty/whitespace-only content is allowed; populated new files,
  overwrites and every Edit are denied.
- D5: `from-client/` is never a write, delete or rename target in any phase.
  `cp` sources under `from-client/` must be explicit ordinary files (symlinks rejected).
- D6: During info-gathering only, Bash allows literal `cp` with explicit file
  operands (no `-r`/`-R`/`-a`, no globs, no substitution) from any source passing
  D8, plus `mkdir` with only `-p`/`--parents` flags and explicit directory operands
  outside `from-client/`. `cp` into a directory is judged per resulting destination
  file (directory joined with each source basename), including the
  `--target-directory` form. `cp` is denied during project-init.
- D7: `mkdir -p` outside `from-client/` is allowed during project-init as well as
  info-gathering. Every other Bash write into the business root is denied in every
  phase: redirection, `tee`, `mv` (destination and source), `rm`, recursive copy,
  globs, compound commands and command substitution. `rm`/`mv`-source deletion
  needs new coverage because the classifier currently emits no target for them.
- D8: One shared real-path rule for both adapters. Resolve existing targets with
  realpath; for missing targets resolve the nearest existing parent. Reject on any
  symlink component in the source, target or parent chain, including aliases that
  stay inside the business root. Reject `.spec/shared/business-x/` style prefix
  lookalikes with a strict root-boundary match. Normalize (`..`, separators) before
  every boundary check. Phase permission never bypasses path protection.
- D9: Block messages keep the `[tamdoma][BLOCK][user-phase-write]` code, name the
  resolved phase (or the unavailable reason), and state that business writes open
  only during info-gathering (plus the blank-template project-init exception).
- D10: `getCurrentPhaseActor()` is used read-only. The orchestrator-owned early
  allow in validate-orchestrator-work stays uncovered for the business root.
- D11: Test placement: Write/Edit matrix unit tests update
  `user-phase-gate.test.ts` (old allows at :194-218 replaced case by case) and the
  business case in `validate-orchestrator-work.test.ts`; Bash matrix unit tests
  extend `classify-spec-bash-mutation.test.ts`; one new process test file under
  `.claude/hooks/tests/` covers both registered entries
  (`.claude/hooks/index.ts` for Write/Edit,
  `.claude/hooks/pretool/pretool-bash-astro-init.ts` for Bash) with temp project
  roots and real PreToolUse stdin JSON.
- D12: `checksums.json` is regenerated after the last hook-tree edit, covering only
  this leaf's touched files.

Concrete scenario: during resolved `info-gathering`, Write to
`.spec/shared/business/brand/voice.md` and
`cp .spec/shared/business/from-client/logo.png .spec/shared/business/media/photos/logo.png`
are allowed with the original byte-identical; the same commands in `wireframing`,
any write into `from-client/`, and `cp -r` are denied.

Open limitation: realpath checks are point-in-time. A filesystem race replacing a
checked path between the hook verdict and tool execution is out of scope.

## Read-first paths

- `docs/reference-index.md`
- `.claude/hooks/AREA.md`
- `.claude/hooks/validation/validate-orchestrator-work.ts` (business gate)
- `.claude/hooks/index.ts` (preWriteValidation, Write/Edit entry)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (Bash entry logic)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` (registered Bash entry, verify only)
- `.claude/hooks/infrastructure/phase-actor.ts` (read-only phase resolution)
- `.claude/hooks/infrastructure/paths.ts` (businessDir, normalizeRepoRelative)
- `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/harness/run-hook.ts`
- `.claude/workspaces/website/blueprints/local-business-website.md` (phase names; indices: project-init 0, info-gathering 1, information-architecture 2, deployment-intake 27, seo-audit-offer 45)
- `.claude/hooks/tests/user-phase-gate.test.ts`, `.claude/hooks/tests/validate-orchestrator-work.test.ts`, `.claude/hooks/tests/classify-spec-bash-mutation.test.ts`
- Learnings to heed: unresolved-`..` boundary bypass (2026-09-19 guard-regex),
  special-cased segments skipping shared checks (2026-09-18), `bun test` needs
  `./` path prefix (2026-09-13), shared-process ordering with `--isolate` selftest
  authoritative (2026-09-26), checksums regenerated after the last edit
  (2026-09-13) and surgically on a drifted base (2026-09-26).

## Needed interfaces

- `getCurrentPhaseActor(): PhaseActorResolution` (read-only; handles
  `unavailable` reasons `missing-state`, `non-blueprint-mode`,
  `unreadable-blueprint`, plus `invalid-selection` and resolved-null).
- `businessDir()`, `normalizeRepoRelative()` for the business root and comparisons.
- Extended `validateOrchestratorWork` input: real tool name (`Write`|`Edit`),
  target existence, proposed content (exact shape is the implementer's choice;
  keep existing callers compiling).
- `classifySpecBashMutation(command, workspace, cwd)` keeps its signature; business
  gating happens inside target resolution plus new `mkdir`/`rm` handling.
- `createTempProjectRoot()` + `runCliHook()` for process tests.
- `fs.realpathSync` / `fs.existsSync` / `fs.lstatSync` for the D8 rule.

## Ordered checklist

1. New shared predicate module with the D1/D2/D3/D5/D8 decision plus a realpath
   helper (criterion 1, 3).
2. `validate-orchestrator-work.ts`: rewire `resolveBusinessPathAccess` /
   `applyBusinessPathAccess` to the predicate; accept operation, existence and
   content; D4 project-init blank rule; D9 message (criterion 1).
3. `index.ts`: pass the real operation, target existence and proposed content into
   the business decision (criterion 1, 4).
4. `classify-spec-bash-mutation.ts`: business gating for `cp` (D6 per-destination),
   `mkdir` (D6/D7), `rm` and `mv`-source (D7), with D5/D8 checks on sources and
   targets (criterion 2, 3).
5. `pretool-bash-astro-init.ts`: no change; verify it still routes through the
   classifier (criterion 4).
6. `user-phase-gate.test.ts`: replace old allows case by case with the full
   Write/Edit matrix incl. name-not-index check (criterion 1, 5).
7. `validate-orchestrator-work.test.ts`: update the business case to the new matrix
   (criterion 1).
8. `classify-spec-bash-mutation.test.ts`: Bash matrix incl. byte-identical `cp`
   fixture and per-destination directory judgment (criterion 2).
9. Symlink/relative/lookalike cases in both adapter suites (criterion 3).
10. New process test file: Write/Edit via `index.ts` and `cp`/`mkdir -p` via the
    Bash entry, allow during info-gathering and deny in a later phase with block
    code and message, plus the project-init accept/deny set (criterion 4).
11. Regenerate `checksums.json` entries for touched hook files last (criterion 5).
12. No agent or human doc describes the old matrix (only `.claude/docs/validation.md:67`
    names the denial in passing and stays accurate), so no doc is affected.

## Verification

- C1 Write/Edit matrix: `bun test ./.claude/hooks/tests/user-phase-gate.test.ts`
  plus `bun test ./.claude/hooks/tests/validate-orchestrator-work.test.ts`.
  Catches inverted or missing phase/operation denials. Size: seconds. Rerun on any
  hook or validation edit.
- C2 Bash matrix: `bun test ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts`.
  Catches allowed destructive or recursive business-root writes. Size: seconds.
  Rerun on any classifier or predicate edit.
- C3 Symlink/lookalike both adapters: the suites in C1 and C2. Catches alias and
  spelling bypasses of the business root and `from-client/`. Size: seconds. Rerun
  on any path-handling edit.
- C4 Process wiring: `bun test ./.claude/hooks/tests/<new-process-file>.test.ts`.
  Catches entrypoint dispatch or stdin-plumbing gaps the unit suites cannot see.
  Size: about a minute (spawns hook children). Rerun on any entry or adapter edit.
- C5 Old assertions plus gates: `bun run hooks:selftest` (catches suite-wide
  regressions incl. stale allows; size: minutes) and `bun run hooks:parity`
  (catches enforcement drift; size: about a minute). Rerun both before finishing.
  Also `bun run hooks:typecheck` (size: seconds) after any hook edit.

Not a slow-run leaf. No restart boundaries needed.

## Repair notes (check.fix round 1, 2026-10-01)

Review B recorded six blocking findings (review-B.md F1-F6), all Bash-side,
all traced live through the registered Bash entry. Each refines a locked
decision without changing it:

- R1 (F1, refines D8): business operands resolve against the effective command
  cwd, reusing the classifier's existing `effectiveCwdChain` (preceding `cd`
  included) before permission and compound checks. Relative `rm` from inside
  the business tree and `cd <business-dir> && rm <file>` must deny.
- R2 (F2, refines D5/D7): deletion-class operands (`rm`, `mv` sources, `shred`)
  that are an ancestor-or-self of the business root deny. `rm -rf .spec/shared`
  must deny; non-ancestor behavior unchanged.
- R3 (F3, refines D6): `cp` link modes (`-l`/`--link`, short bundles containing
  lowercase `l`) deny at parse time; a hard-linked dest would let later allowed
  writes mutate from-client originals. `-s`/`--symbolic-link` dests are already
  caught by dest-symlink rejection; lock that in with a test. Allowed copy modes
  must leave independent files (prove with a real-`cp` inode test, not
  `fs.copyFileSync`).
- R4 (F4, refines D6): option parsing decodes one shell-quote layer before flag
  checks (`cp "-r" ...` denies, quoted `--target-directory=` included), and
  `cp` sources for a business copy must be existing ordinary files (directories
  and missing paths deny; shell would fail them anyway).
- R5 (F5, refines D8): `cp` sources with symlink components deny even when
  wholly outside the business tree only when the copy targets the business
  root; non-business reads are unchanged.
- R6 (F6, refines D7): known content-mutating commands deny with business
  operands in every phase: `truncate`, `touch`, `ln`, `install`, `shred`, `dd`
  (`of=` values only, so `dd` reads stay allowed), `sed -i`, `perl -i`.
  Read-only commands (`READ_ONLY_COMMANDS`) and unknown commands without
  mutator evidence keep current behavior, so business reads and flows like
  `git status` are unchanged. chmod-family metadata-only commands stay out of
  scope as residual.

## Repair notes (check.fix round 2, 2026-10-01)

Review B re-check confirmed F1-F6 fixed and recorded one new finding (F7) in
the repair diff: the `install` branch gates all operands, so
`install -m 644 <from-client file> website/public/y` (a business read plus an
external write) blocks. This refines R6 without changing locked decisions:

- R7 (F7, refines R6/D7): `install` gates only actual mutation destinations:
  last operand, `--target-directory`/short-`-t` expansion, directory-operand
  expansion, and every operand in `-d` mode. Business dests deny in every
  phase (`install` is not in the cp/mkdir allowlist); all-external dests
  allow every phase (source-only business reads). The `ln` branch has the
  identical read-source flaw in the same repair diff and gets the same
  treatment: gate dests only (last operand, `-t` expansion, single-operand
  dest derived as effective-cwd/basename), deny business dests every phase
  (covers the F3 hard-link analog `ln <from-client> <media>`), allow external
  dests. `mv` sources stay gated (rename-away is deletion-class); single-role
  commands (touch/truncate/shred/sed-i/perl-i/dd-of) unchanged.

## Repair notes (check.fix round 3, 2026-10-01)

Review B re-check confirmed F7 fixed and recorded one new finding (F8) in the
repair diff: destination-only `ln` gating permits outbound hard links
(`ln <from-client file> website/public/y`), and a later plain `cp` over the
external path then mutates the client original undetectably (same inode; the
symlink/realpath rule cannot see hard-link aliases). This refines R7 without
changing locked decisions:

- R8 (F8, refines R7/D5): `ln` without `-s`/`--symbolic-link` (hard-link mode)
  denies when any source is business-related (inside root, from-client, or
  rejected spelling), in every phase including info-gathering; sources cover
  normal operands-all-but-last, `-t` operands, and the single-operand form.
  `ln -s` sources stay ungated reads (later writes through the external
  symlink still resolve as business paths and are caught). Business dests
  keep denying every phase in both modes.
