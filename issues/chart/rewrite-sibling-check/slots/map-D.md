# Map D: rewrite-sibling-check (#617)

Slot D, 2026-11-14, blind. Read-only. Korvat is not on this machine, so the report's numbers (140 siblings, size=321994) are second-hand.

## 1. State at HEAD

Reproduces. `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts` passes 11 of 11, and test 5b pins the refusal as wanted behavior.

- S1 The throw: `.claude/skills/_shared/scripts/batch-size-fit.ts`, `siblingHeroes`, called from `rewriteBatchItems`, reached through `rewriteItemsFor` and `emitDeclared` in `batch-lane.ts`. Every unselected manifest unit with the same route parent and an existing page file must have a section named exactly `hero`, or the whole command stops before any handoff.
- S2 Pages that have no `hero` when written to the framework's own text:
  - `write-content/subroutines/units/product-page.md`: first section is `product-title`.
  - `commerce-functional.md`: `cart-hero`, `checkout-hero` and similar.
  - `legal-page.md`: no section markers at all.
  - `arch-create-wireframe/libraries/ecommerce-section-patterns.md` and `national-section-patterns.md`: no `hero` id. The wireframe is the one source of section names (`write-content/kit/contracts.md`, "Section lists come from the wireframe deliverable").
  - `section-patterns.md` (local) offers `hero-centered` for service and about pages and `hero-minimal` for contact.
- S3 So the defect is wider than ecommerce. A legal page sits under `/` beside about and contact, so rewriting a top-level page on a local site can throw too. Low confidence: one recorded fixture has a legal page with a `hero`.
- S4 The size problem is separate from the name problem. Each rewrite item carries its own copy of every unselected sibling's text, so a batch holds (items in batch) x (siblings) texts. The limit is 10 pages of 28,000 characters (`context-pages.ts`, `PAGE_COUNT`, `PAGE_SIZE`). A flat route with about 140 siblings can pass the limit even with real `hero` sections, for example 100 location pages. Not measured.
- S5 `parseSections` returns a section up to its close marker. A `hero` with no close marker runs to the next marker or the end of the file, metadata included. The payload has no size bound.
- S6 What reads `sibling_heroes`: only the writer instruction in `write-batch/SKILL.md` section Work ("A unit that carries `sibling_heroes` is a rewrite..."), which also makes the worker copy every sibling text into a `## Rewritten units` log section. No script reads the key or that log section. Tests that read it: `batch-lane-rewrite.test.ts` (4, 5a to 5d), `output-dir-identity.test.ts` (one rewrite test), `website-rewrite.test.ts` (c4), `client-voice-spine.test.ts` (rewrite links 1 and 2, on a recorded handoff and a recorded worker log).
- S7 The extraction manifest has no `route` in its schema, so the extraction rewrite gets no `sibling_heroes` (test 5d).

Repeat protection today:

- Create lane: none at write time. `write-batch` and the writer brief have no cross-page rule. The only protection is the review phase `content-writing-review` (`write-review-copy/SKILL.md` Step 4, `lanes/website.md` Process step 1): pages batched by `page_type`, up to 8, distinctive passages carried into the next batch, a repeated passage is a defect fixed in place. It is an instruction to the reviewing agent. No script compares passages across pages. `category-page.md` also tells the writer to keep descriptions unique, and `allocate-area-facts.ts` spreads area facts, not text.
- Rewrite lane: only `sibling_heroes`, a write-time instruction covering the hero of untouched route-parent siblings. `parallel.md` section Selected-page rewrite has no review step. `lanes/website.md` accepts "a unit selection" on the handoff, but no blueprint phase and no `write-review-copy` input key carries one. Two selected pages in different batches never see each other's new text (closed leaf `selected-page-rewrite`, plan note N3).
- S8 The origin does not match the build. `sibling_heroes` came from client-voice-writing R20 and R21 F5: a services hub's rows went stale against its child pages' heroes. The built scope is route-parent siblings, so a hub (`/services/`, parent `/`) gets about and contact, never its children. The closed leaf gives no reason for hero only, for route parent, or for refusing. Ecommerce and size were never discussed there.
- S9 In the #617 case (66 new products selected) the part most likely to repeat is the new pages against each other. `sibling_heroes` excludes selected units, so it protects nothing there.

## 2. Forks

### K1 What happens to `sibling_heroes`

- O1 (pick) Remove `sibling_heroes`, `siblingHeroes`, `routeParent`, `SIBLING_HERO_MISSING` and the `write-batch` rule with its log section. A rewrite item becomes exactly a create item (test 4 already pins that parity apart from this key). Repeat protection comes from the same review pass the create lane uses (K2).
  - Reason: removes three failure classes at once (section name, payload size, unclosed section) and leaves fewer parts. The create lane writes every page with no sibling text, so the rewrite lane ends no weaker than create once K2 lands. S8 and S9 show the part does not do the job it was added for.
  - Cost: removes a refusal, so it goes to the needs sheet. Test 5a to 5d, the `output-dir-identity` assertion, `website-rewrite` c4 and the `client-voice-spine` recorded fixtures change with it (K4). Gives up the write-time hint against untouched siblings' heroes on service sites.
  - Could invite: a rewritten page repeating an untouched sibling, caught only if the review sees that sibling (K3).
- O2 Keep it, read each sibling's first non-breadcrumb section, list siblings once per handoff, cap the text.
  - Cost: more parts and a fixed cap. On a flat product route it still carries 140 texts. The report's own attempt at this failed the size check.
- O3 Skip a sibling with no `hero` (the reporter's patch).
  - Cost: smallest diff, but ecommerce gets an empty payload that looks like protection, and S4 and S5 stay. Also removes a refusal, so also a needs row.
- O4 Narrow the scope (same `page_type`, nearest N). A fixed threshold with no record behind it.

### K2 Does the rewrite procedure get the review pass

- O1 (pick) Add one step to `parallel.md` Selected-page rewrite: dispatch `write-review-copy` route `website` with the selected unit ids after the writer handoffs and before the extraction rewrite. Name the handoff key that carries the selection in the skill's inputs, since `lanes/website.md` already reads one that nothing declares.
  - Reason: this is the create lane's protection, already built, already scoped by `--units` in `check-review-edit.ts`. The closed chart content-unit-change (fork inventory-route, Taken) already said "finalize, review and verify scoped to those units", and the procedure never got it.
  - Cost: one more dispatch per rewrite. Its exit check can stop the run, so it is a change to what blocks and goes to the needs sheet.
  - Could break: ordering against `sync` (pitfall P2).
- O2 Leave review out. The rewrite lane then has no repeat protection at all. Fails the operator's "functionality shouldn't be sacrificed".
- O3 Ship K1 alone now and K2 as a second leaf. Unblocks Korvat sooner, with a gap in between.

### K3 What the scoped review compares against

- O1 (pick) Selected pages only, as `lanes/website.md` says today. Cost: a repeat of an untouched sibling is not caught until a full review. That is the one function given up, and it only ever covered heroes on sites that name them `hero`.
- O2 Selected pages plus untouched pages of the same `page_type`, read-only. Full parity with create. Cost: on Korvat the reviewer reads about 140 product pages per rewrite, and nothing stores the "distinctive passages" to carry forward.
- This is the fork I am least sure of. The door should put it to the operator with K1.

### K4 The recorded fixtures

- `client-voice-spine` rewrite links assert `sibling_heroes.length > 0` and that the recorded worker log lists the hero texts. O1 (pick): edit the recorded handoff and assertions by hand and record the edit, as leaf rubric-content-pin did. O2: re-record with a model run inside N1. O1 costs nothing and the recorded log's extra section harms no assertion once the assertion goes.

## 3. Practitioner questions and pitfalls

- P1 "I rewrote one product and the run stopped naming another product." Removed by K1 O1.
- P2 Review edits pages after the writer's outcome records are taken. `unfinishedUnits` treats a record as complete only while its revisions match disk, so a review edit could void the records and fail the "complete in both manifests" condition of step 3. Removed by placing the review before `sync --units`, the same order the normal walk uses (finalize, then review). The door must prove the order on a fixture.
- P3 The extraction rewrite must run after the review, or page JSON carries pre-review text. Removed by the step order in K2 O1.
- P4 Consumers hold vendored copies. The fix reaches Korvat through the framework update. No live site is migrated. Until then the reporter's local skip patch is the workaround.
- P5 New ecommerce fixture. Today's fixtures are service pages only. Under K1 O1 one test replaces 5a to 5d: rewrite on units with no `hero` section emits items deep-equal to create items. Size needs no new test, because rewrite then measures the same bytes create does.
- P6 If O2 or O3 is taken instead, S3, S4 and S5 each need their own test and stay live for local sites.
- P7 `write-content/kit/contracts.md` "Hero H1 canonical sources" and `check-writing-pages.ts` also mention `hero`, but neither requires the section to exist. Leave them.
- P8 The reviewer, not a word list, judges "repeated passage". Do not add a script comparer. Signpost 4a keeps that judgment with the agent.

## 4. What a fix relies on (prove before handoff)

- E1 `batchItems` in `batch-size-fit.ts` gives rewrite the same item as create (test 4, `website-rewrite` c4).
- E2 `check-review-edit.ts record` and `check website ... --units` accept a selection on the website lane.
- E3 `lanes/website.md` Process step 1 resolves selected ids to pages through `manifest.yaml`. Missing today: a declared handoff key for the selection.
- E4 `batch-lane.ts sync --units` re-evaluates only selected rows (tests 7 and 8). Prove it accepts pages the review edited.
- E5 `emitHandoffs` fit backstop measures rewrite handoffs (no change needed, but it is what catches size from now on).
- E6 `write-review-copy` dispatches as an earlier-phase call from the rewrite walk under the phase-sequence rule, as content-unit-change assumed.
- E7 Tests that must change with the fix: `batch-lane-rewrite` 4 and 5a to 5d, `output-dir-identity` rewrite test, `website-rewrite` c4, `client-voice-spine` rewrite links 1 and 2 plus the two recorded files under `fixtures/client-voice-spine/website/rewrite/`.
- E8 `ecommerce-website.md` principle 14 is the only blueprint text naming the rewrite. It lists prep, rewrite, sync and no review, so it changes with K2.

## 5. Outcomes and overlap

- One outcome: selected-page rewrite works on any site and keeps the create lane's repeat protection. Two changes carry it (K1 removal, K2 review step). Split into two leaves only if the operator answers K1 and K2 differently.
- No open leaf under `issues/open/` touches `siblingHeroes`, `rewriteBatchItems` or the rewrite payload. Nearest: `check-review/review-promise-alignment`, wording in `write-review-copy` about what the edit checker compares. A K2 edit to `write-review-copy/SKILL.md` inputs should land after it or rebase on it.
- Closed and related: `client-voice-writing/rewrite-round/selected-page-rewrite` (built this), `content-unit-change` (the add-pages route #617 used, and the unfulfilled "review scoped to those units"), `trailing-slash-outdir/output-dir-identity` (its test reads `sibling_heroes`).
- Needs sheet rows: remove `SIBLING_HERO_MISSING` (K1), add the scoped review step whose exit check can stop a rewrite (K2), and the K3 choice.
