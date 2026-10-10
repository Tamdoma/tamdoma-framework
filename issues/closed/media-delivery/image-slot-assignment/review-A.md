# Review A: image-slot-assignment

Base: 9722632da1f732838e7a627376ec23a97ad38ad5
Reviewed head: 8d9ff79bd (7 commits over base)
Verdict: fix

## Verified

- `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` — 15 pass (worker evidence re-checked by reading the module against it).
- `bun run hooks:selftest` — 3050 pass / 0 fail reported; the 4 earlier `batch-missing-read` failures were repaired in `2ed81961b` by emitting `assignment_manifest_path: null` on create units.
- Recordings: `recordings/audit/output/findings.json` carries all three criterion-8 gaps (`suggestion_only`, `empty_plural`, `missing` on template member `plumbing`) and `assignment_manifest_path` on both `missing_slots` units; `meta.json` records model/date/revision/command. Repair recording writes `images[].media_path` equal to the manifest `source_identity`.
- `gate-repairs.ts` needs no edit — verified `{ ...f }` spread preserves `assignment_manifest_path`.
- Manifest shape matches the design's `{page, section, slot, assigned: {source_identity, derivative_hash, pool_revision}}[]`.
- AREA.md: no AREA.md files in the diff; no index pointers changed. The only doc enumeration (`design-compose-batch` reads list, `page-planner` manifest contract) was updated; `quickref.md` carries no reads enumeration.

## Fixes

### F1 — `checkWired` manifest join never matches template pages

`image-slot-assignment.ts` `checkWired` keys manifest slots as `routeOf(m.page)` (`'/' + page + '/'`) but wired template data lives at `src/data/<family>/<slug>.json`, so `routeOf` yields `/<family>/<slug>/` (e.g. `/services/plumbing/`). The manifest `page` is the bare member id (`plumbing`). Every manifest-declared template slot is therefore reported `missing` even when bytes are wired, halting the build at `IMAGE_SLOT_UNASSIGNED`.

- Source: a real `dev-build-astro` run on any project whose template composition instantiates a family member (the criterion-3/criterion-9 scenario this leaf exists for).
- Consequence: the pre-assembly recheck added by this leaf blocks every template-family build once a manifest exists — the new gate fails all template slots.
- Criterion hit: 3 and 9 (`template entity` naming + recheck only passing when instantiated slots have bytes); the checker's own wired-domain test only exercises custom pages (`pages/<slug>.json`), so the join bug is untested.
- Fix: key the manifest-side join by the page identity the data file carries (stem, or `/<family>/<slug>/` ↔ member slug through the template's `pages[]` set), and add one fixture covering a template-page data file (`src/data/<family>/<slug>.json`).

### F2 — `assign` crashes the audit when no pool map exists

`assignImageSlots` calls `readPoolMap(resolve(input.pool_map_path))` unconditionally; a missing file throws ENOENT, which the audit Step 0 maps to `VALIDATION_BLOCKED` — so a consumer with zero photos (the normal "no supplied originals" case) blocks the entire composition audit, including non-image findings. The brief's design covers an *empty* pool (`empty_pool` code); a *missing* map file is the same state (`entries: []`), not a blocker.

- Source: a real audit run on a project with no `.spec/shared/business/media/web/photo-map.json` (any consumer before photo intake).
- Consequence: the composition slot audit halts on every image-free project — a regression on the existing gate.
- Criterion hit: 4 (empty pool must fail the *slot*, not the audit) and the unchanged non-image checklist rows become unreachable.
- Fix: treat a missing pool map as `entries: []` in `assign` (and, symmetrically, `check`).

## Nits

- N1: `resolveMediaBytes` walks ancestors of `compositions_dir` — harmless but undocumented; a doc comment would settle it.
- N2: U4 worker's first-run claim of "4 pre-existing base failures" was wrong (all were `batch-missing-read` from our diff); no action — repaired in-lane.
