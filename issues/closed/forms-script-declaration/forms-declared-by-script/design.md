# Design: forms-declared-by-script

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1 to 4 and 6 to 8 belong to other leaves.

### Seed decision: decision-769.md (whole Taken)

#### Operator decision (Ivan Juras, 2026-11-20)

The fix below was designed with two consultants (AGY Neon and Claude Code Fable 5.2 high) over two design rounds and one code review, and is the solution. Applied locally on Buffalo Exterminators.

##### D1. A script writes forms.yaml

- New `dev-build-astro/scripts/declare-forms.ts` is the only writer of `deliverables/development/forms/forms.yaml`. It builds one `forms-config-v1` entry per distinct route of each `form-keys.yaml` row (`/x` and `/x/` are one route), using the Formspark receipt for `name`.
- Every receipt entry must be `protection: ready`, with the row's `form_id` and `owner` and a `workspace_id`. Otherwise it fails `RECEIPT_ENTRY_NOT_READY`.
- Offer rows (`owner: offer/<slug>`) get `key_env` from `formsKeyEnvFor` and `thank_you_path: /<slug>/thank-you`. Site rows get neither.
- A run replaces every entry owned by its scope (`site`, or `offer/<slug>` with `--offer-slug`) plus every entry whose `form_key` it declares. A removed or renamed form leaves nothing behind, and other offers' entries stay.
- With `--offer-slug` it sets that offer's `form_entries` in `offers.yaml`. An unreserved slug fails `OFFER_NOT_RESERVED`.
- All checks run before the first write, and every write is atomic.
- `finalize/forms-declaration` now runs this script. Its `form_entries_log` input is removed.

##### D2. A post-build gate checks forms.yaml against the built pages

- New blocking gate `form-declarations` (`scripts/verify-form-declarations.js`) on route `build-verify` only. forms.yaml does not exist yet at page-assembly-finalize.
- It compares the built pages with forms.yaml in both directions, per (route, action), for Formspark entries only.
- Findings:
  - `FORM_ROUTE_NOT_BUILT`, `FORM_DECLARED_NOT_RENDERED`, `FORM_UNDECLARED`, `FORM_NOT_POST`
  - `FORM_DUPLICATE_ENTRY`
  - `FORM_ACTION_UNWIRED` (a leaked deferred `action="formspark"` marker)
  - `FORMS_YAML_INVALID`
- `forms_path` is now a required input of `phases/build-verify`. Every blueprint with build-verify already binds it.
- The existing `form-integration` validation runs only in the landing-pages blueprint. Website builds had no form-declaration check at all.

##### D3. Agents no longer transcribe the per-route list

- `finalize/page-assembly-finalize` Step 6 emits one `form_entries` item per distinct `form_key` and lists no routes. It still feeds `generate-status-pages.mjs --forms` and the finalize CSP pre-check.
- `prep/forms-provision` now says `routes` is the source of every per-route forms.yaml entry, and that offer forms also record every reserved `/<slug>/v/<variant>` route.

##### Verification

- `hooks:verify` passes (5501 pass, 0 fail). `test:sb-forms-declaration` passes 9/9, including the gate self-test. `test:sb-offer-forms` passes.
- On this site, the script wrote 117 entries and the gate reports "ok (117 entries, 117 rendered forms)".
- A forms.yaml holding the old shortened entry fails with 117 `FORM_UNDECLARED` and 1 `FORM_ROUTE_NOT_BUILT`.
- Gate tests changed:
  - `gate-route-binding-live-list` now expects the enabled gate set per route.
  - `gate-route-binding-replay` excludes the new gate, because the recording predates it.

Not in scope:
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` still passes `form_entries_log` and patches the old sentences (around lines 1254, 1952-1990, 2089). It is a paid live-model proof outside hooks:verify and needs re-recording.
- `test/offer-forms/run-fixtures.ts` still re-implements the old merge.
- Stale prose: `_shared/subroutines/forms/formspark.md:125-130`, `_shared/schemas/forms-config.md:17-19,93-96` and `page-assembly.md:205` still say per-page entries are collected and merged into forms.yaml.
- Known gate limits, not seen on this site:
  - A template form section marked `conditional: true` and skipped on a member would fail `FORM_DECLARED_NOT_RENDERED`, because forms-provision records every `pages[]` route.
  - Two projects sharing one workspace forms.yaml would fail `FORM_ROUTE_NOT_BUILT` on each other's entries.
- Handover inventory still emits one row per entry, so this site gets 117 rows for one form.

Done when: forms.yaml on every website and landing build is written only by a script from form-keys.yaml plus the receipt, and a build whose rendered Formspark forms differ from forms.yaml fails before deploy.

seed decision from Tamdoma/tamdoma-framework#769, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

5. **5a.** Dated corrections under signpost 2a: `"artifacts": []`; port by row; live-list route filter with main's symlink; `FORMS_YAML_INVALID` on unparseable YAML or a null row instead of a throw; post-build-gate.md names `form-declarations` with its producers like the other gates; Buffalo's gate-route-binding replay exclusion for the new gate lands with the gate and is removed by the re-record; a landing case with an offer-bound declaration and a reserved variant against the built project. Off route by lock: `run-formspark-build-wiring-proof.ts`, `test/offer-forms/run-fixtures.ts`, the stale prose in formspark.md, forms-config.md and page-assembly.md step 6's collection sentence, the conditional template section limit, two projects sharing one forms.yaml, the handover row count. Rejected 5b: widens a locked outcome.

Split (A's, after 1a to 8a): one standalone issue per seed, each the completion owner of its GitHub identity.
- `forms-script-declaration` (#769): leaves `forms-declared-by-script` and `form-declarations-gate`, the gate blocked by the script (consumed output `scripts/declare-forms.ts`: the ported forms-declaration test spawns the gate self-test, and the landing case runs both; final check: D X2). The gate self-test case and the landing case belong to the gate leaf.
- `status-panel-from-design` (#775): leaf `status-panel-from-design`.
- `finalize-status-obligations` (#762): leaf `status-page-obligations`, blocked by `status-panel-from-design` (the panel present after Step 8) and `form-declarations-gate` (adds a finding to its script).
- `planned-status-routes` (#752): leaves `status-page-schema-graph` (items 1 and 3) and `mockup-file-coverage` (item 2), independent.
- `form-component-wiring` (#754): leaf `form-component-wiring`.
- `redirect-after-finalize` (#760): leaf `redirect-after-finalize`.
- `assembly-recordings` (unsourced): leaves `composition-spine-rerecord`, `schema-spine-rerecord` and `gate-route-binding-rerecord`, blocked as in pick 8, each waiting on needs row N1.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: port with red-before where main has the gap: the writer cases fail on main because the script does not exist, and pass after. No model or outside stage, no machinery: the suite, its temp workspace setup and the receipt fixtures are test input. Criterion 4 is contract prose, read by the reviewing seat, not tested.

## Leaf architecture

Owned surfaces (under `.claude/skills/dev-build-astro/`): `scripts/declare-forms.ts`, `subroutines/finalize/forms-declaration.md`, `subroutines/finalize/page-assembly-finalize.md` Step 6, `subroutines/prep/forms-provision.md` routes sentence, `test/forms-declaration/` writer cases, `SKILL.md` forms-declaration index row, finalize `outputs.form_entries` description.

Interfaces: `bun .claude/skills/dev-build-astro/scripts/declare-forms.ts` with the arguments Buffalo's `forms-declaration.md` passes, plus `--offer-slug <slug>`; refusal codes `RECEIPT_ENTRY_NOT_READY`, `OFFER_NOT_RESERVED` printed before any write.

State the change alters and its consumers: forms.yaml is read by `verify-form-declarations.js` (`form-declarations-gate`), `phases/build-verify.md` Pre-Build CSP Policy Compile (an existing bound manifest) and handover inventory (one row per entry, lock Not in scope). Step 6's compact `form_entries` summary, not forms.yaml, is read by `scripts/generate-status-pages.mjs` `--forms` (`targets`, `pagePathOf`) and the finalize CSP pre-check; forms-declaration runs after finalize. `form_entries_log` is named only by `finalize/forms-declaration.md` and `run-formspark-build-wiring-proof.ts` (Off route); no blueprint or resolver names it (slots/leaf-review-D.md).

Exclusions: the gate and its self-test (`form-declarations-gate`); the stale prose, `run-formspark-build-wiring-proof.ts` and `test/offer-forms/run-fixtures.ts` (lock Not in scope, CHART.md Off route).

Dependencies: none. File overlap only: `status-page-schema-graph` and `status-panel-from-design` edit `page-assembly-finalize.md`, `status-page-obligations` its `outputs_written`; `form-component-wiring` edits `prep/forms-provision.md` Step 3; `form-declarations-gate`, `status-page-obligations` and `form-component-wiring` add cases beside this leaf's port of `test/forms-declaration/forms-declaration.test.ts`, which replaces main's file wholesale.
