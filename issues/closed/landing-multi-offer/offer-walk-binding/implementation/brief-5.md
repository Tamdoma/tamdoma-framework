# Brief U5: replay integration tests (crit 4-8)

## 1. Goal

Prove plan D11, D12, D13 in `phase-advance-replays.test.ts`: invalid project values refuse with state unchanged (crit 4), a real walk to completion leaves a receipt with every dispatch path (crit 5), a failed receipt write refuses cleanly (crit 6), the same slug twice writes a second receipt (crit 7), and re-entry clears extension selection while offers resolve again with no selection-code change (crit 8).

## 2. Numbered acceptance criteria

1. Invalid trio: `--bind offer_slug=../x`, `Offer A`, and empty each refuse with `BLUEPRINT_BINDING_INVALID`; seeded records plus state files are unchanged after each refusal.
2. Walk offer-a to `completed` (multi-unit manifest close on one parallelizable phase), enter with `--bind offer_slug=offer-b`, and find offer-a's receipt at `.spec/workspaces/global/orchestrator/walks/test-adv-offer/offer-a/<firstOpenedAt>.json` holding previous bindings, `phase: completed`, `finished: true`, every deleted record's handoff/log paths and times, and the pre-entry step commits; the test fails if the receipt is written after the records are deleted.
3. With the walks dir unwritable, entry refuses and `state.md` bytes plus parsed hook-state are unchanged (perms restored after); no deprecated fields in the seed (R2).
4. Walking the same slug twice writes a second receipt file and leaves the first file's bytes unchanged.
5. Extension fixture: select the offered extension for offer-a via an `fs` state write, re-enter for offer-b, and show `selected_extension_ids: []`, `extension_selection_log: []`, plus the re-resolved full offer list (allowlist plus manifest description).
6. Targeted test file, `bun run hooks:typecheck`, and the section 7 command pass.

## 3. Read-first list

- `.claude/hooks/tests/phase-advance-replays.test.ts`: `beforeAll` fixture seeding, `test-adv-bind` fixture, bind trio test, `completeDispatch`, `writeManifest` plus manifest close, `enter`/`advance` CLI helpers. Copy the manifest-close walk shape for AC2.
- `.claude/skills/admin-select-blueprint/SKILL.md` steps 5-8 and `.claude/skills/_shared/subroutines/mapping/extension-selection.md` Common Resolution steps 3-7 (the offer re-resolution shape for AC5).
- `.claude/extensions/fixture-extension-proof/extension.yaml` (copy into the temp root; known-valid).
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Chunks that must land first: U1 (parser), U3 (entry, receipt, D6 retention). Paths this unit owns: `.claude/hooks/tests/phase-advance-replays.test.ts` only. Shared test resource: none. Consumed output: U3's entry semantics (refusal strings `BLUEPRINT_BINDING_INVALID`, receipt-before-delete, `receiptPath`, final-advance retention).

Workspace contract (D11): tests set root `state.md` `workspace: global` plus workspace `.spec/workspaces/global/orchestrator/state.md`, add workspace-aware helper variants mirroring the root ones (state path, hook-state read, handoff writer under the workspace orchestrator dir), and call `resetWorkspaceCache()` after sentinel writes. Fixtures: `test-adv-offer` (`bindings: [offer_slug]`, `project_binding: offer_slug`, one parallelizable phase) and `test-adv-offer-ext` (`offer_slug` binding plus one `extension_points` entry offering the copied fixture extension). `resetAll()` already wipes the whole temp spec root.

## 5. Do-not, reasons and exceptions

- Do not edit production files: this unit proves U3's behavior and any production fix is A's call after a mismatch. Exception: none.
- Do not fake phase/state with direct writes where the criterion demands the real path: entry, dispatch, completion, close, and re-entry all run through the real CLIs and hooks; only the extension step-8 write uses `fs` (no backend function exists). Exception: none.
- Do not leave the walks dir unwritable: AC3 restores perms in the same test. Exception: none.
- Do not touch `.claude/hooks/checksums.json`: A regenerates it last. Exception: none.
- Do not assert the receipt loosely: AC2 compares every dispatch path and time against pre-entry records. Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: tests only, real paths only, perms restored, no checksums, exact assertions, without a revised brief.

## 6. Ordered steps

1. Helpers plus fixtures (AC1-AC5 setup): workspace-aware variants, both blueprints, extension copy.
2. AC1 invalid trio with unchanged-state assertions (red on a pre-U3 tree by construction; note this rather than reverting).
3. AC2 walk-to-completion receipt test with full path/time equality.
4. AC3 unwritable-walks refusal test with perms restored.
5. AC4 same-slug-twice test with first-file byte equality.
6. AC5 selection-clear plus offer re-resolution test.
7. Run `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts`, `bun run hooks:typecheck`, and the section 7 command.
8. Commit only the owned test file.

Advisory size: 1 large file, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted command output. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
