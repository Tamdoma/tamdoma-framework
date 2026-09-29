# Review A: contact-page

Base: `f79182091c11429755a51b822ce6e0030ec5f6c5`. Reviewed head: `5502ea85a7a57fa9d6093eea90b23caa3b3c0c14`.
Direct-synthesis leaf, so no positions-A/rebuttal-A to weigh. Scope of review: the full initial diff (408 files; ~350 are regenerated fixture-network output, byte-freeze fixtures, and frozen-bundle asset mirrors).

## Verification evidence

- `bun run hooks:parity` — 17 pass, 0 fail (run by reviewer).
- `bun run contracts:verify` — `contracts: ok`; only pre-existing backlink-portfolio warnings (run by reviewer).
- `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` — 4 pass, 0 fail, 394 expects, `E2E_TEMP_ROOT /tmp/contact-page-e2e-8WJ2m6` (run by reviewer).
- `bun run test:renderer-expectations` — all PASS: expectations reproduce for 1.0.0–1.2.0, current source reproduces frozen 1.2.0, old-pin and removed-module scenarios pass (run by reviewer).
- Live surface check on `/tmp/contact-page-e2e-8WJ2m6` dist: site-1 `/financing-options` page carries `<form method="get" action="/financing-options/thank-you">` with zero `name=` attributes, no script, `required` on required fields only, optional phone without `required`; thank-you page carries `<meta name="robots" content="noindex">`, is absent from `sitemap.xml`, and 404.html footer links `/financing-options`. Five distinct slugs/pairs across the five sites; peer reservation reproduced under the update plan.
- No `AREA.md` in the diff; that check is vacuous.
- No env or credentials required (plan: credentials none); no `.env` touched.

## Criteria trace

- C1: `page-mix-tables.json` + `parent-child-rules.json` add contact (1,1,default, parent `/`) to the three editorial types; `siteTypePageKinds` admits contact/thank_you for all four. `network-plan.ts` pre-scans peers, draws via `hashIndex` over the pool minus config-order exclusions with one widened retry (same mechanics as the identity draw), and halts `CONTACT_POOL_MISSING`/`CONTACT_POOL_TOO_SMALL` naming path, required, available — before any site write (e2e proves no persona written). `build-pools.ts` sizes contact to the network sum. Pool exhaustion cannot leave `available`/`retryPool` empty: `|excluded|+|reserved|` is bounded by `|pool|−|affected| + prior draws ≤ |pool|−1`, so `hashIndex(0)` is unreachable. PASS.
- C2: `contactForm()` in `render-page.ts` emits `method="get"`, action `<contact url>/thank-you`, no `name` attributes, `required` per field def, typed inputs; no script or external URL. Writer is barred from form HTML by the rewritten subroutine plus existing `assertNoRawHtml`. PASS.
- C3: sitemap entry emitted under contact with `noindex: true`, depth +1; schema gains optional `noindex`/`contact_pair` and `thank_you` enum; `site-dist.ts` filters noindex from `sitemap.xml` and nav; robots meta emitted; `thank_you` threaded through vocabulary, weaver canonical kinds, frontmatter schema, `page-kind-anatomies.schema.json`, new subroutine, both SKILL.md dispatch tables, batch mapping, quickref count (14→15), image-bootstrap slot rules and prompt components, blueprint parity. PASS.
- C4: `footerModule` emits the contact link in both `grid` and `single-line` variants; render404 routes through `renderPage`, so every emitted page carries it; e2e asserts it on every emitted HTML file. PASS.
- C5: 3 field profiles (all with required `message` textarea) × 2 layouts = 6 pairs in `satellite-vocabulary.ts`; config-order draw with peer reservation; pair persisted on the sitemap contact entry (the plan record) and joined onto the contact brief in `prepare-briefs.ts` for initial and update runs; 9-site fixture halts `CONTACT_PAIRS_EXHAUSTED` naming `9 sites > 6 contact pairs`; rerun byte-identical per e2e. PASS.
- C6: contact subroutine rewritten to conditional anatomy on `entity_intake`; mapping.json gains contact (plain ContactPage) and thank_you (plain WebPage) cells for the three editorial types plus thank_you for partner_business; partner_business contact mapping untouched. One defect below (F1).
- C7: `RENDERER_VERSION` bumped to 1.2.0, `renderers/1.2.0/` frozen with closure/runtimes/modules; old versions keep logic untouched (only additive kind rows in mirrored data); `resolveRendererVersion` retains recorded versions — confirmed by old-pin scenario passing.
- C8: e2e runs real init, pool build, plan, prepare-briefs, assemble, frozen render, and build on a 5-site fixture; output under `mkdtempSync(tmpdir())`; report records command/exit/path. PASS.
- C9: blocking checks pass; advisory empty.

## Findings

### F1 (Fix) — `page-kind-contact.md` cites a splice input that cannot exist

`/.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` line 12 instructs the writer to splice `page_kind_anatomy.contact.conditional_sections` (`nap-block`, `hours`, `map-placeholder`), and line 13 keeps `optional_sections` as only `service-area-note`.

No such key exists anywhere in the repo (`grep -rn conditional_sections` returns only this line). `page-kind-anatomies.schema.json` `page_kind_anatomy` is `additionalProperties: false` with only `required_sections`/`optional_sections`/`body_link_host`/`dilutor_placeholder_count_range`/`target_word_count_band`, so a real anatomy file carrying `conditional_sections` would fail validation, and the example fixture moved `nap-block`, `hours`, `map-placeholder` into `optional_sections` — a list the doc now misstates as `[service-area-note]` only.

Cites criterion 6 / checklist 13 (conditional anatomy): the doc's conditional rule is right, but it names a field the contract forbids, so a writer consuming real anatomy data finds no `conditional_sections` key and a divergent `optional_sections` list — a wrong-claim/path-that-does-not-exist defect in the changed doc page. Fix by either naming `optional_sections` plus the conditional note, or admitting `conditional_sections` in the schema and fixture.

## Verdict

`fix` — one blocking doc-contract defect (F1); everything else verified clean.

---

## Re-check after check.fix (head `b1cfd6aa0`)

Repair diff `5502ea85a..b1cfd6aa0`: two files.

- `page-kind-contact.md`: the phantom `conditional_sections` line is replaced by a single `optional_sections` line listing `nap-block`, `hours`, `map-placeholder`, `service-area-note` with the entity_intake condition inline — now matching `page-kind-anatomies.schema.json` and the example fixture. The `form-instruction` line is reworded to "the page carries a form the reader fills in", which is more accurate (nothing is sent anywhere). F1 resolved; no new defect.
- `contact-page-e2e.test.ts`: test title "at pool build" → "at plan"; cosmetic rename matching the asserted `CONTACT_POOL_TOO_SMALL` halt site. No assertion change.

Re-run evidence: `content-weaver-contract.test.ts` all `ok` lines, 0 fail (runs to completion); `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` ok (same pre-existing warnings). Earlier findings confirmed resolved; nothing introduced by the repair.

Re-check verdict: `ready`.
