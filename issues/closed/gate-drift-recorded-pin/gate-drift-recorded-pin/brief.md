# Brief: gate-drift-recorded-pin

## What

In `.claude/hooks/tests/internal-gate-function.test.ts`, the gate-text drift lane stops comparing the live gate file's sha256 with the recording's `meta.gate_text_sha256`. It keeps the check that `meta.gate_file` exists; `metaErrors` keeps the `gate_text_sha256` format check; the static-fixture and recording-replay lanes are unchanged; recordings and metas are not edited.

## Why

Any byte edit to `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` or `pre-page-gate.md` turns `hooks:verify` red until a paid live re-record (Tamdoma/tamdoma-framework#751), although the replay lane never reads gate text: it runs today's verifiers on the recorded project. The framework's rule from #734 is that recorded-session tests check a recording against what it was recorded with, not the live file.

## Done-criteria

1. A wording edit to a gate file no longer fails the internal gate function checks: with a one-byte edit to `fidelity-gate.md`, and separately to `pre-page-gate.md`, the checks fail at base on the gate-text hash and pass at head. Proof: `bun test ./.claude/hooks/tests/internal-gate-function.test.ts` with each edit applied in a disposable copy at base and head through `akrogon run-check`; never a committed or uncommitted edit in the leaf worktree.
2. A missing gate file still fails the checks, naming that gate file. Proof: the same test with the gate file absent in a disposable copy, through `akrogon run-check`.
3. A recording whose replay exits differently from `meta.replay.expect_exit` still fails the checks, and separately a recording whose output lacks `expect_marker` still fails them. Proof: the same test on a disposable copy of the recordings per case, through `akrogon run-check`; committed recordings and metas are unchanged. (A,B,D)
4. The drift case's name and the file's header comment state what the drift lane now checks; nothing else references the old name "gate text matches the recorded hash". (D)
