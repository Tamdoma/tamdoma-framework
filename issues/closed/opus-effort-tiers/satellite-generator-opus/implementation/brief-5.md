# Brief-5: review-page tests, provider capabilities, probe doc

## 1. Goal

Finish the remaining small edits: `review-page-contracts.test.ts` request shape, `provider-capabilities.json` model rekey, and the `anchor-text-probe.md` temperature wording (plan steps 8-10, C6-part).

## 2. Numbered acceptance criteria

1. `review-page-contracts.test.ts` `stageDispatch` requests (near lines 115-125) drop `temperature` and `logit_bias`; every `writeReplayResponse` call in the file adds `evidence: {source:"replay-fixture"}`. No other test logic changes.
2. `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` passes (note the `./` prefix: bare `bun test <path>` matches zero tests and exits green).
3. `data/provider-capabilities.json` re-keys `"claude-opus-4-7"` to `"claude-opus-5-5"` with the same value object; the `"replay"` entry is byte-identical.
4. `subroutines/validation/anchor-text-probe.md` step 2 no longer mentions temperature; it names the fixed model `claude-opus-5-5` and low effort. No other line changes.
5. `grep -rn "temperature\|logit_bias" .claude/skills/write-satellite-content/scripts` returns nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (lines ~100-140 staging helper)
- `.claude/skills/write-satellite-content/data/provider-capabilities.json`
- `.claude/skills/write-satellite-content/subroutines/validation/anchor-text-probe.md`
- Pattern to copy: brief-4's `writeReplayResponse` evidence literal `{source:"replay-fixture"}`.

## 4. Change list and needed interfaces

- `test/review-page-contracts.test.ts`: request literal minus two keys; `writeReplayResponse` calls gain `evidence`.
- `data/provider-capabilities.json`: one key rename.
- `subroutines/validation/anchor-text-probe.md`: one step reworded.
- Needed: `GenerationRequest = {prompt, system, seed, max_tokens, banned_tokens}`; `ReplayEntry` requires `evidence`.

## 5. Do-not, reasons and exceptions

- Do not touch source files, fixtures, rekey/e2e scripts, or the content-weaver test: owned by other units. Exception: none.
- Do not touch `SKILL.md`, `weave-manifest.schema.json`, hooks, or anything under `issues/`: locked exclusions. Exception: none.
- Do not "fix" other temperature mentions outside `scripts/`: only the probe doc line is in scope; other hits (if any) are reported, not edited. Exception: none.
- Do not change an interface or scope on surprise: return a mismatch naming the conflict, the actual code, and the smallest brief fix. Exception: a revised brief from B authorizing the change.
- Restated: three small files only, because scope discipline keeps the diff reviewable; surprises come back as mismatch unless B revises this brief.

## 6. Ordered steps

1. Edit the review test staging helper and `writeReplayResponse` calls (criterion 1); run the suite with the `./` prefix for criterion 2 (advisory: ~3 files, under 12 turns; beyond that return mismatch with evidence).
2. Rekey the capabilities JSON (criterion 3); diff to confirm only the key changed.
3. Reword the probe step (criterion 4); diff to confirm one line changed.
4. Run the criterion 5 grep and the section 7 command.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and both the review suite and the section 7 command pass. Paste the suite output, both diffs, the grep output, and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
