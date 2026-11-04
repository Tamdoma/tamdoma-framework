# Intake: content-unit-change

## Scope

Destination framework. A targeted IA change after content closes retires or adds a unit without making every other unit stale (#516). Left open by satellite-walk-unblock (Off route) for the next door.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#516
- Operator: door pane t5 (herdr-app session infra), 2026-11-03T12:45Z, autopilot switch-on

## Source: Tamdoma/tamdoma-framework#516

# After content phases close, write-content has no route to retire or add one page: apply-change ends LOG_RESIDUE, prep rewrite mode cannot change units[], and a full prep run makes every unit outcome stale

Source: Tamdoma/tamdoma-framework#516
URL: https://github.com/Tamdoma/tamdoma-framework/issues/516

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On blueprint `ecommerce-website`, with the content phases already closed and the workflow at `lens-client-review`, the client removed two gift pages from the IA and asked for a blog. `arch-create-ia`, `arch-create-wireframe` and `test-audit-technical-seo` took the change through their targeted or planning routes. The write-content side could not follow:

- `write-content` dispatched for phase `content-writing` was refused: `skill-not-allowed-in-phase: phase content-writing in blueprint ecommerce-website is assigned to write-batch, not write-content`. It then ran under `content-writing-finalize` with route `apply-change`.
- `targeted/apply-change` edited the pages (gift sections and links removed, `custom-pages/blog.md` written) but ended with `LOG_RESIDUE`. It cannot drop units `pokloni` and `za-muskarce` from `manifest.yaml`, the unit specs and `_batch-assignments.yaml`, and cannot add unit `blog`. Residue as recorded by the hook: "Needs a full prep run (prep/extract-unit-specs, then prep/init-manifest). apply-change cannot run it." and for blog "prep/extract-unit-specs for /blog/ (spec, SEO row, internal links), prep/init-manifest, a write-batch dispatch with units/custom-page, then finalize/sync-manifest".
- Separate: during that run, `batch-lane.ts sync` reported 2 complete and 119 pending. Only 2 of 121 recorded hashes in `unit-outcomes.json` match disk, including pages the run did not touch. The manifest showed `complete` for those units before the sync.

## Location

`write-content` routes `apply-change` and `prep` (rewrite mode); `.claude/skills/write-content/subroutines/targeted/apply-change.md`, `subroutines/prep/init-manifest.md` (Rewrite Mode), `subroutines/prep/extract-unit-specs.md` (Rewrite Mode); `.claude/skills/_shared/scripts/unit-outcomes.ts` `requestIdFor`. Run log: `/.spec/workspaces/website/logs/writing/write-content/2026-10-30-korvat-client-change-r2.md`. 2026-10-30.

## Reproduction

1. Finish content-writing through content-writing-verify.
2. Remove a page from the IA and add a new page (targeted IA change).
3. Run write-content `apply-change` to update the copy: it ends `LOG_RESIDUE` for the manifest retire/add.
4. Prep rewrite mode cannot take it either (see Suspected cause).

Seen once.

## Expected behavior

Not provided.

## Urgency

A 3-page IA change after content forces a full content loop (prep, write-batch, finalize, review, verify) that likely makes every one of about 120 units stale and puts reviewed, approved copy at risk. Until then the manifest still lists two removed pages and lacks the blog page, which development reads. Workaround: defer and run the full loop once before composition maps.

## Suspected cause

Agent view, from reading the installed framework copy (release 7427df845, not the framework source repo):

- `init-manifest.md` Rewrite Mode step 3 leaves `units[]`, `batching` and every other key unchanged, so it cannot retire or add a unit.
- `extract-unit-specs.md` Rewrite Mode step 1 halts `REWRITE_UNIT_UNKNOWN` for an id without an existing spec, so a new page cannot enter through it; step 3 skips `internal-links.yaml`, so removed link targets stay in other units' link maps.
- `requestIdFor` in `unit-outcomes.ts` (line 134) hashes `blueprint`, `output_dir` and `units` (minus `status`), so a full prep run that changes the unit list yields a new request id for every unit.
- `targeted/apply-change` has no lane step for unit lifecycle.

For the 119 pending units: suspected that `content-writing-review` (write-review-copy, 324 fixes in this project) edits pages after write-batch recorded their hashes. Not verified.

Not inspected: whether a full prep run actually re-dispatches unchanged units or only re-records them; the `batch-lane.ts` sync hash comparison.

Related reports: Tamdoma/tamdoma-framework#338 (closed; prep rewrite mode verification, different defect), #291 (closed; retiring an unfinished dispatch record, different). Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-10-28` (limit 20), `rewrite_unit_ids` (limit 10), `retire unit manifest` (limit 10). No covering report.

## Source: operator door pane t5 2026-11-03T12:45Z

I've pulled the latest batch of issues. Spawn slot b (codex) and slot c (pi) consultants,  according to the new herdr-app issue (using you in the new environment), consolidate all of them and then chart them all out. Autopilot mode.

Mid-turn, same pane: Read ~/.config/herdr-app/AGENTS.md <- this is the new herdr-app instructions file.

## Agent findings

