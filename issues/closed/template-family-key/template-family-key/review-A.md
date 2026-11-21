# Review A — template-family-key

Base `70dec25fc2` (origin/main = AKROGON_BASE). Reviewed head `dd55f1b7ac`. Diff: 5 files, +130/−14 — two script changes, one doc line, two test files with planned cases committed before product code.

## What was judged

The whole diff against plan D1–D7, brief done-criteria 1–4, design exclusions (EmDash off-route, `compute-content-batch-assignments.md` label kept, no consumer edits), and `implementation/report.md`.

- `TemplateComposition.key` is additive; `loadCompositions` fills it from the file stem and keeps the `templateType` load rule verbatim — EmDash `readMembership` reads `.templateType` from the same return value and is unaffected (deliberate type buckets, locked design).
- `resolveFamilies` keys sort, `familyOf`, `EMPTY_FAMILY`, `FAMILY_MEMBER_NO_WRITER_PAGE`, `PAGE_IN_TWO_FAMILIES`/`CUSTOM_AND_FAMILY` member lists and the emitted `families` map on `key`. Two files sharing a `templateType` now produce two entries instead of last-writer-wins — the #744 mechanism closed.
- `assignImageSlots` joins `templateEntities.get(t.key)`; `?? []` fallback is inert because every loaded template file is a `families` key (its own stem). `doc.templateType !== null` markers untouched, `check` still expands `t.pages` per file — consistent with per-file membership.
- `page-assembly.md` step-2 `<param>` names the file-basename key; collision-suffix rule and step-1 read kept per plan scope.
- Tests: three planned cases at the real CLI boundary, red on main before product code (logs in plan.md), green on head; `Test-Change:` trailers present in `2e85095aff` (single trailer block, both files). No expectation changed, no fixture weakened.
- Evidence on head `dd55f1b7ac`: `end-c1c3-family-resolver: 0` (19), `end-c2-image-slots: 0` (31), `end-c4-replays: 0` (245), `akrogon verify` receipt green, `hooks:typecheck` clean. Report's claims match the kept logs; all worker worktrees removed.
- No AREA.md in the diff. Doc pages describing the changed behavior were opened: `page-assembly.md` (changed), `compute-content-batch-assignments.md`, `compute-batch-assignments.md`, `coverage.md`, `composition-validator.md`, `whole-skill-default.md` — see N1.
- Grants: none; `check.review` launched no covered operation; nothing to count.

## Fixes

None.

## Nits

- **N1 — type-as-label placeholders survive in reader docs.** `compute-content-batch-assignments.md` prints `{families: {type: [unit_id...]}}` and labels the `family` field "(template type name, family pages only)"; `page-assembly.md` step 1 and `whole-skill-default.md`/`template-composition.md`/`page-planner.md`/`design-create-mockup` docs read `templates/[type].json`. Under the new key the map and file names carry the file stem, not the type. No behavior breaks today: every operative instruction classifies from the resolver's printed output and no path derives a file from `templateType.toLowerCase()` (grepped; the only `.templateType` field reader is EmDash, deliberately type-bucketed). The locked design kept the Step-1 label precisely to avoid staling recordings, and `[type]` placeholders predate the leaf (stem-split files already allowed `templates/<stem>.json`). Promote to Fix if a reader step appears that resolves a template file by the `templateType` field or by lowercasing it instead of by the printed `families` key.
- **N2 — `{ file, key, templateType, pages, doc }` row keeps an unused `templateType` field.** In `image-slot-assignment.ts` `loadDocs` the returned row's `templateType` is no longer read after the join moved to `key` (the live marker is `doc.templateType`). Dead row field, one line of struct noise, no consequence; deferred as churn-averse cleanup, not worth a repair round on a reviewed-green diff.

## Verdict

`nits` — diff correct and minimal, criteria proven on head, evidence complete.

Operator actions: none.
