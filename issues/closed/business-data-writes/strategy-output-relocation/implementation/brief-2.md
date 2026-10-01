# Brief U2: extension plus skill docs

## 1. Goal

Implement plan D4, D5, D6. Move all six extension paths and all skill defaults off `.spec/shared/business/strategy/` to the D1 distilled template.

## 2. Numbered acceptance criteria

1. `extension.yaml` phase `journey-strategy-distill` input `strategy_output_path` equals `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`.
2. All five `strategy_path` contributions equal that same template.
3. `extension.yaml` description has no old business path and stays under 200 chars.
4. `extension.md` has no `.spec/shared/business/strategy` and states the distilled rule plus concrete-before-dispatch binding.
5. `SKILL.md` `strategy_output_path` description and Step 1 resolution use the distilled rule and halt `MISSING_INPUT` when `client_slug` is missing.
6. `distill-business-strategy.md` input default uses the distilled rule, `outputs_written` is `[strategy_output_path]/`, procedure plus verification reference the resolved value.
7. `kit/quickref.md` default line uses the distilled rule.
8. None of the five files contains `.spec/shared/business/strategy` or `<business_data_path>/strategy/`.

## 3. Read-first list

- `.claude/extensions/journey-strategy-buildout/extension.yaml`
- `.claude/extensions/journey-strategy-buildout/extension.md`
- `.claude/skills/test-audit-journey-strategy/SKILL.md`
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md`
- `.claude/skills/test-audit-journey-strategy/kit/quickref.md`
- `.claude/schemas/extension.schema.yaml` (description max_length 200)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `redirect-continuity/extension.yaml` for `[workspace]` template spelling.

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Paths owned:

- `.claude/extensions/journey-strategy-buildout/extension.yaml`
- `.claude/extensions/journey-strategy-buildout/extension.md`
- `.claude/skills/test-audit-journey-strategy/SKILL.md`
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md`
- `.claude/skills/test-audit-journey-strategy/kit/quickref.md`

Chunks that must land first: none. Independent of U1 and U3.

Shared test resource: none. U4 asserts these files.

D1 template verbatim: `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`

`outputs_written` verbatim:

```yaml
outputs_written:
  - path: "[strategy_output_path]/"
```

No code interfaces needed.

## 5. Do-not, reasons and exceptions

- Do not touch `handoff-resolver.ts`, discovery guide, or tests; those belong to U1, U3, U4. Reason: wave independence. Exception: none.
- Do not edit the three consumer skills; plan D8 leaves them unchanged. Reason: scope. Exception: revised brief from A.
- Do not change `skill-dependencies.yaml`; the skill has no `produces` for strategy. Reason: contracts must stay clean. Exception: none.
- Do not exceed 200 chars in the extension description. Reason: schema. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.

Restated: five files only, no consumers, no deps file, description under limit, mismatch goes back to A.

## 6. Ordered steps

1. Edit `extension.yaml` six paths plus description (AC1-AC3).
2. Edit `extension.md` three refs plus binding note (AC4).
3. Edit `SKILL.md` description plus Step 1 (AC5).
4. Edit `distill-business-strategy.md` default, outputs, procedure, verification (AC6).
5. Edit `quickref.md` one line (AC7).
6. Grep the five files for old literals to prove AC8, then run Commands.

Advisory size: about 5 files and under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root. This is the only suite command for this unit. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC8 hold and the Commands section passes.

Report links each AC to the edited lines. No end-to-end artifact needed; U4 provides the leaf test proof.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
