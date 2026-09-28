# Brief 7: replays, capture run, checksums

## 1. Goal

Prove the leaf through the real entry points. Plan D16 (replays plus capture), acceptance criteria 14-15, checklist 17-18.

## 2. Numbered acceptance criteria

1. New replay tests in `.claude/hooks/tests/phase-advance-replays.test.ts` (or one focused file per group if a single file exceeds sane size) drive the real hook entry points, `advance-phase.ts`, and `enter-blueprint.ts` on temp repos via the `subagent-stop-completion.test.ts:9-22` harness (`mkdtempSync`, `CLAUDE_PROJECT_DIR`, `setTestSpecRoot`): R1 stale, R2 partial, R3 retry, R4 single versus parallel, restart trio, the 11 close refusals, registry trio, gates trio, effort pair, races, selection plus edits, cohort pair, bind trio, and the bindings plus entry-phases group.
2. Capture: probe auth with a trivial `claude --print` prompt; on success run one forked handoff Skill and one main-session Edit of state.md under `TAMDOMA_CAPTURE_HOOK_STDIN=1`, record `claude --version` plus per-fixture field-set match, replace drifted fixtures, add the captured Edit as `window-caller-identity/main-edit.json`. On auth failure return a mismatch naming the operator login action instead of inventing payloads.
3. `checksums.json` surgical update for touched hook entries only, as the last hook-tree write, via the exported `generateChecksum`.
4. Every replay asserts through observable state (counter, gate, cohort, Git signals, record fields, exit codes, refusal strings), not wording except literal commands, numbers, and fixed references.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/tests/subagent-stop-completion.test.ts` (harness near :9)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/tests/fixtures/subagent-stop-completion/` and `fixtures/window-caller-identity/` (recorded payloads)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/posttool/dispatch-costs.ts` (`captureHookStdin`)
- Brief-5 return for exact CLI usage lines; brief-2/3/4 returns for exported names.
- Copy pattern: `subagent-stop-completion.test.ts` temp-repo plus `setTestSpecRoot` isolation.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New test file(s) under `.claude/hooks/tests/`; fixture replacements only when the capture proves drift; new `main-edit.json`.
- Real entry points: hook modules in-process or `harness/run-hook.ts` inside the sandbox (never spawn hooks against the checkout cwd); CLIs via `bun` on the temp repo with its spec root.
- Refusal strings: "this phase advances from its completion", `BLUEPRINT_BINDING_INVALID`, `ENTRY_PHASE_NOT_DECLARED`, just-left no-op line, current-phase naming, per-signal pending names.
- Checksums: exported `generateChecksum`, touched entries only.

## 5. Do-not, reasons and exceptions

- Do not change product code to fit the tests; a product defect returns a mismatch with the failing output. Exception: revised brief.
- Do not invent payloads or skip the capture probe; recorded-host proof is locked (Q30). Exception: auth failure returns a mismatch, never fabricated fixtures.
- Do not run tests against the live worktree checkout or real `.spec/`; temp repos plus sandbox only. Exception: none.
- Do not run the full suite; section 7 only (B runs `hooks:verify` after). Exception: none.
- Reasons restated: tests prove product behavior, host payloads are the locked proof, live-tree runs destroy state, and the full suite belongs to B. Exceptions restated: revised brief authorizes change; auth failure or product defect returns a mismatch.

## 6. Ordered steps

1. Capture probe plus fixture audit (criterion 2): version, probe, captures, per-fixture match table; replace only on proven drift.
2. Replays R1-R4 plus restart (criterion 1): stale, partial, retry, multiplicity, missing-time plus re-selection plus entry-tick.
3. Refusals plus registry plus gates plus effort plus races (criterion 1): the 11 refusals, registry trio, gates trio, effort pair, dual-closer plus approval race.
4. Selection plus cohort plus bind plus bindings (criteria 1, 4): entry flows, slot advance, bind trio, `--bind` plus `--at` group.
5. Checksums surgical last (criterion 3), then section 7.
- Advisory size: about 2 files and under 16 turns; cases are data-driven blocks, not one file per case.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted replay runs use `./`-prefixed paths, e.g. `bun test ./claude/hooks/tests/phase-advance-replays.test.ts` (the `./` prefix is required for `bun test` path filters).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the capture table (version, per-fixture match, replaced files, `main-edit.json` path) is pasted, replay command outputs are pasted, checksums diff stat is pasted, and section 7 output is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
