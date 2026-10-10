# Brief 1 (U1): window and handoff type

## 1. Goal

A handoff can declare exact business-folder files in a new field, `outputs.business_paths: string[]`. A validated Skill dispatch copies them, normalized, into a separate window field, `business_paths`. They are never merged into `exact_paths` or `directory_roots`. Add one matcher that answers "does a live window hold this exact business path". Plan decisions D1, D7, D8.

## 2. Numbered acceptance criteria

1. A real `pretool-skill.ts` dispatch, whose handoff lists one business path for a fixture skill, opens a window where:
   - `business_paths` equals `['.spec/shared/business/voc/research.md']`
   - `exact_paths` holds only the log path
   - `directory_roots` does not contain `.spec/shared/business`
2. The same dispatch with two listed paths (`voc/research.md`, `facts/local.md`) opens `business_paths` with both, in handoff order. Neither `business_paths` nor `directory_roots` contains `.spec/shared/business`.
3. `buildDeclaredOutputAuthority` returns `business_paths: []` for a handoff without the field.
4. `matchDeclaredBusinessOutput(normalizedPath)` is true only for a path in a live window's `business_paths`. It is false for:
   - a path only in `exact_paths` or under `directory_roots`
   - an expired window, which it prunes the same way `matchDeclaredOutputWindow` does
   - a window persisted without the field
5. Existing tests in `declared-output-window.test.ts` stay green unchanged, notably "user-phase business denial and workspace browser-automation denial precede windows" (:493).

Use the smallest test set. Criteria 1-2 can be one test, 3-4 one test. Extend `declared-output-window.test.ts` and add no new file. Change no existing assertion.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/pretool/declared-output-window.ts` (whole file, 66 lines)
- `.claude/hooks/infrastructure/hook-state-core.ts:89-95` (`DeclaredOutputWindow`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts:36` (`DeclaredOutputAuthority` Pick), `:45-75` (`openDeclaredOutputWindow`), `:607-633` (`windowCoversPath`, `matchDeclaredOutputWindow`)
- `.claude/hooks/infrastructure/hook-state.ts:80-90` (re-exports, add the new matcher there too)
- `.claude/hooks/types/index.ts:239-242` (`HandoffOutputs`), `.claude/hooks/types/contracts.ts:108-125` (`HandoffObject.outputs`)
- Pattern to copy: `.claude/hooks/tests/declared-output-window.test.ts`:
  - temp root and fixture SKILL.md writes (:12-92)
  - `adapterHandoff`, `writeAdapterHandoff`, `runPretool`, `readState` (:120-210)
  - the dispatch test at :334-340
- `.claude/hooks/AREA.md`: tests run from the repo root and never spawn hooks against the checkout cwd.

## 4. Change list and needed interfaces

- `types/index.ts`: `HandoffOutputs` gains `business_paths?: string[]`.
- `types/contracts.ts`: `HandoffObject.outputs` gains `business_paths?: string[]`.
- `hook-state-core.ts`: `DeclaredOutputWindow` gains `business_paths?: string[]`. It is optional because a window persisted before this change can still be live for up to 60 minutes. Absent means no business authority.
- `hook-state-tracking.ts`:
  - The Pick at :36 adds `'business_paths'`.
  - Extract the live-window loop of `matchDeclaredOutputWindow` (expiry collection and `pruneExpiredDeclaredOutputWindows`) into one private helper taking a predicate. `matchDeclaredOutputWindow` keeps identical behavior through it.
  - Add `export function matchDeclaredBusinessOutput(normalizedPath: string, now: number = Date.now()): boolean`, true when a live window's `business_paths` includes the path exactly.
- `hook-state.ts`: re-export `matchDeclaredBusinessOutput`.
- `declared-output-window.ts`: the `DeclaredOutputAuthority` interface gains `business_paths: string[]`. The builder sets `business_paths: (handoff.outputs.business_paths ?? []).map(normalizePath)`.
- Test fixture skill in the temp root, for example `test-business-research` with `argument-kind: handoff` and `output-type: log`, has:

  ```yaml
  produces:
    - key: voc_research
      output_path_pattern: "/.spec/shared/business/voc/research.md"
      format: markdown
    - key: local_facts
      output_path_pattern: "/.spec/shared/business/facts/local.md"
      format: markdown
  ```

  Its handoff `log_path` must use a dated filename, for example `/.spec/testing/logs/test-business-research/2026-10-08-window.md`.
- Owned paths: the six source files above plus `.claude/hooks/tests/declared-output-window.test.ts`.
- Prerequisites: none. Shared test resource: none, the test uses its own temp root.

## 5. Do-not, reasons and exceptions

- Do not edit `business-write-gate.ts`, `validate-orchestrator-work.ts`, `validate-handoff-schema.ts` or `checksums.json`. Other units own them, and checksums are regenerated once at the end.
- Do not put business paths into `exact_paths` or `directory_roots`. A `log_path` or `deliverable_dir` in the business folder must keep granting nothing.
- Do not make `business_paths` required on the persisted window, and do not touch other test files that build windows. Requiring it would break persisted pre-update windows and widen the diff.
- Do not change any existing assertion.
- If an interface above conflicts with live code, return a mismatch with evidence instead of changing scope. The exception is a revised brief from A.

Restated: other units own the gate, the handoff validation and the checksums. Business paths stay in their own field so the old fields never grant business authority. The field stays optional for persisted windows. Existing assertions stay as they are. A mismatch goes back to A unless A revises the brief.

## 6. Ordered steps

1. Add the new test cases in `declared-output-window.test.ts` for criteria 1-4. Run `bun test --isolate .claude/hooks/tests/declared-output-window.test.ts` and paste the red output (missing export or missing field).
2. Edit the types, `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts` and `declared-output-window.ts`.
3. Rerun the test file until green. Run `bun run hooks:typecheck`.
4. Deliberate break: temporarily make the builder drop `business_paths` and confirm a new test turns red. Revert, then paste both outputs.
5. Commit only this chunk. The commit message ends with: `Test-Change: .claude/hooks/tests/declared-output-window.test.ts added business_paths window and matcher cases; no existing expectation changed`.

Advisory size: about 7 files and under 28 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile`:

```sh
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also run your unit test file as in step 1 and `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-5 pass, the typecheck is clean, the changed-test command is green and one commit exists. Return the commit ID with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
