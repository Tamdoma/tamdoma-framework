# Design: page-unit-from-page-map

## Binding decisions, verbatim

Chart: issues/chart/repair-loop-closure.

### Seed decision #777: Render-route page-unit derivation guesses slugs, so every template-generated page is UNMAPPABLE_FIND (forks/decision-777.md)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. The page-unit derivation in `.claude/skills/test-verify/subroutines/verify/render-coverage.md` reads the page map instead of guessing slugs. It looks the finding's route up in the project's `.page-map.json`, compared without a trailing slash or `.html`. The entry's one `src/pages/` source equals the page-assembly manifest unit's `path`, and that unit owns the page. So every page a template renders resolves to the template unit.
- D2. The page map's `unit_id` is not matched, because it names the template member, not the batch unit. Several flagged routes of one unit become one repair entry whose `items` name each route.
- D3. The five subroutines that point at this rule drop their "slug from ..." wording: `image-coverage.md`, `nav-render-coverage.md`, `meta-content-coverage.md`, `text-contrast-measurement.md` and `finished-site-review.md`. Finalize status pages (`/404`, `/thank-you`, `/form-error`) keep having no batch unit.

Verification:
- On Buffalo Exterminators, all 131 page-map routes outside the status pages resolve to exactly one of the 18 manifest units through their `src/pages/` source.
- The render-verify rerun (test-verify handoff df9adb23) emitted `repairs.json` with 12 batch units (11 from render coverage, 1 write-batch) instead of stopping on `UNMAPPABLE_FINDING`.
- `hooks:verify` exit 0 (5499 pass, 0 fail).

Not in scope: a script that performs the derivation (it stays agent-applied prose), and repair of a miss caused by one template member's data, which goes to a unit that edits the template, not the data.

Done when: a render-route finding on a template-generated page maps to its template's batch unit, and emit never reports a template page as unmappable.

seed decision from Tamdoma/tamdoma-framework#777, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Re-record of the finished-site-review recording family (forks/rerecord-placement.md)

A's pick under full autopilot, 2026-11-20, not operator words: 9a. The browser-gate-cost chart owns one re-record leaf for this family, blocked by this chart's `page-unit-from-page-map` and `upstream-findings-to-operator` leaves and its own #793 leaf; it carries the `capture.ts` sources fix, the expectation flip in `finished-site-review.test.ts`, and the recorded-run proof of #777's and #779's Done when; under an operator grant (N1). Carried to browser-gate-cost as a handover instruction. Rejected 9b: two paid runs and a grant wait here.

Correction 2026-11-20 (slots/final-check-B.md F6): the fixture in `capture.ts` gives each route its own static page and a slug-matching unit id, so a sources fix alone does not separate the new join from the old slug guess. The re-record leaf seeds two failing routes with different member ids that share one template source and one assembly unit, and requires one repair entry holding both routes.

Correction 2026-11-20 (slots/final-check-2-D.md F2): the two seeded routes fail `render-coverage`, and the assertion reads that run's `failing_checks` entry (one entry whose `items` name both routes, per #777 D2). Review judgments stay one entry each in `repairs.json`, merged at dispatch.

Correction 2026-11-20 (slots/leaf-review-B.md F3): `checkFinding` checks only a nonempty `unit_id`, so the re-record must observe the exact assembly unit id and `path`, plus both routes in one entry; a successful emit alone does not prove ownership.

### Leaf split (forks/leaf-split.md)

A's pick under full autopilot, 2026-11-20, not operator words: 10a, one issue `repair-loop-closure` with five leaves: `gate-rerun-supersede` (#792, forks/supersede-cases.md), `page-unit-from-page-map` (#777), `shared-cause-repair-rule` (#778 D1, lock-corrections Q1, Q2 worker side), `upstream-findings-to-operator` (#779, lock-corrections Q3, Q4), `repair-gate-exits` (#772, gate-exits Q6, Q7, #778 D2/D3 parent side) blocked by `gate-rerun-supersede` because its text states that leaf's supersession. All five GitHub identities in every leaf's `sources` (one completion owner). Rejected 10b: bundles mix outcomes provable alone. Standing dissent: B (four leaves).

Correction 2026-11-20 (slots/final-check-D.md F4): `repair-gate-exits` is blocked by `gate-rerun-supersede`, `shared-cause-repair-rule` and `upstream-findings-to-operator`.

### Session signposts, applicable lines (forks/signposts.md, A's picks under full autopilot)

- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

/home/ivan/.akrogon/releases/a52d3dad76ee78769b62a18c6798a84030a75a18/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- The change is agent-applied instruction text (lock: "it stays agent-applied prose"); no script, no new test.
- The derivation is a mechanical rule with one right answer (route to page-map entry to `src/pages/` source to manifest unit `path`); writer and checker share it because `gate-repairs.ts` `mapFindings` checks only the unit the agent hands it.
- The recording family `finished-site-review` loaded this derivation. Its re-record is one paid run batched after this leaf, `upstream-findings-to-operator` and browser-gate-cost's #793 leaf (signposts 5a); this leaf makes no model call.
- Context-size tests (`context-delivery.test.ts`) measure injected bytes; `hooks:verify` covers them.

## Leaf architecture

Owned surfaces (framework main):
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`, page-unit derivation paragraph.
- `.claude/skills/test-verify/subroutines/verify/{image-coverage,nav-render-coverage,meta-content-coverage,text-contrast-measurement,finished-site-review}.md`: the one pointer phrase each.

Consumers that rely on the changed text:
- `gate-repairs.ts` `mapFindings`/`emitRepairs`: unchanged; `checkFinding` checks only that `unit_id` is nonempty and never reads the assembly manifest, so a wrong member id with `failing_checks` emits; only the agent's derivation picks the unit (A,B).
- `batch-lane.ts repair` coalesces same-`{producer, unit_id, kind}` entries; a template unit with both `failing_checks` and `rendered_review` is handled by the parent rule in `repair-gate-exits`.
- `.page-map.json` rows carry `sources` from `kit/pattern-page-map-writer.cjs` `pageSources`.

Exclusions:
- A derivation script (lock Not in scope).
- Repair of a miss caused by one template member's data (lock Not in scope).
- `finished-site-review.md` Step 4 producer paragraph: `upstream-findings-to-operator`.
- Buffalo's #793 hunks: browser-gate-cost chart.
- The re-record, the `capture.ts` sources fix and the `finished-site-review.test.ts` expectation flip: browser-gate-cost re-record leaf.
- Recorded only, no owner here: `custom/<slug>.json` in the `spec_path` fallback; a page-map binding with no `src/pages/` source still fails as `UNMAPPABLE_FINDING`.

Verification: `bun run hooks:verify`.
