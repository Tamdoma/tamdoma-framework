# Brief 1: family-membership resolver module, CLI, fixtures, tests

## 1. Goal

Build the one shared resolver every membership reader uses (plan D1-D4, D8, D9). Design contract: approved template composition `pages[]` owns family membership; custom compositions and an explicit SECONDARY list complete the assignment; writer `page_type`, IA pageType, folder names and data files never decide membership; join key is writer `units[].unit_id`.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <dir> --writer-manifest <file> --secondary <file>` on the happy fixture exits 0 and prints JSON `{ families, custom, secondary }` where `families.service` lists all 5 fixture member unit_ids.
2. Each named failure exits 1 and prints one error object `{ error, unit, producer, detail }` per failing unit: `FAMILY_MEMBER_NO_WRITER_PAGE`, `UNASSIGNED_PAGE`, `UNIT_NO_ARTIFACT_NO_ASSIGNMENT`, `PAGE_IN_TWO_FAMILIES`, `CUSTOM_AND_FAMILY`, `DUPLICATE_UNIT_ID`, `DUPLICATE_ROUTE`, `EMPTY_FAMILY` — fixture per case.
3. Stopsol-shape decoy: a custom composition slug whose writer `page_type` equals the family type stays `custom` (not a family member).
4. A unit on the explicit secondary list passes; a census unit with a written file, no custom composition, no `pages[]` listing and no secondary listing fails `UNASSIGNED_PAGE`.
5. A census unit whose `path` file is absent and which has no composition/secondary assignment fails `UNIT_NO_ARTIFACT_NO_ASSIGNMENT`.
6. Generated-status-page census entries (`generated: <producer>`) are excluded from assignment checks; a 404 unit without that marker fails `UNASSIGNED_PAGE`.
7. Moved-member case: after moving a member's `pages[]` entry to another family, the old family neither lists it nor (by construction) counts it.
8. Oversized fixture: `bun .claude/skills/_shared/scripts/batch-lane.ts fit <manifest> <assignments> design-compose-batch` on a template unit carrying `members[]` exits non-zero with a `reason=` line (`context-over-limit`/`unit-over-limit`), never truncation.
9. `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` passes; before/after: the module doesn't exist at base, so green tests are the proof.

## 3. Read-first

- `.claude/skills/_shared/scripts/batch-lane.ts` (:216-330 loadDeclaredBatches + fit), `.claude/skills/_shared/scripts/batch-size-fit.ts` (:80-150 createBatchItems/fitSlot — `members` on a manifest unit lands in `work.items` automatically)
- `.claude/skills/write-content/kit/contracts.md` :65-68 and :365-380 (writer `units[]` fields: `unit_id`, `unit_type`, `path`, `route`, `status`)
- `.claude/skills/design-create-compositions/kit/contracts.md` :160-180 (`template-composition-v1`, required `pages`)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` :520-579 (current page_type discovery — what this replaces)
- `.claude/hooks/tests/context-delivery-recordings.test.ts` (test style), `ponytail.md`
- js-yaml is already a dependency; use it for manifest parsing.

## 4. Change list and interfaces

Owns (no other worker touches):
- NEW `.claude/skills/_shared/scripts/family-membership.ts` — exports `resolveFamilies(input)` with input `{ compositions: { custom: CustomComposition[]; templates: TemplateComposition[] }; writerManifest: WriterManifest; secondaryUnitIds: string[] }` where `CustomComposition` carries `slug` (from `pages[0]`/filename slug convention: read `slug` field if present else basename), `TemplateComposition` carries `templateType` and `pages: string[]`, writer units carry `unit_id`, `unit_type`, `path`, `route`, `status`, optional `page_type`, optional `generated`. Result: `{ ok: true; families: Record<string, string[]>; custom: string[]; secondary: string[] } | { ok: false; errors: AssignmentError[] }`; `AssignmentError = { error: string; unit: string; producer: 'composer'|'planner'|'writer'; detail: string }`.
- NEW `.claude/hooks/tests/family-resolver.test.ts` — bun:test, drives the CLI via `Bun.spawnSync` (real boundary), one case per AC, plus `resolveFamilies` import for the decoy/secondary assertions if cheaper.
- NEW `.claude/hooks/tests/fixtures/composition-spine/**` — fixture pack: `happy/` (writer-manifest.yaml with 5 `service` members + 1 decoy `custom` + 1 `secondary` + 1 generated 404; `compositions/custom/` + `compositions/templates/service.json` with `pages` listing all 5 member unit_ids; `secondary.txt`), `negative/<error-name>/` one dir per AC-2 error, `moved/` (member moved to second family), `oversized/` (manifest.yaml for design-compose-batch + `_batch-assignments.candidate.yaml` + member files; member count/size chosen so the serialized `work.items` exceeds fit — verify empirically, raise count until refused).

Rules: strict types, no `any`; every census unit gets exactly one of {custom, family, secondary} or an error; `check` prints all errors sorted by unit then error; `check` also prints the resolved sets as JSON on success (mode `--emit json` if you prefer separating check from resolve output — your call, keep it one CLI).

Census = writer `units[]`; a unit is covered by a written artifact iff `path` exists relative to the writer manifest's directory or `status` is complete; generated status pages are units with `generated:` set (excluded). Custom composition slugs: a file `custom/<slug>.json` claims unit `<slug>`. Family claim: unit_id ∈ `pages[]` of `templates/<type>.json` → family `<type>`.

## 5. Do-not

- Do not edit any file outside the owned list — other workers own the reader rewires and doc changes; return a mismatch with evidence instead.
- Do not change `batch-lane.ts`/`batch-size-fit.ts` — `members` flows through unchanged (verified: `createBatchItems` spreads the unit). If it doesn't, that's a mismatch, report it.
- Do not put logic in `.claude/hooks/` — the module is imported by scripts, tests and instruction files as a CLI.
- Do not read or write `.env*`.
- Restating: only the owned paths; surface-level mismatches return to A with evidence, never scope creep.

## 6. Ordered steps

1. Write fixtures (happy + 8 negatives + moved + oversized). ~12 files.
2. Write `family-resolver.test.ts` asserting all ACs (red).
3. Implement `family-membership.ts` (`resolveFamilies` + `check` CLI). Green tests.
4. Run `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` and the commands section.
5. Commit one commit with a clear message.

Advisory size: ~15 files, under 60 turns.

## 7. Commands

- `bun install` first in your worktree.
- Changed-tests: `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
- `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts`
- `bun .claude/skills/_shared/scripts/batch-lane.ts fit` on the oversized fixture (paste the refusal line).

## 8. Done-when, evidence and report

All ACs green with pasted command output; commit ID returned; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
