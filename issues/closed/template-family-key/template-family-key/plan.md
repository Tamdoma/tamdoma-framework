# Plan: template-family-key

Issue #744. Family key = template file basename without `.json`; `templateType` stays a label.

## Decisions

- **D1** `TemplateComposition` gains `key: string`. `loadCompositions` sets it to `basename(file, '.json')`; `templateType` keeps its current load rule (field, else basename, lowercased) and stays only a label.
- **D2** `resolveFamilies` uses `key` everywhere `templateType` was the identity: template sort, `familyOf` values, `EMPTY_FAMILY` / `FAMILY_MEMBER_NO_WRITER_PAGE` details, `CUSTOM_AND_FAMILY` and `PAGE_IN_TWO_FAMILIES` member lists, and the emitted `families` map.
- **D3** Rewrite the stale `loadCompositions` comment ("templateType (lowercased) wins over basename"): the file stem is the family key; the type field survives only as the label, and dev-build-emdash still imports `templateType` for its own type buckets.
- **D4** `image-slot-assignment.ts` `loadDocs` records each template's `key` (its own basename); `assignImageSlots` joins `templateEntities.get(key)`. `doc.templateType !== null` remains the is-a-template marker and is untouched; `check` entities (`t.pages`) are untouched.
- **D5** `page-assembly.md` step 2 bullet: the `<param>` parenthetical names the template file key the resolver prints (not the composition's `templateType`, lowercased). Sorted collision-suffix rule kept verbatim.
- **D6** Answers the design's "Open for the plan" (any other `templateType` reader as lookup key): none. Importers of the resolver: `image-slot-assignment.ts` (changed, D4) and dev-build-emdash `route-families.ts readMembership` (deliberate type buckets, off-route per design, takes `.templateType` — additive `key` field does not break it). `extract-template-family.ts` takes explicit `--family`. All doc readers (`compute-batch-assignments.md`, `compute-content-batch-assignments.md`, `coverage.md`, `composition-validator.md`, `whole-skill-default.md`) consume the printed `families` keys verbatim — no lookup by type.
- **D7** `compute-content-batch-assignments.md` Step 1 label "(template type name, family pages only)" stays as written — locked design pick; B's dissent is recorded unanswered in design.md, not reopened here.

Brief and design agree; no conflict notes for review. No credentials named in design; `akrogon status` shows no `Missing:` lines; `grants: []` — no paid launches, no count lines.

## Read-first paths

- `.claude/skills/_shared/scripts/family-membership.ts` — `TemplateComposition`, `resolveFamilies`, `loadCompositions` + its comment.
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `loadDocs`, `assignImageSlots` template join, header comment.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — step 2 `<param>` bullet (~line 246).
- `.claude/hooks/tests/family-resolver.test.ts` + fixtures `fixtures/composition-spine/happy/` — cloned for new cases.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — `makeFixture` helper reused.
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts:882-898` — off-route `templateType` consumer (read-only).
- Grounding: `docs/reference-index.md`; `learnings/LESSONS.md` — no matching lesson.

## Interfaces

- `TemplateComposition.key: string` — new required field; sole new surface.
- `resolveFamilies` output shape unchanged; `families` map keys change meaning (basename).
- `image-slot-assignment.ts` `loadDocs` template row gains `key`; `assignImageSlots` join argument changes. Internal only.

## Wave checklist

Wave 1 (2 units, disjoint paths, no shared test resource, no prerequisites):

- **U1 resolver keying** — owns `.claude/skills/_shared/scripts/family-membership.ts`. Committed cases in `family-resolver.test.ts` already on the branch before this pass.
- **U3 page-assembly sentence** — owns `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`.

Wave 2 (1 unit):

- **U2 assign join** — owns `.claude/skills/_shared/scripts/image-slot-assignment.ts`. Prerequisite: U1 — `resolved.families` keys exist as file basenames only after the resolver change; joining by basename against main's keys yields empty members. Committed case in `image-slot-assignment.test.ts` already on the branch.

Not serial-solo: wave 1 holds two units.

## Docs affected

- `dev-build-astro/subroutines/phases/page-assembly.md` — step 2 `<param>` definition (U3).
- No other agent or human doc: `compute-content-batch-assignments.md` label kept (D7); EmDash docs unchanged (off-route); script header comments change inside U1/U2 diffs.

## Verification

### Criterion 1 — two files sharing `templateType` each appear in `families` under their own basename with all their pages

- **Boundary**: resolver CLI stdout `families` map. **Before**: one `service` key holding the union of both files' pages. **After**: `service` and `service-north`, each with only its own pages. **Product failure**: the Buffalo bug — 65 of 123 pages invisible under the shared type key, exit 0.
- **Test**: `family-resolver.test.ts` case `two template files sharing one templateType resolve to two families keyed by file basename` — clones `happy`, adds `service-north.json` (`templateType SERVICE`, pages `buffalo-ny`, `rochester-ny`), adds the two writer units + artifacts.
- **Command**: `akrogon run-check --name plan-c1c3-family-resolver -- bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` — runner exists at `AKROGON_BASE`. Size: seconds. Rerun: every verify run.
- **Conditions checked** (value traced load → `families` emit, single invocation, no between-steps state):
  - both files appear (no union swallow): D2 — covered by asserting both keys and each list exactly.
  - key is basename not type: D1/D2 — `service-north` ≠ `templateType` value; asserting the key proves it.
  - all pages, none foreign: D2 — exact `toEqual` on both lists.
  Red on main for all three (union under `service`, `service-north` absent) — existing violation, no temporary edit needed; output recorded below.

### Criterion 2 — assign gives each member its own template's slots

- **Boundary**: `assignImageSlots` written manifest `slots[]`. **Before**: every member of both files got every sibling template's slots (or none). **After**: `alpha`/`beta` get only `service.json`'s `hero-image`; `gamma` gets only `service-north.json`'s `banner-image`. **Failure**: sibling templates applied the surviving page list to every member — wrong slot layout per page.
- **Test**: `image-slot-assignment.test.ts` case `two template files sharing one templateType bind members to their own file's slots` — `makeFixture` + overwrite `service.json`, add `service-north.json`, writer units `alpha`,`beta`,`gamma`, 3 pool entries.
- **Command**: `akrogon run-check --name plan-c2-image-slots -- bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts`. Size: seconds. Rerun: every verify run.
- **Conditions checked** (join made in `assignImageSlots`, last use the written manifest):
  - member gets only own template's slots: D4 — case asserts exact slot keys; cross slots (`alpha|banner`, `gamma|hero`) must be absent.
  - every declared slot on own template produces an entry: D4 + pool picks — both members' entries asserted present.
  Red on main (members bound to the surviving family list; `gamma` got nothing, `alpha`/`beta` got both layouts) — output recorded below.

### Criterion 3 — page in both files fails `PAGE_IN_TWO_FAMILIES` naming both file keys

- **Boundary**: resolver CLI exit 1 error object. **Before**: detail names `service service` (the type label twice). **After**: names `service` and `service-north`. **Failure**: diagnostic can't name the offending files.
- **Test**: `family-resolver.test.ts` case `a page in two files sharing one templateType fails PAGE_IN_TWO_FAMILIES naming both file keys` — same fixture, `contested` page in both `pages[]`.
- **Command**: same as C1 (`plan-c1c3-family-resolver`). Size: seconds. Rerun: every verify run.
- **Conditions checked**: fails at all (D2 `familyOf` two entries) — error asserted; names both file keys (D1/D2 detail) — `service-north` asserted in detail. Red on main (detail `service service`) — output recorded below.

### Criterion 4 — existing replays keep `families` keys and verdicts

- **Boundary**: the five recorded-replay suites. **Before/after**: identical — every committed fixture's basename equals its lowercased `templateType` (verified: all 22 template fixtures in `tests/fixtures/`). **Failure**: key change silently re-keying recorded families.
- **Proof command** (brief's own): `akrogon run-check --name plan-c4-replays -- bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts ./.claude/hooks/tests/reader-consistency.test.ts ./.claude/hooks/tests/build-routes.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/landing-composition.test.ts`. Files exist at `AKROGON_BASE`. Size: minutes. Rerun: every verify run.
- **Conditions checked**: keys unchanged in recorded outputs (D1/D2 — replays exercise the real CLI over recordings); verdicts unchanged (same suites). No new case needed — existing suites are the proof; a basename≠type fixture never existed (verified above), so the condition cannot break silently.

## Red evidence (planning runs on pre-change code)

### plan-c1c3-family-resolver

`check plan-c1c3-family-resolver: 1` — 17 pass, 2 fail; the two new cases red as planned:
- criterion 1: `Object.keys(out.families)` is `["service"]` — `service-north` absent, both files' pages unioned under `service`.
- criterion 3: `contested-page appears in pages[] of families service service` — the detail names the type label twice, not the file keys.
No temporary violation edit needed: main's code is the violation.

### plan-c2-image-slots

`check plan-c2-image-slots: 1` — 30 pass, 1 fail; new case red: `gamma|banner|banner-image` absent — both template docs joined the one surviving `service` family list.

### plan-c4-replays

`check plan-c4-replays: 0` — 245 pass on pre-change code (baseline), and again `verify-c4-replays: 0` — 256 pass on the landed diff (the five named suites plus family-artifact, family-secondary-conflicts, extract-template-family-spine). `verify-emdash-offroute: 0` — EmDash route-buckets and served-rest-routes green (14 pass); `bun run hooks:typecheck` clean.

Post-change: `verify-c1c3-family-resolver: 0` (19 pass) and `verify-c2-image-slots: 0` (31 pass) — all planned cases green.

Rehearsal note: the planned diff (D1–D5) was applied to prove every verify command above, then reverted before `implement` dispatch so the implement pass owns the product change. Exact edits rehearsed: `TemplateComposition` gains `key: string`; `resolveFamilies` sorts/claims/diagnoses/emits on `t.key`; `loadCompositions` emits `key: basename(file, '.json')` with the comment rewritten; `loadDocs` template rows carry `key` and `assignImageSlots` joins `templateEntities.get(t.key)`; `page-assembly.md` step-2 `<param>` parenthetical names the file basename key. No other lines changed; `doc.templateType !== null` markers stay.

## Implementation notes

- 2026-11-21: Apply the brief's “Each template composition file is its own family, keyed by its file basename” contract to the page-assembly and whole-build template lookups. Use the resolved family key to open the composition before deriving that same family's route parameter (F1).

