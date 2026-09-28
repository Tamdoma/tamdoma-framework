# Implementation report: dispatch-scratch

Base: `240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6`
Head: `fce240493b14d928f58399441ce0e3964cd82fa1`
Branch: `dispatch-scratch`
Mode: delegated, 4 sequential workers (brief-1..4), B ran checksums, full suite, commit.

## Changed files and reasons

- `.claude/hooks/validation/validate-fork-scratch.ts` (new): `validateForkScratch(filePath, caller)` blocks a fork Write/Edit under `scratchpad_dir` but outside `<scratchpad_dir>/<agent_id>/`. Realpath base with lexical fallback, ancestor-walk plus realpath target, trailing-separator inside test. Block message names the writing fork's own dir and says to write scratch there, with `emit('BLOCK','fork-scratch',...)`. Module doc states the scope: same-session forks only; cross-session takeover window and Bash writes not covered; every subagent covered; parent-named shared outputs and cross-subagent scratch edits refused by design.
- `.claude/hooks/validation/validate-orchestrator-work.ts`: `WriteCaller` gains `scratchpadDir?`/`cwd?`; default caller extended. No other logic change.
- `.claude/hooks/index.ts`: imports the rule, fills caller fields from stdin (`raw.scratchpad_dir` string-guarded, `data.cwd`), calls the rule first in `preWriteValidation` with push-only-on-block. No Edit-specific branch; both tools route through the one call.
- `.claude/hooks/tests/fork-scratch.test.ts` (new): replay R6, six criterion-grouped tests through spawned `index.ts` on an mkdtemp temp repo.
- `.claude/hooks/tests/fixtures/window-caller-identity/worker-edit.json` (new): genuine fork Edit capture (see provenance).
- `.claude/hooks/checksums.json`: regenerated last (twice: after units, again after the unit-4 repair).

No agent or human docs affected. `.claude/hooks/AREA.md` unchanged and still accurate.

## Worker returns (folded)

- Unit 1 (capture): genuine capture, not the fallback. Interactive `claude --dangerously-skip-permissions` session in a mkdtemp dir with `TAMDOMA_CAPTURE_HOOK_STDIN=1`; one general-purpose fork did one Edit; hook wrote `.temp/hook-capture/pretool-write-<tool_use_id>.json`, copied verbatim to the fixture; temp dirs removed. Claude Code version `2.1.280`. Field-set comparison vs `worker-interactive.json`: identical 13 top-level keys, zero differing keys. Fixture carries `agent_id` and `scratchpad_dir`, `tool_name` Edit, `tool_input` `{file_path, old_string, new_string, replace_all:false}` kept verbatim. Existing fixtures byte-identical.
- Unit 2 (rule+wiring): temp smoke script red first (`Cannot find module`), then 37/37 green across block/allow matrix, path shapes, ancestor walk, lexical fallback, ordering, and spawned Write+Edit entries; script deleted. Typecheck clean.
- Unit 3 (R6): 6 pass, 59 assertions. Sibling forks are recorded payloads with only `agent_id`/`agent_type` replaced (comment in file). Harness rebases `TAMDOMA_TEST_SPEC_ROOT` to the temp `.spec` so the spawned hook initializes there. Sensitivity: stash wiring files -> red on block cases; pop -> green; tree restored.
- Unit 4 (repair): the first full suite failed `pre-write pipeline preserves orchestrator-work gate precedence` because the rule pushed allowed entries into `results`. Fix: push fork-scratch only when blocked, matching the neighbor gate. Both test files pass unmodified.

## Commands run with pasted results

From B after the final repair (worktree root):

- `bun run hooks:typecheck` -> `$ tsc --noEmit -p tsconfig.hooks.json`, exit 0.
- `bun run hooks:verify` -> full chain green, exit 0 (tail: context-loading PASS, mojibake PASS, image-prop-wiring PASS).
- `bun run hooks:selftest` -> `1740 pass, 0 fail, Ran 1740 tests across 113 files. [55.96s]`.
- `bun run contracts:verify` -> `contracts: ok`, exit 0; only pre-existing `contracts: warn` lines on `test-audit-backlink-portfolio` malformed `outputs_written` entries.
- `bun run hooks:parity` -> 17 pass, 0 fail (worker runs and inside verify).
- `bun test ./.claude/hooks/tests/fork-scratch.test.ts` -> 6 pass (ac1 four-fork survival with own SHA-256 hashes; ac2 Write+Edit block/allow across absolute, relative, `..`, symlink, prefix-sibling; ac3 `ownDir=` names writer dir; ac4 shared-path Write and sibling Edit blocked; ac5 main allowed, fork repo-path passes; ac6 Bash gap named).
- `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` -> 39 pass, 0 fail.

Artifact paths: briefs and this report under `issues/open/phase-completion/dispatch-scratch/implementation/` in the registered checkout (`framework`); code only on branch `dispatch-scratch` in the worktree. No files under `issues/` on the branch.

## Known limitations

- Bash writes under `scratchpad_dir` are not intercepted; the ac6 test asserts the gap by direct `sh -c` write. Stated in the module doc, the test, and here.
- A fork of a session that lost the lease can write into the new owner's scratch during the takeover window. Stated, not fixed.
- Parent-named shared scratch outputs and a later subagent editing an earlier subagent's scratch file are blocked by design; shared deliverables go outside scratch or main copies between private dirs.
- `realpathSync` failure of any kind falls back to lexical resolve, not only ENOENT (no-throw posture).
- The R6 `ownDir=` assertion compares against `realpathSync(SCRATCH)` because the rule canonicalizes the scratch root.
- Capture `tool_input.file_path` and `cwd` are stale capture-time paths; replay uses shapes, not live paths (same as the existing fixtures).
- `contracts:verify` warnings on `test-audit-backlink-portfolio` are pre-existing and unrelated.

## Unverified criteria

None. AC1-AC6 all verified: rule matrix green, R6 six groups green through the real entry, typecheck and full verify green.
