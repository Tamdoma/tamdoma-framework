# Slot B review

- Base `af547cd217b2434401e6f971076ea2a5c3ac2e14`
- Reviewed head `b361cb7adb56d2958e60ba4941354e3959d3262f`
- Verdict `fix`

## Fixes

**F1. Containment uses case-insensitive string comparisons on a case-sensitive filesystem.** `underDir` lowercases both operands in `.claude/hooks/pretool/pretool-read.ts:72`. The same comparison judges the lexical path and the canonical result at lines 169–175. The shipped PreToolUse matcher passes worker-supplied `Read.file_path`, `Grep.path` and `Glob.path` to this calculation. This worktree is on Linux Btrfs, where distinct sibling directory names can differ only by case. The comparison treats those distinct directories as equivalent, so a worker's file-tool call can be allowed to reach another repo. The same comparison also widens the lexical `.claude` and `node_modules` exceptions. This breaks criterion 1 and D3. Make containment respect the filesystem's directory identity and verify the boundary on a case-sensitive filesystem. [Claude Code tool input reference](https://code.claude.com/docs/en/agent-sdk/typescript#tool-input-schemas)

**F2. The external spec-root case runs as an unbound caller.** `.claude/hooks/tests/worker-read-scope.test.ts:67` writes the only dispatch fixture below `<project>/.spec`. The assertion at line 255 changes `TAMDOMA_TEST_SPEC_ROOT` to `specOut`. The lookup follows that override through `getStatePath` (`.claude/hooks/infrastructure/hook-state-core.ts:738`), `specPath` and `workspaceSpecDir` (`.claude/hooks/infrastructure/paths.ts:68` and `:204`). The state file is absent at that location, so the hook skips scope enforcement and allows the call regardless of the mapping. Criterion 2 explicitly requires the bound case. Seed the dispatch under the selected spec root and show that breaking the external mapping makes the allow assertion fail.

**F3. The scratch allowance has no independent proof.** The payload sets `scratchpad_dir` to a child of the transcript-derived session directory (`.claude/hooks/tests/worker-read-scope.test.ts:142`), and the assertion at line 259 reads from that same tree. `scopeAllows` already accepts it through the transcript allowance at `.claude/hooks/pretool/pretool-read.ts:159`, so removing the scratch branch leaves the assertion green. Criterion 2 and D3 require the scratch allowance. Exercise a scratch folder outside the other allowed paths and show the assertion fails with the scratch branch removed.

## Verification

- Read back the planned scope, wiring, and regression logs on the reviewed head. `implementation/check-c1-scope-refuse-1795478212986-655263.log` reports 9 passes, `implementation/check-c1-wiring-1795478216685-684073.log` reports 8 passes, and `implementation/check-c3-regress-1795478222285-690941.log` reports green business-read-guard, write-lane-reachability (including stdin `42`), and pretool-agent suites. The corresponding planning logs for scope and wiring (`implementation/check-c1-scope-refuse-1795477984862-3920598.log` and `implementation/check-c1-wiring-1795477988462-3942438.log`) report 7 and 1 failing cases before the product change. The broad condition breaks stop at the first assertion in the grouped allow case and do not resolve F2 or F3. Neither committed test changed after the kept head runs.
- `akrogon verify` receipt `658391b4-eee8-4f82-a427-274e472264a6` is green for the exact reviewed head. The configured cheap command in `package.json:192` does not run `client-voice-spine.test.ts`, despite the plan and implementation report attributing it to that command. I ran the same existing replay test directly at the reviewed head using the configured setup and the hook selftest's 30-second timeout and isolation. `check review-b-client-voice-spine: 0 implementation/check-review-b-client-voice-spine-1795478530242-2755701.log` records 191 passes. The cheap receipt remains separate.
- Reviewed the settings entry, `.claude/hooks/README.md:37`, `.claude/hooks/AREA.md`, `.claude/docs/validation.md`, and `docs/reference-index.md`. The README describes the new hook registration. No `AREA.md` changed. No paid runs or matching budget reservation.
- `git diff --check af547cd2...HEAD` passed.

## Test-Change trailers

- `aa3eb5ba84429d97216192ceb6b75b4018d5c9e4` carries `Test-Change: .claude/hooks/tests/hook-runtime-overhead.test.ts adds the pretool-read PreToolUse matcher case for criterion 1 per the locked design`. The design requires the matcher assertion and the commit adds it without altering an existing expectation. The other test file is new and its blob matches the planning freeze. `b361cb7a` changes no test file.

## check.repair — 2026-11-24

Reviewed head `b361cb7adb56d2958e60ba4941354e3959d3262f`, handoff head `1b5f4309df6579355fc4ee5202c3f56e38ce749a`.

- **F2 repaired in `9dc3e47e7`.** Criterion 2's external spec case now seeds the running dispatch in the same external spec root passed to the hook. With the original fixture, temporarily disabling the external mapping left all 9 tests green (`check repair-b-f2-original: 0 implementation/check-repair-b-f2-original-1795478682155-44899.log`). With the corrected fixture and the same break, the external spec allow assertion received exit 2 (`check repair-b-f2-break: 1 implementation/check-repair-b-f2-break-1795478708703-267920.log`).
- **F3 repaired in `1b5f4309d`.** Criterion 2's scratch file now sits in the parent of the supplied `scratchpad_dir`, outside the transcript-derived session tree, repo, and spec root. Temporarily removing the scratch allowance left all 9 original tests green (`check repair-b-f3-original: 0 implementation/check-repair-b-f3-original-1795478693923-158248.log`). With the corrected fixture and the same break, the scratch allow assertion received exit 2 (`check repair-b-f3-break: 1 implementation/check-repair-b-f3-break-1795478733287-471924.log`).
- The same nine scope tests ran in all four diagnostic runs. With both temporary edits restored, the planned scope suite passed 9/9 on the handoff commit (`check c1-scope-refuse: 0 implementation/check-c1-scope-refuse-1795478745691-502529.log`). The only committed changes are the two fixtures in the existing test file, so the wiring, regression, and client-voice replay evidence retain the same inputs. The configured checks run after the remaining product repair.

### Handed to A

- F1 changes the product's containment check. The frozen suite has no case that distinguishes directory identity on a case-sensitive filesystem, so the product fix and its proof belong together in slot A.

## check.review after repair — 2026-11-24

- Base `af547cd217b2434401e6f971076ea2a5c3ac2e14`, reviewed head `7751577f726ac46fe2b097b9138ef5ebd240ae02`. The base is unchanged. Slot A's repair range begins at `1b5f4309df6579355fc4ee5202c3f56e38ce749a`.
- Verdict `ready`. F1, F2 and F3 are closed.
- **F1 confirmed.** The repair preserves case in the shared lexical and canonical containment comparisons. The kept regression log on the pre-fix product, `check f1-repro: 1 implementation/check-f1-repro-1795478854270-634536.log`, records the new assertion as the only failure. `check f1-fix: 0 implementation/check-f1-fix-1795478866036-695460.log` records all ten tests green after the product fix. Commit `cdd04483c4` carries a `Test-Change:` trailer naming the exact test path and the case-sensitive directory source for F1. It adds the regression without modifying existing assertions. Commit `7751577f72` changes no test file.
- **F2 and F3 confirmed.** The fixture changes and prior deliberate-break evidence still apply. The planned scope suite `check c1-scope-refuse: 0 implementation/check-c1-scope-refuse-1795478871848-720319.log` passes 10/10 on this head, including the external spec and scratch allowance assertions.
- Wiring passes 8/8 in `implementation/check-c1-wiring-1795478871974-722469.log`. The planned regression command passes 48 tests in `implementation/check-c3-regress-1795478873508-722913.log`. The separate client-voice proof needed a current run because the replay invokes the changed Read hook. `check review-b-client-voice-spine: 0 implementation/check-review-b-client-voice-spine-1795478960959-1011972.log` reports 191 passes on this head after the configured setup.
- Green configured-check receipt `6b19e8d3-f97c-4b39-98be-86de77c693cb` matches the reviewed SHA and tree. No paid runs. No documented behavior changed in the repair. `git diff --check b361cb7a..HEAD` passed.
