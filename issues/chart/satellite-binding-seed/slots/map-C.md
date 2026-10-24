# Opening map — seat C (issues #381–#386)

Evidence tier: every code claim below is better-than-training (inspected on this repo's main @9586d0127), except items marked model-knowledge. Consumer captures and consumer file states are unverified report content, not in this repo.

## #381 — Rendered-review rubric fails the renderer's own hero scrim

**Real on main today.** `rendered-satellite-review.md` ("Text over photos") still passes text over a `hero-background`/`section-background` photo only under an opaque `bg-surface-card` wrapper with the stamped `surface_foreground` pair, and still says a translucent scrim fails. The renderer source (now 1.11.0, `RENDERER_VERSION` in `render-sites.ts`) still paints `.hero-scrim { background: rgba(0,0,0,.65); --fg-heading:#fff; --fg-muted:#fff }` in `templates/styles.ts`, wraps hero title+lede in it via `text()` in `scripts/render-page.ts`, and `check-colour-allowlist.ts` `isHeroScrimRgba` accepts exactly that value. A grep for the opaque-only wording across skill markdown finds this one rubric line only. No active leaf delivers this: `declared-pair-parse` removes a declared-pair check in the audit's `contrast-core.ts` (code, different layer), `renderer-pair-release` touches `assertSemanticCarrierPair`. Neither edits the model-facing rubric.

**Forks**

- F381-1 Which side is wrong?
  - O1 Rubric accepts the renderer's fixed scrim as a passing backing when the PNG reads clearly. Pick. White text on 65% black over the worst case (white photo) composites to roughly 7:1 (model-knowledge arithmetic, cheap to probe), so the scrim cannot produce an AA failure. Cost: one rubric section. Risk: the rubric now names a renderer detail and can drift again at the next hero change.
  - O2 Renderer returns to the opaque card. Undoes the #366/#371 photo-led hero, needs a new frozen version and a consumer re-render, and makes every hero look boxed. Reject.
  - O3 Rubric drops the text-over-photo rule and trusts measured contrast. The audit's rendered measurement may not composite text over an image plus scrim, so this could remove the only check that sees the actual pixels. Reject unless a probe shows the audit measuring it.
- F381-2 How wide is the exception? The rubric line covers `section-background` too, but the scrim exists only for the hero (`render-page.ts` section path goes through card wrapping, needs one read to confirm). O1 name only `.hero-scrim` (pick). O2 any renderer-painted backing. O2 invites future translucent treatments to pass unjudged.

**Practitioner questions**

- Q381-1 Does the audit's measured contrast (`contrast-core` path) compute anything sensible for hero text over the scrim plus photo, or does it skip it?
- Q381-2 Is `section-background` text still on an opaque card in the current renderer, so the strict wording stays correct there?

**Pitfalls / removers**

- Rubric and renderer drift again on the next hero change. Remover: write the rubric rule against the stamped backing (markup shows `.hero-scrim`), not a copied CSS value, and add a done-criterion that `hero-photo.test.ts` and the rubric name the same backing.
- Review outcomes vary by reviewer until shipped (round 3 already deviated). Remover: none but shipping.

**External needs.** The rubric is model-facing. Recordings exist that feed this subroutine (`run-unit-outcome-proof.ts` objectives cite the injected `rendered-satellite-review`; variant-count-proof transcripts carry it). If those replay, editing the rubric forces a paid re-record of that stage. Confirm replay scope before landing. It is not the `homepage-variety` unit `homepage-chain-recording` records, so no collision expected with that leaf's grant.

## #382 — Phone menu toggle lands on the brand (renderer CSS)

**Real on main today.** `templates/styles.ts` phone band still has `.site-menu[open] { position: fixed; inset: 0; z-index: 60; flex column }`, `align-items: center` for `brand-center`, summary first in the column, no background or top offset on the toggle row. Same code as the reported 1.10.3; 1.11.0 did not change it. The test gap is visible in `test/phone-chrome.test.ts`: the open-menu eval asserts links do not overlap the toggle, and the brand-fit eval runs with the menu closed. Nothing asserts toggle against brand in the open state. Routing is as reported: the rubric's table sends any other P1 fail to `page_content`, which has no renderer repair route. No active leaf covers this CSS.

**Forks**

- F382-1 Geometry fix.
  - O1 The open panel paints an opaque background over its full fixed box including the toggle row, and the per-variant `align-items` overrides are deleted so the close toggle sits in one fixed corner. Pick. It removes the whole overlap class (whatever is under an opaque full-screen menu cannot collide) and deletes rules instead of adding offsets. Cost: small CSS change. Risk: `menu-drawer` gains a full-width backdrop beside its 22rem nav, changing that variant's look; check no profile contract promises a see-through drawer surround.
  - O2 Panel starts below the header using the measured offsets (`header-measurements.json` / `--pinned-offset`). Needs a height source that also exists for static headers and the topbar variant, and keeps a per-variant table in play. More moving parts for the same outcome.
  - O3 Summary stays in header flow, only `::details-content` goes fixed. Toggle never moves, but the panel top still needs the header height, and stacking against the z-50 sticky header gets harder. Same dependency as O2 with a better story.
- F382-2 Review routing for renderer defects. O1 Leave `page_content` (pick for the renderer leaf itself; the fix makes the finding disappear on upgrade). O2 Add a renderer-defect route to the rubric and verify so it halts as "upgrade needed" instead of `PAGE_CONTENT_REPAIR_REQUIRED`. O2 is model-facing and also fits #381/#383 findings; it belongs with #381's chart if taken, not inside a CSS leaf.

**Practitioner questions**

- Q382-1 Does the nav panel already carry a stamped background class in markup (then only the toggle row is bare), or is the whole open box transparent?
- Q382-2 The topbar (`pinned-bar`) carries its own `.site-menu`; does the same fixed box apply there and collide with the topbar brand?
- Q382-3 Which version takes this fix: `renderer-pair-release` is already freezing the next one. Whose freeze wins, or do the two changes share one version (scope change to that leaf's brief)?

**Pitfalls / removers**

- Third overlap in the same spot (#373 fixed links, broke brand). Remover: extend the existing open-menu eval in `phone-chrome.test.ts` with a done-criterion probe: open state, all 4 header variants × 3 menu styles × longest brand, toggle rect must not intersect brand/logo rect unless the brand is fully covered by an opaque panel background.
- Frozen-version race with `renderer-pair-release`. Remover: one chart-level rule that exactly one freeze ships these renderer changes, sequenced after that leaf lands.

**External needs.** None inside the framework. Consumer networks only heal after a human runs the renderer `--upgrade` and re-runs rendered review (a paid model stage in the consumer).

## #383 — Doubled apostrophes from the hand-rolled frontmatter parser

**Real on main today.** `parseFrontmatter` in `scripts/site-dist.ts` splits lines, strips one outer quote pair with `slice(1, -1)`, and never unescapes `''`. The writer `serializeMarkdownDocument` in `content-weaver-contract.ts` uses `yaml.dump`; the same file reads with `yaml.load` (`parseMarkdownDocument`). `site-dist.ts` already imports js-yaml (`dumpYaml`), so no new dependency. `parseFrontmatter` is bundled into the frozen `renderers/1.11.0/render.js`, so the fix needs a new frozen version. The other two `FM_RE` users (`homepage-design-render.ts` `homePageBody`, `photo-gate.ts` `pageBodiesBySlug`) read only `slug` plus body; slugs cannot carry quote escapes, so `site-dist.ts` is the only broken reader. `content-length-caps` touches `assemble-page.ts` and schemas but not the serializer or this parser. Not delivered.

**Forks**

- F383-1 Fix which side, and how deep?
  - O1 Reader parses with js-yaml `load`, then validates the 5 required keys (`slug, kind, url_path, title, meta_description`) are non-empty strings, halting `CONTENT_FRONTMATTER` as today otherwise. Pick. One parser for the whole system removes the class (single-quote escapes, double-quote escapes, folded scalars). Risk to probe: js-yaml types values (`title: 2026` becomes a number, an unquoted date becomes a Date) where the line parser always produced strings; the string validation must catch these instead of stringifying garbage. Weaver `Frontmatter` is arbitrary JSON, so extra nested keys load fine and stay ignored, same as today.
  - O2 Reader keeps the line splitter and adds unescaping. Preserves string typing exactly, but block and folded scalars stay broken; acceptable only because the writer uses `lineWidth: -1`. Fragile against hand-edited frontmatter.
  - O3 Writer forces double-quoting in `yaml.dump` so `''` is never emitted. Strands every page file already written in consumer repos and still breaks on hand-written YAML. Reject as the sole fix.
- F383-2 Field scope. Only `meta_description` was seen, but `title` flows through the same parser into the H1 and lede. O1 covers all fields by construction (pick); a meta-only patch invites the title twin.

**Practitioner questions**

- Q383-1 Any consumer-visible field besides the 5 parsed keys that reads raw frontmatter lines elsewhere in the frozen bundle?
- Q383-2 Does freezing bundle js-yaml's `load` without size or closure problems (`freeze-renderer.test.ts` will answer)?

**Pitfalls / removers**

- The two parsers diverge again. Remover: a round-trip done-criterion in the renderer tests: serialize through the weaver's `serializeMarkdownDocument` with an apostrophe-plus-colon title and meta description, parse through `site-dist`, expect the original strings.
- Type surprise from `load`. Remover: fail-first cases for number-like and date-like titles.

**External needs.** None. Consumer pages heal only on renderer upgrade plus re-render (human-triggered); the broken `.md` files themselves are valid and need no edit.

## #384 — Audit identity binding hashes the live config

**Real on main today.** `identityBindingFor` in `audit-core.ts` computes `sha256(stableJsonForHash(readJson(handoff.inputs.network_config_path)))` from the live config and derives `identityBindingHash(entity_intake, persona_id, geography, siteSeed(configHash, siteId))`. The planner (`network-plan.ts`) seeded from the plan-time hash now stored as ledger `config_hash`. Wider than the report: `init.ts` and `network-plan.ts` also halt `CONFIG_HASH_MISMATCH` on any live-versus-ledger drift, and `run-drip-cadence.ts` asserts the same. The reporter's audit-only patch therefore unblocks `network-build` but any init/plan/cadence rerun still halts. No rebind route exists (grep finds none). No active leaf touches this.

**Forks**

- F384-1 What should the audit derive from?
  - O1 Read `config_hash` from the ledger at `handoff.inputs.ledger_path` (the reporter's proven patch, 194/194 fixtures per the report). Pick. The seed stops tracking the whole config, but identity edits still fail because persona, geography and entity intake are read live into the same hash. Cost: the smallest change that removes the false halt. Risk: a stale ledger now passes where it halted before; that is exactly the plan-time binding doing its job, but the audit must hard-halt `MISSING_INPUTS` when `ledger_path` or `config_hash` is absent, never fall back to the live hash. Note `ledger_path` is optional in the handoff type today and one audit path already returns silently when it is undefined.
  - O2 Hash only identity/plan inputs everywhere (init, plan, audit, cadence). Removes the class at the root, but changes every existing ledger's `config_hash` value, so every in-flight consumer network mismatches on upgrade until rebound. The migration cost lands on the people already hurt.
  - O3 Delete the audit's identity-binding re-derivation (per the "only fail when something real breaks" rule). Loses the #50.1 protection: schema or JSON-LD bound to the wrong persona/geography across sites would pass. That mixup is a real break when it happens. Reject.
- F384-2 Are post-plan config edits a supported flow beyond the audit? Calibration fields (`cross_site_content_overlap_threshold`, `lighthouse_sample_size_per_site`, `drip_cadence`) are plainly edited after planning in practice. O1 Leave init/plan halting: they rewrite artifacts from the live config, so halting on drift is defensible, and operators who edit then re-plan get a clear message. Pick for init/plan. O2 A supported rebind step that rewrites ledger `config_hash` after proving identity inputs unchanged. Needs the same field partition as F384-1 O2 to be safe. Defer unless the operator declares edit-then-rerun-plan a real flow. Cadence is the open case (Q384-2).

**Practitioner questions**

- Q384-1 Who else consumes ledger `config_hash` as a seed rather than a drift check (`_shared/scripts/site-draws.ts` takes it as an argument; who passes live-derived values in)?
- Q384-2 `drip_cadence` is edited post-plan by design (#302) yet `run-drip-cadence.ts` asserts live hash equals ledger hash. How does any network update cadence today without hand-editing the ledger?
- Q384-3 What did the closed #302 delivery (`site-client-target`) actually change, in case part of this was deliberately kept?

**Pitfalls / removers**

- Fix lands in audit only, story repeats at cadence. Remover: Q384-2 answered in the chart, either way.
- Fixture suite derives expected bindings from a live `configHash` (`test/run-fixtures.ts`); a careless port keeps testing the old source. Remover: done-criterion fixture where the live config differs from the ledger only in a calibration field and the audit passes, plus one where `target_city` differs and it still halts.

**External needs.** None. The reporter drops a local patch on next framework update (human step in the consumer).

## #385 — No minimum-resolution signal at photo intake; 1920px cap

**Real but narrower than the incident.** `photo-intake-optimizer.ts` reads sharp metadata per source but `PhotoEntry` records only output width/height; the pipeline applies `.resize({ width: 1920, withoutEnlargement: true })` and WebP quality 80. `validate-photo-intake.ts` refuses only missing, stale, failed, or unsupported-with-open-triage results. No size floor anywhere. Two caveats from inspected code plus the report itself: the gate runs at the `info-gathering` phase, before any composition or slot exists, so "too small for its slot" is unknowable at intake; and the report states the affected project likely never ran this optimizer (no `media/web/`), so an intake check alone would not have caught the actual blur. Logos already have a separate lane (`isLogoPath`).

**Forks**

- F385-1 Where does the signal live?
  - O1 Intake records sources below a floor (longest edge under ~1600px, the number the satellite photo lane already uses in `photo-image.ts`) into the existing `excluded`/triage flow with action "supply the full-resolution original", and the operator can proceed anyway. Pick. Catches the 605px case, reuses the fix-or-proceed machinery, never hard-halts paid work. Risk: false flags on legitimately small placements (cards, thumbs), absorbed by the proceed path.
  - O2 Judge at slot assignment (`image-slot-assignment.ts`) or publish (`site-media-publisher.ts`). They know page/section/slot but not rendered CSS size; adding display-size data is a new system for a warning. Reject now.
  - O3 Guidance only: intake instructions ask the operator to confirm originals, not derivatives. Cheapest, and it is the step that actually failed in the incident (derivatives supplied, originals elsewhere). Combine with O1 if the operator wants both.
- F385-2 The 1920 width cap. O1 Keep. It bounds bytes (#375 tension) and covers full-width heroes at 1x and 2x up to ~960 CSS px. Pick, unless retina-sharp full-bleed heroes are the house standard. O2 Raise to 2560+ or cap the longest edge instead. Any recipe change bumps `RECIPE_VERSION`, makes every consumer photo map stale, and regenerates all derivative hashes. That cost is one optimizer rerun per project (script, not paid), but it churns every committed derivative. Also note `resize({ width })` alone lets tall portraits through at full height.

**Practitioner questions**

- Q385-1 Do satellite sites share this intake, or does the satellite lane (`photo-gate.ts`, `photo-image.ts` 1600px language) already floor its own photos? Scope the fix to the right pool.
- Q385-2 In current consumer projects, how many pool photos sit under a given floor? One measurement run over a real pool sets the threshold without guessing.

**Pitfalls / removers**

- A floor becomes the next brittle halt on probabilistic work (operator relay on G8: remove brittle checks). Remover: triage warning only, never a halt; done-criterion is "605px fixture appears in excluded with the supply-original action and approval proceeds on operator answer".
- False confidence: photos that bypass intake (the reported incident) still ship soft. Remover: none in this chart; say so plainly in the leaf brief.

**External needs.** Human-only: ask the client for originals. That is the real remedy in every found case. No paid runs, no keys.

## #386 — `sizes` guidance ignores `object-cover` painted width

**Real as a guidance gap.** Every `sizes` example in `performance-checklist.md` is viewport/container based (`100vw`, `(max-width: 768px) 100vw, 50vw`); the checklist item only says "Provide `sizes`". `kit/pattern-optimized-image-template.astro` repeats the same two examples. A grep for `object-cover`/`object-fit` across dev-build-astro markdown, libraries and kit finds none (hits only in test fixtures). Bounded grep of `test-audit-technical-seo` source markdown finds no competing `sizes` guidance (hits were recordings). The faulty `sizes` in the incident was written by a technical-SEO pass, which may never have read this library; fixing only the checklist may miss the actual writer.

**Forks**

- F386-1 Prose or probe?
  - O1 Add the object-cover rule to the checklist and the pattern template, one worked example: painted width is `max(box width, box height × image aspect)` when the cell's aspect differs from the image's. Pick. Cost: two small model-facing edits. Risk: helps only stages that read these files; slight over-fetch where cover crop is minor.
  - O2 A mechanical rendered probe in an existing verify step: compare each image's rendered rect × DPR against the fetched candidate's natural width and flag gross under-fetch. Blur is a real visible break, so a measurement fits the operator's rule, and it catches whoever wrote the `sizes`. Cost: a new check plus a home for it (post-build gate? impeccable capture already renders pages). Only if the operator wants a guarantee rather than guidance.
  - O3 Leave it to per-component craft. The incident repeats silently. Reject.

**Practitioner questions**

- Q386-1 Which skill/stage actually wrote the bad `sizes` in the incident (dev-build-astro, a technical-SEO pass, or a repair)? Put the rule where that writer reads.
- Q386-2 Does any replayed recording carry `performance-checklist.md` in context (context-delivery fixtures mention it)? If yes, the prose edit forces a paid re-record of that stage.

**Pitfalls / removers**

- Same examples in two files drift. Remover: state the rule once in the checklist and have the pattern template point at it, or edit both in one leaf with a done-criterion grep.
- `max()` sizes over-fetch on near-matching aspects. Minor byte cost; accept.

**External needs.** Possibly a paid re-record per Q386-2. Otherwise none.

## Proposed split and order

- C1 **Next frozen renderer version: #382 + #383.** Two parallel leaves (CSS geometry; frontmatter parser), no code dependency between them, but both must ship inside a frozen `renderers/<v>/`, and `renderer-pair-release` is already freezing the version after 1.11.0. The shared freeze is an actual sequencing constraint: chart them together, freeze once, start after `renderer-pair-release` lands so version numbers do not collide. Folding either into `renderer-pair-release` changes that leaf's locked scope; that is an operator call, not assumed here.
- C2 **Rendered review agrees with the renderer: #381**, plus F382-2 (renderer-defect routing) only if the operator takes it. Text-only, no freeze. Independent of C1 except that C1's CSS fix and C2's rubric both unstick the same consumer review gates.
- C3 **Identity binding source: #384.** One chart, likely one leaf (audit) with Q384-2 (cadence) settled inside it. Fully independent.
- C4 **#385** and C5 **#386** are independent charts. They share only the blur theme: different stacks (intake optimizer and hooks versus Astro build guidance), no code or data dependency. Grouping them would be file-overlap charting. #386 is near-trivial prose pending Q386-1/Q386-2; #385 carries the real fork (floor and cap).

**Order.** C3 (#384) first: pure code, unblocks an in-flight consumer network, carries no freeze queue and no recording cost, and its local workaround keeps being overwritten by framework updates. C2 (#381) in parallel or next, gated only on the re-record question. C1 (#382+#383) after `renderer-pair-release` lands. C4/C5 last: visible quality defects, already hand-fixed on the live site, blocking no gate.
