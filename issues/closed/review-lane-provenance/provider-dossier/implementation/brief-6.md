# Brief 6: repair F1 + F3 (stale phase number, operator_ranking guard)

## 1. Goal

Fix review findings R-B/F1 (stale runbook phase number) and R-B/F3 = R-A/N1 (malformed `--operator-ranking` file crashes with TypeError). No criteria weakened.

## 2. Numbered acceptance criteria

1. `runbook.md` §Partial Deploy Recovery reads "phase 18 (`per-site-deploy`)" and no other stale numeric phase reference remains.
2. `scripts/build-providers.ts` validates the parsed `--operator-ranking` object before ranking: `evidence` must be an array of objects and `direction` must be `desc`/`asc`; anything else raises `HALT: PROVIDERS_SCHEMA_INVALID`, never a TypeError.
3. One new test case with a malformed ranking fixture (missing `evidence` array) asserts exit 1 and `HALT: PROVIDERS_SCHEMA_INVALID:` on stderr.
4. Full skill suite stays green (19 pass including the new case).

## 3. Read-first list

- `W/.claude/workspaces/seo/satellite-network/runbook.md` lines 100-110 and the Phase Reference table
- `W/.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`rankWithOverride`, `main`)
- `W/.claude/skills/arch-discover-providers/test/build-providers.test.ts` (copy a halt-case block)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`.

## 4. Change list and needed interfaces

Edit exactly: `W/.claude/workspaces/seo/satellite-network/runbook.md` (one number), `W/.claude/skills/arch-discover-providers/scripts/build-providers.ts` (guard raising via existing `schemaInvalid()`), `W/.claude/skills/arch-discover-providers/test/build-providers.test.ts` (one case). Create exactly: `W/.claude/skills/arch-discover-providers/test/fixtures/operator-ranking-malformed.json` (valid JSON, missing `evidence`, e.g. `{"criterion":"x"}`).

Failing behavior (B's probe): `--operator-ranking {"criterion":"x"}` → `TypeError: undefined is not an object (evaluating 'operatorRanking.evidence.filter')` with stack trace. Guard placement is the worker's choice (`main` after parse or top of `rankWithOverride`); one guard, reused `schemaInvalid()`.

## 5. Do-not, reasons and exceptions

- Do not touch any other file, ranking semantic, halt code, or fixture. Reason: repair scope is these findings. Exception: none.
- Do not weaken any criterion or existing test. Reason: repair must not regress. Exception: none; conflict returns as mismatch with evidence.
- Do not write under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: three edits + one fixture; anything wider needs B's revised brief; no `issues/` writes.

## 6. Ordered steps

1. Runbook: fix the number; grep for other stale `phase N` references (criterion 1).
2. Fixture + test first: write the malformed fixture and failing case; run red (criteria 2, 3).
3. Script: add the guard; run the skill suite green (criteria 2-4).
4. Run the section 7 command.

Advisory size: about 4 files, under 12 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit check: `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` from `W` (note `./`).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red/green output plus the section 7 result. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
