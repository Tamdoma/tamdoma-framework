# Worker brief fix-4: call-site documentation and blueprint bindings for the repaired entry chain (check.fix repair, review items B F1/B F2/B F4/B F6/A F1/A F3 tails)

## 1. Goal

Repair the documentation half of the review findings: every real invocation of the build entry and the derivation runner must pass the inputs the production chain now requires, so the documented commands match the repaired product behavior. Plan corrections 1, 2 and 4 in `plan.md` `## Implementation notes — check.fix corrections, 2026-11-25` are the binding record.

IMPORTANT sequencing note: the product repairs (worker fix-3) land BEFORE you start — the entry accepts `--bundle-root`/`--map-path`/`--design-system`/`--component-map`/`--embed`, forwards producer inputs to a `map`+`publish` pair, and runs a legacy mode when writer/compositions are both absent. Read the landed `build-entry.ts` usage block first and document what it actually accepts.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts` — all pass (26+; read the test first — it pins entry tokens, writer/compositions presence in build-verify lines, and write-back absences; your edits must satisfy every pin).
2. `bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts` — passes, including the new producer/legacy repro tests (they pass `--component-map`; your doc edits must not contradict the CLI).
3. No sentence anywhere in the edited files instructs a derivation invocation that omits `--component-map` on a composition lane, and no documented entry invocation omits the component-map input where compositions are passed.
4. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` — the LANDED usage/flags (source of truth)
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — landed runner flags
- `.claude/hooks/tests/page-data-build-entry-docs.test.ts` — the pins you must satisfy
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-B.md` — B F1/F2/F4/F6 and "Handed to A"
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-a.md` — A F1/F2/F3

## 4. Change list and needed interfaces

You own exactly these files (do not touch tests, scripts, or other docs):

a. `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — the Step 1 entry command gains: `--component-map <component_library_path>/_component-map.json` (note: the input is the library DIRECTORY per its existing description users; check how other consumers reference the html vs the json — the derivation flag needs the json file inside it), `[--bundle-root <mockup_bundle_path>]`, `[--design-system <design_system_path>]`, `[--map-path <site_media_map_path>]` when that input exists in the skill, and the `[--embed <note.json>]...` line. Declare any missing inputs in the frontmatter `inputs` block (`component_library_path` already exists — verify; `design_system_path`/`mockup_bundle_path`/`site_media_map_path` as needed). Where `--analytics`/`--forms` were already documented, keep them.

b. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 15 entry invocation: the writer/composition pair passes ONLY when both inputs are bound; when neither is bound the command omits them (legacy lane); exactly-one-bound is an input error to fix upstream, not a command variant. Pass `--component-map`/`--bundle-root`/`--design-system`/`--embed` with the same input-conditioned bracket style the doc already uses for optional inputs. IMPORTANT: do NOT touch the offer-lane invocation, and do NOT touch Phases 4C/4D/4D.5 media-integration content (A F3's draft-fallback correction is scoped to what is needed for the build lane only — check what plan correction 4 says: the fallback narrowing may require small edits in Phase 3D/4D if they reference the draft fallback for the derivation-owned lane; read the plan note and apply only what it sanctions).

c. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — the commands-block entry invocation gains the same new flags as build-verify (keep it consistent).

d. `.claude/workflow/orchestrator/parallel.md` — the rewrite-lane entry invocation gains `--component-map` (and the optional producer inputs if the lane has them — judge from the lane's documented inputs; smallest correct edit).

e. `.claude/skills/dev-build-astro/subroutines/prep/derive-page-data.md` — the derivation runner example drops the brackets around `--component-map` (required for composition lanes; the runner halts without it now), and the `component_map` input frontmatter moves to required or the description states it is required for composition lanes — match the frontmatter conventions of the file. Judge: if `_secondary-units.txt`-only lanes exist without compositions… no — compositions is itself required input here; simply make component-map required and document the halt.

f. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — same fix for the direct-run derivation example (~line 132-138). NOTE this file's `component_map` input is a DIFFERENT object (mockup-analysis output) — do not confuse them; the derivation flag needs the design component-map path. Declare or reference the correct input (`component_library_path` or the design deliverables path used in the file's other steps — read the file).

g. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — check whether it documents any derivation invocation; if yes, same `--component-map` fix. If not, leave untouched.

h. The three website blueprints `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`:
   - `development-build-verify` inputs gain bindings: `component_library_path`, `design_system_path`, and `bundle_path` — match how the SAME blueprint binds these for other steps (e.g. `development-render-verify` binds `component_library_path`/`design_system_path`). The bundle contract is settled: the publisher reads `<bundle root>/assets/provenance.json` (see `.claude/skills/_shared/scripts/mockup-bundle.ts` `resolveReviewedBundle`), and `design-create-mockup` writes exactly that under its deliverable root — so bind `bundle_path` to the blueprint's mockups deliverable dir (the same path the blueprint's artifact table lists for `design-create-mockup`, e.g. `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`). If a blueprint's mockups deliverable path differs, use that blueprint's own path.
   - `site-review` / lens fix-loop steps: add the writer/composition input bindings per review item B F4, mirroring how the build steps bind them (`writer_content_path`, `composition_maps_path`).

i2. `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` and `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — their embedded build-entry verification invocations gain `--component-map <component_library_path>/_component-map.json` (and the optional producer inputs if those rounds carry them; judge from each file's documented inputs) so criterion 3 holds on every documented invocation. Smallest correct edit; do not restructure the round text.

i. `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — read whether it still documents a pre-build CSP step that contradicts the entry-owned compile; correct minimally ONLY where it instructs the build owner to compile before the build (the freshness-recovery instructions in post-build-gate already point at the entry).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, any `.ts`/`.js` script, `extract-template-family.ts`, or the publisher.
- Do NOT touch `rebuild.md`, the deploy/handover docs, `offer-data-extraction-prep.md`, or the offer lane — frozen.
- Do NOT rewrite prose wholesale — smallest correct diffs per file.
- Never run `git stash`; set work aside as a WIP commit and `git reset --soft <creation commit>` before returning, making one commit total.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read landed `build-entry.ts` usage + the docs test pins. (No edits yet.)
2. Edit build-verify.md, post-build-gate.md, parallel.md, whole-skill-default.md Phase 15 (and the correction-4 narrowing if sanctioned).
3. Edit prep/derive-page-data.md, content-extraction.md, page-assembly-finalize.md as scoped.
4. Edit the three blueprints.
5. Run the two test files and typecheck; iterate.

Advisory size: about 8-10 files, under 80 turns. The behavioral test file spawns real astro builds — a full run takes minutes; run it in the foreground with a long timeout.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts
bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Never `akrogon verify`.

## 8. Done-when, evidence and report

All criteria green, one commit on top of your worktree's creation HEAD (read it with `git rev-parse HEAD` before starting), reported back with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
