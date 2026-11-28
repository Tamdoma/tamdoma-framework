# brief-2 — U2: the composer reads the photo pool, not a manifest

Worker unit U2 of leaf `composer-picks-photos` (issue `website-at-source/client-photos`, repo `framework`).

## 1. Goal

The composer must pick images from the client photo pool itself — the
assignment manifest no longer supplies images. Three mechanical pins prove
this (criterion 2):

- Every `design-compose-batch` unit carries `photo_map_path`, a
  `photo_notes_path` when the README exists, and both inside `source_paths`
  — from the page planner's manifest template on create units and from the
  slot audit's mapped findings on `missing_slots` repair units.
- `design-compose-batch` `batch.reads.create` / `.repair` declare
  `photo_map_path`, `photo_notes_path`, `source_paths` where
  `assignment_manifest_path` sat.
- The business-read guard then admits the composer's read of the map and
  notes via `read_business_paths` (`source_paths`).

Criterion 5 (doc part): the compose subroutines drop the "skipped in a
batch" clause and teach the composer to pick from the photo map.

## 2. Acceptance criteria

1. `design-compose-batch/SKILL.md` frontmatter:
   `batch.reads.create` and `batch.reads.repair` each have
   `assignment_manifest_path` replaced by `photo_map_path`,
   `photo_notes_path`, `source_paths` (keep the rest of each list;
   `reads.review` untouched).
2. `prep/page-planner.md`:
   - Both Step-6 yaml templates (website + landing): replace
     `assignment_manifest_path: null` with `photo_map_path:
     "/.spec/shared/business/media/web/photo-map.json"`,
     `photo_notes_path: "/.spec/shared/business/media/photos/README.md"`
     (or `null`), `source_paths: [both existing paths]` (or `null` when
     neither exists).
   - The legend paragraph ending `...assignment_manifest_path is the
     image-slot assignment manifest handoff consumed by
     design-compose-batch reads; set it to null on every unit ... Repair-
     mode units carry the emitted path instead` → replace with sentences
     naming the three keys: `photo_map_path` = the pool map, always emitted
     when the file exists (it exists at compose time — the audit creates it
     earlier in the pipeline; set `null` if absent), `photo_notes_path` =
     the photo README or `null`, `source_paths` = the existing photo paths
     (exposes them as declared business reads), `null` when neither exists.
   - Validation checklist: replace `assignment_manifest_path` in the
     key-list bullet with the three new keys (`photo_map_path` non-null when
     the pool map exists, else `null`), and add two bullets: a missing
     `photo_map_path` fails `batch-missing-read` at lane start; a
     `photo_map_path` outside `source_paths` blocks the worker's business
     read.
3. `test-audit-design-impeccable/.../composition-slot-audit.md`:
   - KEEP the `assignment_manifest_path` row in `## Inputs Resolved From
     the Phase Handoff` (~line 53) and the Step-0 prose about the manifest
     file — the audit still runs `assign`/`check` on it. The pinned test
     checks `## Unit Derivation` only.
   - `## Unit Derivation` paragraph (~line 94): replace `plus
     assignment_manifest_path carrying ...` with `plus photo_map_path /
     photo_notes_path / source_paths which the audit derives itself (pool
     map exists → path else null; README exists → path else null;
     source_paths = the existing photo paths) — batch-lane repair joins
     only schema_facts/source_paths for missing_slots findings, so the
     photo keys must ride the finding`.
   - `assign` command (~line 103): drop `--pool-map <pool_map_path>` (the
     flag is gone); keep it on `check` (line ~79) and keep the
     `pool_map_path` input row (check still uses it).
   - `suggestion` findings path untouched.
4. `build/page-composition.md`:
   - Input `media_path` row: `(direct; skipped in batch, keep suggestion
     text only)` → `(direct; batch reads the pool at
     work.items[].photo_map_path)`.
   - Add batch rows after `wireframe_path`: `photo_map_path` | string | Yes
     (batch, nullable) | `work.items[].photo_map_path` — pool map JSON the
     composer picks from; `photo_notes_path` | string | No (batch,
     nullable) | `work.items[].photo_notes_path` — `media/photos/README.md`
     for alt text.
   - Step 2 bullet `Whether media_path has relevant photos (direct;
     skipped in batch)` → `Whether the pool map has a fitting photo (batch)
     / media_path has relevant photos (direct)`.
   - Step 5 `Assign Images` item 1 `Check media_path for relevant photos
     (direct only; skipped in batch)` → `Pick a fitting image from
     work.items[].photo_map_path by width/height (batch; media_path walk
     direct); record the pick in rationale`. Keep the rest of Step 5
     (mockup precedence, suggestion, media_path write) as-is.
5. `build/template-composition.md`:
   - Input table: add `photo_map_path` | string | Yes (batch, nullable) |
     `work.items[].photo_map_path` — pool map for per-member picks; and
     `photo_notes_path` | string | No (batch, nullable) | notes for alt.
   - Bullet `variant defaults ... (in batch, media checks are skipped;
     image sections keep suggestion text only)` → `... (in batch the
     composer fills members from photo_map_path: pick a fitting entry per
     member and write by_page {member: {media_path, alt}}; by_page may name
     every member, members without a pick are omitted)`.
6. `targeted/missing-slots.md`: rewrite the image-slot paragraph —
   `repair.assignment_manifest_path` → the unit's `photo_map_path`; for each
   item pick the pool entry whose `width`/`height` fits the slot and write
   it; keep the CUSTOM-vs-TEMPLATE split (custom → `images[]` media_path;
   template → `by_page` member fills only, never the shared `media_path`);
   `alt` from `photo_notes_path` when the README describes the photo;
   record the pick in `rationale`. Steps 1–4 stay.
7. `.claude/hooks/tests/composer-photo-reads.test.ts` passes fully.

## 3. Read-first list

1. `.claude/skills/design-compose-batch/SKILL.md` — frontmatter `batch:`.
2. `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — Step 5 tail, Step 6 (two yaml templates + legend), Validation.
3. `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — `## Outputs` (~53), `## Unit Derivation` (~94), assign cmd (~103), check cmd (~79).
4. `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — Input table (~54), Step 2 (~85), Step 5 (~115).
5. `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — Input table (~46), variant bullet (~123).
6. `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md` — paragraph at ~line 43.
7. `.claude/hooks/tests/composer-photo-reads.test.ts` — the pinned contract test (read the P2 assertions; they check substrings you must produce, e.g. `.spec/shared/business/media/web/photo-map.json`, `media/photos/README.md`, and `assignment_manifest_path` absent from planner/derivation sections).

## 4. Change list

The seven doc files named in criteria 1–6. Keep each file's structure; only
the named rows/paragraphs/bullets change. Do NOT touch `contracts.md` (the
planned text isn't in this checkout — verified absent) or
`mockup-composition.md` (keeps `assignment_manifest_path` in Step 6b —
verify it's there but don't edit).

## 5. Rules

- Worktree: `/home/ivan/.akrogon/worktrees/framework/composer-picks-photos-u2`
  (detached at leaf test-commit `19db3b3e`). `bun install
  --frozen-lockfile --backend=copyfile` first.
- Own ONLY the 6 `.md`/SKILL files in section 4. Never touch
  `image-slot-assignment.ts`, `image-prop-wiring.*`, `test/` fixtures,
  `tests/fixtures/image-slot-assignment/pack/`, or any `.test.ts` (all
  worker-1's or A's).
- No `.test.ts` edits. A red planned test with correct docs = report a
  mismatch, don't fix the test.
- Command output only via `akrogon run-check --name <label> -- <cmd>`; cite
  `check <label>: <exit> <path>`.
- One commit; message starts `composer-picks-photos:`.

## 6. Targeted test commands

```
akrogon run-check --name u2-contract -- bun test ./.claude/hooks/tests/composer-photo-reads.test.ts
akrogon run-check --name u2-guard -- bun test ./.claude/hooks/tests/business-read-guard.test.ts
akrogon run-check --name u2-lane -- bun test ./.claude/hooks/tests/batch-size-fit.test.ts
```

`u2-contract` is red before your change (P2 doc pins + reads contract) and
green after. `u2-guard`/`u2-lane` stay green — old keys on units are
tolerated extras.

Expected mid-wave reds (A repairs them on the lane — do NOT touch):
`gate-repair-verdict.test.ts` and `apply-change-routes.test.ts` pin old
keys in their repair fixtures but A's lane commit already updated them —
in YOUR worktree they carry the new photo keys, so they go red on your
reads.repair swap until... they actually go GREEN: your reads.repair swap
makes their new keys pass. (They stay red only for worker 1's lane until A
lands your commit.) Report whatever you actually observe.

## 7. Environment

- Repo `framework` (tamdoma); `bun` on PATH; `bun install` in your worktree.
- Lane worktree `/home/ivan/.akrogon/worktrees/framework/composer-picks-photos`
  is A's — read for reference, never edit/commit there.
- `page-composition.md` has no photo rows or assignments list today —
  you're adding the rows; `template-composition.md` likewise.

## 8. Report

- Commit ID; changed files (path — what/why); `check <label>: <exit>
  <path>` per run-check + ≤10-line failure excerpts; mismatches with the
  smallest brief fix; observed reds in the noted tests; limitations.
