# Brief 4: audit callers re-point to _shared business-records (U3)

## 1. Goal

`test-audit-live-site/scripts/evidence/records.ts` stops defining `factBullets`, `gbpOffices`, and its local `GbpOffice`; it imports the pair from `../../_shared/libraries/business-records` (the module landed in wave 1). Everything else in the file (`RECORD_FIELDS`, `recordSources`, `recordRows`, `officeServiceRows`, `routeRows`, `recordEvidenceRows`, `zipFromAddress`) stays byte-identical in behavior — chart review O1 keeps audit types out of `_shared` (brief DC2).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/test-audit-live-site/test/evidence-records.test.ts` passes unchanged (green at planning; do not edit the test).
2. `grep -n "factBullets\|gbpOffices\|GbpOffice\|js-yaml\|loadYaml" .claude/skills/test-audit-live-site/scripts/evidence/records.ts` shows the two functions and the yaml import only at the import line from `business-records`; no local definitions remain.
3. `bun run hooks:typecheck` clean for the file.
4. `grep -rn "factBullets\|gbpOffices" .claude/skills/test-audit-live-site/` shows every other caller file already imports from `evidence/records` or `business-records` — no second copy of the pair survives anywhere in the skill.

## 3. Read-first list

- `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` — the whole file; lines 15–56 hold the moved pair and the local `GbpOffice` interface to delete.
- `.claude/skills/_shared/libraries/business-records/index.ts` — the landed shared module: `factBullets(infoFile): Map<string,string>`, `gbpOffices(business): Map<string, GbpOffice>` where `GbpOffice` is the canonical `business-facts.ts` shape (`name`, `place_id`, `phone: string | null`, `primary_category`, `secondary_categories`, `office_type`). The audit's local interface had `phone?: string` and optional fields; `recordSources` reads `gbp?.phone` (assignable), `gbp.primary_category`, `gbp.secondary_categories` — the canonical type is source-compatible.
- `.claude/skills/test-audit-live-site/test/evidence-run.ts` — already imports from `../scripts/evidence/records`/`index`; unaffected.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

One file: `.claude/skills/test-audit-live-site/scripts/evidence/records.ts`.

- Delete the local `factBullets`, `zipFromAddress`-adjacent `GbpOffice` interface, and `gbpOffices` definitions.
- Delete `import { load as loadYaml } from 'js-yaml'`.
- Add `import { factBullets, gbpOffices, type GbpOffice } from '../../../_shared/libraries/business-records';` — `records.ts` sits at `scripts/evidence/records.ts`, so `../../../` reaches `.claude/skills/` where `_shared` lives (precedent: `admin-add-business-records/scripts/*.ts` imports `_shared` at `../../_shared` from one level shallower).
- `recordSources` keeps `gbp?: GbpOffice` — the canonical type. The `gbp?.phone !== undefined` check still narrows correctly (`phone` may be `null`; keep the existing push semantics — `gbp.phone` null gets pushed as `null` value row only if the current code does that; preserve current behavior exactly: it pushes `{value: gbp.phone}` whenever `!== undefined`, i.e. `null` flows through — keep that).
- If the canonical `GbpOffice` type breaks a field access (e.g. required vs optional), prefer a local `Pick<>` or keep the type import and adapt the access — report the choice; do not weaken the shared interface.

Chunks that must land first: wave 1 U1 (`business-records/index.ts`) — landed. Paths this unit owns: `records.ts` only. Worker worktree created at commit `a900c45fb`.

## 5. Do-not, reasons and exceptions

- Do not touch `evidence/index.ts` exports, tests, or `recordSources` logic beyond the type swap.
- Do not move `recordRows`/`recordSources`/`RECORD_FIELDS`/`zipFromAddress` — chart review O1 (audit types stay).
- Do not edit the test file; a red that persists once the re-point is correct returns a mismatch.
- Never run `git stash`; set work aside as a WIP commit, `git reset --soft <creation commit>` before the final commit so one cherry-pick carries the unit.
- Return a mismatch instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Swap the moved definitions for imports; fix the `GbpOffice` references (AC 2, 3).
2. Grep the skill for surviving copies (AC 4).
3. Run section-7 commands (AC 1, 3).

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun test ./.claude/skills/test-audit-live-site/test/evidence-records.test.ts`
- `bun run hooks:typecheck`

Keep output via `akrogon run-check --name audit-repoint-u3 -- <cmd>` and cite the printed `check audit-repoint-u3: <exit> <path>` line.

## 8. Done-when, evidence and report

AC 1–4 green with cited check lines; one commit carrying only `records.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
