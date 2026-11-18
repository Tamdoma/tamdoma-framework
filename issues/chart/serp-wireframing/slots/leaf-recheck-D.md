# Slot D leaf re-check: serp-wireframing leaf-review fixes

Read 2026-11-15: the new `ia-page-detail-drop` leaf, all state files, the revised bounds, and the changed briefs and designs. Seven defects. The order change, the trust criterion, the K12' rule, the worker ownership and the re-entry line are correct. The N11 parts add up to 23.

## R1. The 12-read subset leaves the later Buffalo stages undefined (wireframe-evidence criteria 1, 3, 7 against skill-revamp criteria 1 and 10, e2e criterion 1)

- Fails: evidence parses 12 service reads of the Buffalo office. skill-revamp still runs "on the Buffalo fixture" with "every page with a read or route facts". Every other Buffalo page has a saved read and no digests. Prep then lists each one as `THIN_READ` and never closes, or the state is not defined at all.
- Cited: wireframe-evidence brief, criterion 1. wireframe-skill-revamp brief, criteria 1 and 3. `forks/stops-locks-trust.md` Second fill, K3'.
- Repair: name one Buffalo scope for the evidence, wireframes, SEO planning and write-content prep stages: the pages of those 12 reads plus the pages with no read. The skill-revamp design says how prep is held to that scope.

## R2. skill-revamp criterion 6a contradicts criteria 1 and 2

- Fails: 6a places no section for a lock whose service has no record offering. Criterion 1 requires every dropped lock to carry `source_tier: lock` and its four counts. Criterion 2 refuses a drop the counts do not back as `UNADDRESSED_LOCK`. A conflict drop has no counts.
- Cited: wireframe-skill-revamp brief, criteria 1, 2, 6a. `forks/evidence.md` Second fill, K12'.
- Repair: a conflict drop is an `omission_waivers` entry with tier `client_fact` citing the record path. Criteria 1 and 2 allow that entry beside the counted one.

## R3. seo-planning-narrow bound of 5 is short for criterion 3a

- Fails: the schema-spine driver takes one `--stage` per run: `producer-local`, `producer-national`, `producer-ecommerce`, `worker`. The worker reads the recorded local plan, so all four re-record. With the three ia-spine planning runs that is 7 cases.
- Cited: `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts`, header.
- Repair: bound 7.

## R4. e2e bound of 3 is short for criterion 2

- Fails: no driver chains IA `targeted`, the wireframe add, SEO planning and write-content prep, and e2e builds no machinery. That is four stage captures.
- Cited: `standing-design.md`, the machinery line. serp-wireframe-e2e `readiness.yaml` bounds.
- Repair: bound 4. With R3 the N11 ask becomes "yes 26".

## R5. readers-move has no criterion for the composition-spine re-record (medium confidence)

- Fails: the leaf edits `page-planner` and write-content prep. `record-composition-spine.ts` records write-content prep, write-batch, the planner and `design-compose-batch`. The stop line forbids a run outside the criteria. I did not find that fixture's re-record rule.
- Cited: `.claude/workflow/scripts/record-composition-spine.ts`, header.
- Repair: add a criterion in the form of seo 3a, or state why the recording stays valid. The fifth case in the bound of 5 covers it.

## Low

- R6. wireframe-evidence design, "Depends on": still says ia-skill-revamp (blocked-by) and names only `facts/services.yaml`. Change to ia-page-detail-drop and add the record offerings, as the brief does.
- R7. skill-revamp criterion 9 bans "degraded success" under `arch-create-wireframe/`, while K2a' keeps the degraded path in `definition/section-skeleton.md`. Say that path stays. Also ia-page-detail-drop counts "capture-driver runs", but IA capture is the `keyword-intent` README steps. Say one README capture run is one case.
