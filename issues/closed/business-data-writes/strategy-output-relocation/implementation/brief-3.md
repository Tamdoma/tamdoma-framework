# Brief U3: discovery guide

## 1. Goal

Implement plan D7. Strategy discovery reads from `<strategy_path>/` with precedence plus staleness; raw discovery stays on `<business_data_path>/`.

## 2. Numbered acceptance criteria

1. Strategy lane triggers on `strategy_path` handoff input.
2. Nine rows exist as `<strategy_path>/positioning.md`, `<strategy_path>/audience-substrate.md`, `<strategy_path>/voice-and-narrative.md`, `<strategy_path>/content-pillars.md`, `<strategy_path>/journey-prescriptions.md`, `<strategy_path>/keywords-and-reach.md`, `<strategy_path>/conversion-and-nurture.md`, `<strategy_path>/proof-and-trust.md`, `<strategy_path>/SOURCE.md`, each with Read.
3. Precedence keeps four dims for strategy files, hard facts stay raw, `journey-prescriptions.md` and `proof-and-trust.md` keep the no-counterpart note.
4. `SOURCE.md` staleness compares strategy provenance date against raw folders and surfaces to the operator instead of silent trust.
5. All non-strategy rows keep `<business_data_path>/`.
6. File contains no `<business_data_path>/strategy/` and no `.spec/shared/business/strategy`.

## 3. Read-first list

- `.claude/skills/_shared/business-data-discovery.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: current table row spelling, only the path prefix changes.

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Paths owned: `.claude/skills/_shared/business-data-discovery.md`

Chunks that must land first: none. Independent of U1 and U2.

Shared test resource: none. U4 asserts this file.

No code interfaces needed. Keep angle style `<strategy_path>/` to match the existing `<business_data_path>/` convention.

## 5. Do-not, reasons and exceptions

- Do not edit consumers, extension, skill, resolver, or tests. Reason: wave independence. Exception: none.
- Do not change raw rows or fallback chain. Reason: scope; raw stays. Exception: revised brief from A.
- Do not use bracket spelling `[strategy_path]` in the guide; angles match the file. Reason: consistency. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.

Restated: one file only, raw untouched, angles not brackets, mismatch goes back to A.

## 6. Ordered steps

1. Read the current guide including precedence plus table (AC1-AC6).
2. Rewrite the precedence paragraph for the `strategy_path` lane with staleness (AC1, AC3, AC4).
3. Replace the nine strategy rows with `<strategy_path>/` prefix (AC2).
4. Verify raw rows unchanged and grep for old literals (AC5, AC6), then run Commands.

Advisory size: about 1 file and under 6 turns.

## 7. Commands

```bash
AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root. This is the only suite command for this unit. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold and the Commands section passes.

Report links each AC to the edited lines. No end-to-end artifact needed; U4 provides the leaf test proof.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
