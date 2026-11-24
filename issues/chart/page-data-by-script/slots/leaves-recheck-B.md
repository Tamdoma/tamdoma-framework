# Leaf recheck return, slot B (page-data-by-script, 2026-11-24)

Checked on framework main cd021adb3d. Buffalo is `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` at 6159d9942, working tree, read only. Disagreements only. Paths under `.claude/skills/` are written from the skill name. `T/` is `.claude/hooks/tests/`.

Each finding gives evidence, then the consequence if the draft is built as written.

## 1. Intermediate state (correction 4)

### F1. Template pages fail a blocking gate once build-entry lands

- Evidence: `dev-build-astro/scripts/verify-composition-coverage.js`, template lane: `if (!Array.isArray(entry.blocks))` pushes `missing required blocks[] array` as a violation when `strict`. Strict is the default (`!args.includes('--no-strict')`). `dev-build-astro/verification-gates.json` gate `composition-coverage` passes no `--no-strict` and binds routes `default`, `build-verify` and `page-assembly-finalize`. A scratch run on an existing fixture with `blocks` removed from a template hero entry exited 1 with that message.
- The design gives this script to the switch leaf (design.md "Q6 shape readers"), which is deferred. The design also says "No `blocks[]` beside typed props".
- Consequence: after page-data-build-entry, every new walk with a template family stops at `page-assembly-finalize`. No repair path can add `blocks`, because the derivation owns the files.

### F2. The kit reader returns nothing for derived prose, with no error

- Reader and field: `sectionParts` in `dev-build-astro/kit/section-content.ts` reads `entry.blocks[]` and keeps a block only when `content` is a string. `sectionBody` and `sectionProse` call `sectionParts`. With no `blocks` all three return empty and throw nothing.
- Atoms mode also needs `blocks[].shape`: `page-assembly.md` "Named Template Types" filters `data[consumerId].blocks` by `shape`.
- Today's guidance forbids the typed path: `dev-assemble-batch/SKILL.md` says all block access goes through the helpers and a page file never reads `block.items`, `block.intro`, `block.outro` or `entry.body`. `page-assembly.md` "CUSTOM Pages" says all `blocks[]` entries must be rendered. `kit/contracts.md` Section A says every section entry contains `blocks[]`.
- Size on Buffalo: 64 of 181 composition sections are `body-prose`. Binding props that hold prose: `content` 88, `intro` 42, `body` 30, `outro` 14.
- The design contradicts itself here. "Q1 (c)" says `toBlock` and `sectionParts` are deleted. "Q1 reader" says they stay and that the prose-units kind "uses the same `{heading?, content}` block shape the reader already parses". The reader finds that shape only under the key `blocks`.
- Consequence: an assembler following guidance renders these sections empty. The first check that can see it is render coverage at `development-render-verify`, whose repair is `dev-assemble-batch` with the same guidance.

### F3. Render coverage and the EmDash seed read fields the draft does not promise

- `_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`: an entry is bound only if it has a string `sectionId` (`ENTRY_ENVELOPE_KEYS` holds `sectionId`, `parseStatus`, `component`). An unbound leaf that matches no vocabulary role and no link pattern returns `unclassified`, which fails the route. No draft says whether derived entries keep the three envelope keys. Read from code, not run.
- `dev-build-emdash/scripts/lib/offer-content.ts` `mapRowFields` copies only `row.fields` names from the block map. The block map is generated from `SECTION_SHAPE_VOCABULARY`, which derivation criterion 1 leaves unchanged. Role `list-items` has no `intro` or `heading` field.
- Consequence: a typed prop whose name is not a vocabulary field drops out of an EmDash seed with no halt. Build-entry "Consumers" covers the paths these scripts read, not the fields.

### F4. Selected-page rewrite breaks, and it is the only place the new review check acts

- `.claude/workflow/orchestrator/parallel.md` "Selected-page rewrite" step 3 runs `batch-lane.ts rewrite` on the extraction manifest with `--units` set to the extraction rows of changed writer pages. Build-entry criterion 5 leaves no such rows. `_shared/scripts/batch-lane.ts` `selectUnits` fails with `unmatched rewrite unit_ids` or `empty rewrite unit_ids`. Step 5 runs `approved-page-data.js save`, then a plain build.
- `test-verify/subroutines/verify/finished-site-review.md` "Step 3: Findings and site-review.json" sends every `write-batch` cause through those steps 1 to 5.
- No handed leaf owns `parallel.md`. Its edit sits in the deferred removal leaf.
- In a first walk the copy review runs before compositions exist, so derivation criterion 8 passes by its "no compositions" rule. Its only live use is step 2 of this procedure.
- Consequence: a copy fix after client review, the #823 case, cannot run as documented for as long as the later issue waits.

### F5. The extraction phase stays in every blueprint with zero units

- `.claude/workspaces/website/blueprints/local-business-website.md` keeps phase `development-data-extraction` (`skill: dev-extract-batch`, `parallelizable: true`) and `repairs_with: dev-extract-batch` on `development-foundation-data-verify`. The ecommerce, national-brand and advertising-landing-page blueprints and `_template.md` name the skill too.
- After the custom leaf every page class is derived, so the phase has no units on any site. I found no zero-batch rule in `parallel.md`, `batch-lane.ts` or `compute-content-batch-assignments.md` (Step 3 computes `total_batches = ceil(total_agent_units / batch_size)`).
- Unobserved: what the orchestrator does with a parallel phase that has zero batches. My one probe failed on an unrelated registry error.
- Consequence: build-entry's implementer must decide this with no criterion and no ownership of the blueprints.

## 2. page-data-derivation

### F6. The leaf cannot land green alone (criterion 9)

- `T/extract-template-family-spine.test.ts` runs the extractor on spine inputs, compares bytes with goldens in `T/fixtures/composition-spine/extract-script/`, then requires `verify-composition-coverage.js` to exit 0 on that output. F1 shows that exit is 1 without `blocks[]`.
- `T/heading-only-extraction.test.ts` ("extracts the heading alone and ordered steps, then coverage and the extracted-entry check pass") chains extractor, coverage exit 0 and `check-extracted-entries.js` exit 0.
- `T/template-shared-source.test.ts` copies `test/extract-template-family-fixtures/pass-template-shared-source-slices/expected`, a golden this leaf regenerates, into a project and requires coverage exit 0.
- `T/reader-consistency.test.ts` ("batching boundary") requires extractor output byte-equal to committed fixture data that later steps in the same file feed to coverage and assembly.
- Also running the extractor: `T/website-writer-context.test.ts` (two "output is identical" tests), `T/media-intake-spine.test.ts` (two family tests), `.claude/workflow/scripts/run-extract-worker-reads-proof.ts`.
- The design owns only `verify-extract-template-family-fixtures.ts` and the goldens under `test/extract-template-family-fixtures/`. Criterion 9 says "the composition spine passes unchanged".
- Consequence: `hooks:selftest` goes red when this leaf lands, and the fix is in `verify-composition-coverage.js` and `check-extracted-entries.js`, which the design gives to a deferred leaf. Either those two readers move into this leaf, or the leaf must state an output those readers accept.

### F7. `family-membership.ts check` refuses Buffalo on main (criterion 2, correction 3)

- Run inside the Buffalo checkout with the criterion's inputs, main's resolver exits 1 with 16 `WIREFRAME_PATH_INVALID` errors. Detail: `wireframes/briefs/home/locations/buffalo-ny/alden.yaml: evidence.borrowed_from: unknown key; allowed kind, read, call; rerun wireframing`.
- Cause: the stem gate (commits 83d9a4eea3, 79ddb36cf2) opens `<compositions>/manifest.yaml`, follows each `wireframe_path` and reads the wireframe set. Commit d811524670 removed the borrows key Buffalo's briefs still hold.
- The same call on a scratch copy of `templates/`, `custom/` and `_secondary-units.txt` without the compositions `manifest.yaml` exits 0: 10 families with 123 members, 6 custom, 2 secondary.
- Both readiness proofs say "members from pages[] not the resolver", so this was never run.
- Consequence: a snapshot copied as the folder stands gives no members. The criterion must say the compositions `manifest.yaml` is left out, which turns the stem gate off for the snapshot. The check mode of criterion 8 needs members too, so on a tree like Buffalo's it would fail a copy review for a wireframe reason.

### F8. Nothing says where a prop's kind comes from (criterion 1)

- Buffalo bindings are bare `{ref}` or `{literal}` under 23 prop names: `heading` 180, `content` 88, `items` 59, `intro` 42, `body` 30, `ctaText` 24, `ctaHref` 24, `outro` 14, `steps` 10, `groups` 3, and others. No binding carries a kind.
- `_shared/schemas/section-shape-contract.ts` lists fields per role and has no kind per prop name. Criterion 1 keeps it unchanged.
- Consequence: the implementer must invent a prop-name-to-kind table, a second vocabulary beside `SECTION_SHAPE_VOCABULARY` (signpost 3a), or infer kind from content, which cannot tell `content`, `body` and prose units apart.

### F9. "A collection whose item needs a body" has no source (criterion 5, correction 2)

- `section-shape-contract.ts` role `list-items`: fields `items[].title` and `items[].description`, `required_fields: []`. Bindings declare prop names only.
- Consequence: the rule cannot separate the 39 title-only sentence items from a list that is title-only by design, such as a list of service names. Built as written it halts every plain bullet list or none. The criterion must name the field that decides, for example the component's Props.

### F10. `parseRef` already has a home (criterion 1, signpost 3a)

- `_shared/libraries/binding-resolution/index.js` exports `parseRef`, `resolveRefTargets`, `blankShownCovered` and the unit inventory. `check-extracted-entries.js` and the composition candidate-binding check use it.
- The draft puts the ref fragment and the unit-to-prop rule in a new module under `_shared/schemas/` and does not list the library as owned or consumed.
- Consequence: two definitions of the ref grammar and the unit inventory, or an edit outside ownership.

### F11. Smaller mismatches

- Criterion 3 says "none both in a typed prop and in a block". The design says no `blocks[]`. The criterion should name one output shape.
- Criterion 8 and "Interfaces" list landing and pitch as the unchanged lanes. `write-review-copy/scripts/check-review-edit.ts` has a fourth lane, `satellite`, and the website record now carries `input_hashes` and `blank_sections`.

## 3. custom-and-status-page-data

### F12. The status pages are in no member set (criteria 3 and 4)

- Buffalo's writer `manifest.yaml` has 0 mentions of `thank-you` or `form-error`. `_secondary-units.txt` holds `privacy` and `terms`. `custom/` holds six compositions. The resolver output in F7 lists neither page.
- The files exist: `custom-pages/thank-you.md` and `form-error.md`, frontmatter `page_type: custom`, `route: "/thank-you"`. Buffalo's `route-facts.yaml` plans both routes as `template_type: SECONDARY`.
- Derivation criterion 7 takes `route` and `slug` from manifest `units[]`.
- Criterion 4 halts on "a planned status route with no writer page", but the derivation has no list of planned status routes. Form entries exist only at `page-assembly-finalize.md` "Step 8: Emit Status Pages", after the data step. `route-facts.yaml` is not in the snapshot list.
- Consequence: criterion 3 cannot be shown through the membership path, and criterion 4 has nothing to compare against. The leaf must name the lookup (fixed path or manifest unit) and the source of "planned".

### F13. Narrowing `STATUS_COPY` here strands form sites until build-entry

- `dev-build-astro/scripts/generate-status-pages.mjs` seeds a data file only when it is absent (`unsatisfied.length > 0 && !fs.existsSync(dataPath)`). This leaf limits that seed to `/404` and un-authored offer receipts.
- No walk calls the derivation until build-entry lands.
- Consequence: between the two landings a walk with a form has no `/thank-you` data and no seed, and stops at Step 8. The narrowing belongs to the leaf that wires the derivation into walks.
- The "Consumers" note leans on self-tests D, G and N. `package.json` has 0 mentions of `generate-status-pages`, so no verify chain runs `--self-test`.

## 4. page-data-build-entry

### F14. `rewriteDataFiles` rewrites more than page data (criterion 3, correction 1)

- `dev-build-astro/scripts/site-media-publisher.ts` `rewriteDataFiles` walks every `.json` under `src/data`, or under `src/offers/<slug>/data` for an offer.
- `T/media-intake-spine.test.ts` ("map, publish, check and the offer lane run real") asserts `published.rewritten` holds four `pages/home.json` rows and `{ file: 'shared/site-chrome.json', from: '/images/logo.svg', to: '/media/brand/logo.svg' }`.
- Criterion 5 keeps `prep/shared-data-prepass`, which writes `site-chrome.json`.
- The design sentence reads "instead of the publisher rewriting `src/data`".
- Consequence: built from the design sentence, shared chrome keeps a `/images/` literal and the publisher's `check` goes red. Built from criterion 3, the function must split files, and "page data file" has no definition yet. Use the owned-file list of criterion 2.

### F15. Two more writers change page data after the data step

- `phases/media-asset-integration.md` Steps 4, 5 and 4B write `galleryImages`, `heroImage` and `backgroundImage` into page data.
- `phases/team-data-integration.md` Step 5 "Map Providers to Location Data Files" writes `providers`.
- `phases/content-extraction.md` Steps 5 and 6 call them. `finalize/coverage.md` Step 4 says the snapshot "includes the integrated gallery, hero-image and provider data".
- "Owned" names "media integration lookups" with no criterion. Team data is not named in any leaf.
- Consequence: a derivation that owns and rewrites each page data file on every build erases `providers` and the gallery and hero fields on the next build, with no halt. Same class as #835.

### F16. The deploy path still ships stored data

- `dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` runs `bun run build` in a detached worktree. `deploy-core.ts` halts unless the package script contains `astro build`. `admin-client-handover/scripts/run-client-handover.ts` runs `bun run build`. Criterion 4 keeps all three on plain `astro build`.
- Documented build calls outside the owned files: `test-verify/subroutines/verify/remediation-coverage.md` ("Run `npm run build`") and `parallel.md` "Selected-page rewrite" step 5.
- Consequence: a writer change made after the last build-entry run deploys stale, which is the #823 failure. Criterion 1 covers only "the next run of the build entry command". "Every phase and gate calls it" has no cheap proof. A no-write derivation check before deploy would close the gap.

## 5. Signpost 5a, tests each leaf makes redundant

The three briefs repeat the 5a sentence and name no test.

- T1, page-data-derivation: in `T/extract-template-family-spine.test.ts`, "extracted data matches the recorded goldens and passes render coverage" and "a child-links table extracts as child-listing items" repeat what the regenerated goldens and the criterion 4 case prove. The extractor step of `T/heading-only-extraction.test.ts` and the byte compare in `T/reader-consistency.test.ts` "batching boundary" repeat it too. Their coverage halves test the gate and stay until F6 is settled.
- T2, custom-and-status-page-data: none found. The `check-extracted-entries.js` tests for custom and secondary pages stay while that script still runs.
- T3, page-data-build-entry: criterion 5 leaves `check-extracted-entries.js` with no caller in any walk. That makes redundant `test:check-extracted-entries` (53 cases), `T/extracted-entries-regressions.test.ts`, `T/joint-step-order.test.ts`, `T/landing-label-coverage.test.ts`, the checker step of `T/heading-only-extraction.test.ts` and stage 7 of `T/composition-spine.test.ts`.
- T4, page-data-build-entry: if the mirror write moves into the derivation, `approved-page-data.js` keeps callers only in `parallel.md` step 5 and `finished-site-review.md`. `test:approved-page-data` (3 cases) and `T/approved-render-coverage.test.ts` then test a script the build no longer uses.
- T5, page-data-build-entry: criterion 3 changes the `rewritten` assertions in `T/media-intake-spine.test.ts` and two tests in `T/site-media-publisher.test.ts` ("...publishes and rewrites data", "publish copies each destination once, rewrites data files and sweeps only owned media").
- Conflict: build-entry "Exclusions" sends deletions to remove-agent-extraction, which is deferred. So T3 and T4 stay in the suite for as long as the later issue waits. That is the growth 5a exists to stop.

## 6. Not observed

- Zero-batch behaviour of the orchestrator (F5).
- `check-extracted-entries.js` on data without `blocks`.
- `mediaSource` gallery handling (custom criterion 5). The `--landing-census --offer-slug` form exists in `family-membership.ts`.
- Whether a committed recording replays a read of `content-extraction.md`. Three recordings mention the path inside other text only.

## 7. What to change before handoff

- D1. Do not hand page-data-build-entry now. F1, F2, F4 and F5 show that every new walk breaks from its landing until the deferred leaves land, and N3 may hold those for a long time. Hand it with the later issue. #835 then stays open until that issue.
- D2. page-data-derivation needs F6 settled before it can pass verify: move the two readers in, or state an output they accept.
- D3. Fix the derivation criteria the implementer cannot build from: F7 (snapshot members), F8 (prop kind source), F9 (body rule), F10 (`parseRef` home).
- D4. In custom-and-status-page-data, move the `STATUS_COPY` narrowing to build-entry (F13) and name the status page lookup and the planned-route source (F12).
- D5. When build-entry is handed, add criteria for F14 and F15, and let it delete T3 and T4 itself.
