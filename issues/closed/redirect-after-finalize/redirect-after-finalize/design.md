# Design: redirect-after-finalize

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1, 2 and 4 to 8 belong to other leaves.

### Source decision: #760 lead agent (starting recommendation under signpost 3a; contracts pick 3 replaces item 2)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Consulted AGY (Gemini 4 Neon, high) and Claude Fable 5.2 (high). Both agree on the class and on rejecting phase reuse.

##### Class
An extension phase reads files that a baseline phase after the anchor writes, and nothing declares that order. Composition only inserts after the named phase (`.claude/hooks/infrastructure/phase-actor.ts:469-477`). Second instance hidden by the crash: proposal, review and emission read `pages_root: website/src/pages` (`extension.yaml:25,36,47`), and finalize adds `404.astro`, `thank-you.astro` and `form-error.astro` there (`page-assembly-finalize.md:41,47,49`). So the old map was classified against an incomplete route set.

##### Decided
1. Anchor fix: `after_phase: development-page-assembly-finalize` in local-business, national-brand and ecommerce blueprints. Applied locally.
2. Guard: one optional extension manifest field in `.claude/schemas/extension.schema.yaml`, `must_follow: [{skill, route}]`. redirect-continuity declares `must_follow: [{skill: dev-build-astro, route: page-assembly-finalize}]`. `.claude/workflow/scripts/contracts-verify.ts` checks every blueprint that offers an extension: any baseline phase matching a `must_follow` entry sits at or before the anchor. A blueprint with no matching phase passes (technical-seo-fix has no finalize phase).
3. Rejected: inferring order from declared inputs and outputs. dev-build-astro rebuild declares the whole project as input (`.claude/skills/dev-build-astro/subroutines/phases/rebuild.md:10`), so inference would refuse the correct anchor too.
4. Rejected: role-based anchors, phase memoization and checkpoint reuse after rewind. Phases do not declare complete input sets (see Class), so "inputs unchanged" cannot be proven, and a wrong skip ships stale output. `phase-precondition.ts` (hash-and-skip) stays unwired.
5. After a rewind, the redirect phases rerun. An unchanged `redirect-map-review` may be skipped with `CHECKPOINT OVERRIDE: SKIP` only when the rebuilt approved map is byte-identical to the one approved (`interaction-checkpoints.md:287`; the phase is not `approval_required`, `extension.yaml:28-31`). Otherwise the operator approves again.

Not in scope: page-map-writer behavior when bindings are absent, which stays a hard failure.
Done when: redirect-continuity declares `must_follow`, and contracts-verify fails a fixture blueprint that anchors it before `page-assembly-finalize` and passes the three website blueprints and technical-seo-fix.

##### Consultant findings, not verified, kept for triage
- AGY: `extension-verify-gates.test.ts:245-247` checks contribution targets with `.some()`, so technical-seo-fix passes although it lacks `deployment-go-live`, which redirect-continuity contributes to (`extension.yaml:68-72`).
- AGY: `wrangler_config_path: website/wrangler.jsonc` (`extension.yaml:66`) is written later by deployment-prep, so `verify-redirect-continuity.ts:447` skips the Wrangler checks at this anchor.
- AGY, checked by the lead agent: `rewindChecked` (`hook-state-checkpoint.ts:1386-1391`) prunes checkpoint outcomes by saved `phaseIndex`. After reconcile-phase moves indexes, stale outcomes survive (`local-business-website:42:redirect-map-review:1795121178874` is still in `.hook-state.json`). Low impact, because nothing reads them.
- AGY: redirect-inventory runs as a forked skill (about 80K tokens) only to call one deterministic script (`prep/redirect-inventory.md:38-44`).

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

3. **3a.** Drop #760 item 2. A hook test composes every blueprint that offers redirect-continuity (`parseAllSelectablePhases`) and requires each baseline phase with route `page-assembly-finalize` to precede every redirect-continuity phase, with an early-anchor negative fixture. Reason: 3a bounded by 4a, the test catches the same failures with no new manifest field; O11 shows main fails it today. Rejected 3b: new schema surface Buffalo never proved.

Split (A's, after 1a to 8a): one standalone issue per seed, each the completion owner of its GitHub identity.
- `forms-script-declaration` (#769): leaves `forms-declared-by-script` and `form-declarations-gate`, the gate blocked by the script (consumed output `scripts/declare-forms.ts`: the ported forms-declaration test spawns the gate self-test, and the landing case runs both; final check: D X2). The gate self-test case and the landing case belong to the gate leaf.
- `status-panel-from-design` (#775): leaf `status-panel-from-design`.
- `finalize-status-obligations` (#762): leaf `status-page-obligations`, blocked by `status-panel-from-design` (the panel present after Step 8) and `form-declarations-gate` (adds a finding to its script).
- `planned-status-routes` (#752): leaves `status-page-schema-graph` (items 1 and 3) and `mockup-file-coverage` (item 2), independent.
- `form-component-wiring` (#754): leaf `form-component-wiring`.
- `redirect-after-finalize` (#760): leaf `redirect-after-finalize`.
- `assembly-recordings` (unsourced): leaves `composition-spine-rerecord`, `schema-spine-rerecord` and `gate-route-binding-rerecord`, blocked as in pick 8, each waiting on needs row N1.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: red-before: the order assertion fails on main (O11: proposal 43 before finalize 48 in local-business) and passes after the anchor change. The assertion reads the blueprints and extension registry, never a hand-copied list. No model or outside stage, no machinery.

## Held disagreements

- not a decision, the decision stands: #760 lead-agent item 2 decided a `must_follow` manifest field; contracts pick 3 (A's, signposts 3a and 4a) replaced it with the order test. Evidence: slots/contracts-rebuttal-B.md F8, slots/contracts-rebuttal-D.md G5. State: A's pick under full autopilot.

## Leaf architecture

Owned surfaces: the three blueprint anchors, one hook test.

State the change alters and its consumers: `phase-actor.ts` `composeEffectivePhases` inserts extension phases after the anchor; active walks on old phase indexes are reconciled by the existing reconcile path. Item 5 of the source decision describes rerun behavior after a rewind and names no file change, so this leaf makes none.

Exclusions: page-map-writer behavior with absent bindings (#760 Not in scope); `must_follow` (replaced); the consultant findings kept for triage (CHART.md Off route).

Dependencies: none.
