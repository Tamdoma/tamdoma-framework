# Design: form-declarations-gate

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1, 3, 4, 6, 7 belong to other leaves; pick 2 and 8 are copied for the later finding and the recording exclusion.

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

2. **2a.** Drop `thank-you.astro`, `form-error.astro` and `src/data/pages/` from finalize `outputs_written`; keep 404, robots, intent, bindings, writer and StatusPanel. `src/data/pages/` is false on an offer-bound finalize, where `content-extraction.md` and `shared-data-prepass.md` write under `src/offers/<slug>/data/` (final check: B F2, confirmed in both files; the landing blueprint routes `development-page-assembly-finalize` to `page-assembly-finalize`). The `form-declarations` gate gains one finding for a rendered Formspark form whose `_redirect` or `_error` target, compared by path on the build's own origin, is not a built route (final check: D X4; formspark.md Step 3 emits absolute URLs with a query). Done when: a formless Korvat-shape finalize and a formless offer-bound landing finalize each pass completion check 4. Reason: 4a allows a check when nothing else catches the failure, and after the drop nothing does; it sits in the script that already reads rendered forms, so no new gate. Rejected 2b: a form site whose finalize got a short `--forms` list ships a broken post-submit redirect unseen. Rejected: a conditional field in the verifier (against 4a and main's three precedents). Standing dissent: B preferred drop only.
5. **5a.** Dated corrections under signpost 2a: `"artifacts": []`; port by row; live-list route filter with main's symlink; `FORMS_YAML_INVALID` on unparseable YAML or a null row instead of a throw; post-build-gate.md names `form-declarations` with its producers like the other gates; Buffalo's gate-route-binding replay exclusion for the new gate lands with the gate and is removed by the re-record; a landing case with an offer-bound declaration and a reserved variant against the built project. Off route by lock: `run-formspark-build-wiring-proof.ts`, `test/offer-forms/run-fixtures.ts`, the stale prose in formspark.md, forms-config.md and page-assembly.md step 6's collection sentence, the conditional template section limit, two projects sharing one forms.yaml, the handover row count. Rejected 5b: widens a locked outcome.
8. **8a.** This chart owns re-record leaves for composition-spine stage-10 and schema-spine worker (blocked by `form-component-wiring`) and gate-route-binding (blocked by `form-declarations-gate`, `status-page-schema-graph` and `status-page-obligations`, which change its gate list, post-build-gate wording and gate script). internal-gate-function goes to extraction-lane, whose #750 and #753 change fidelity-gate.md and compute-batch-assignments.md; #755 and #764 only cite this chart's files (final check: B F6, confirmed in the seed text). Recorded as a dated N1 correction in the signposts original and this chart's copy. Reason: signpost 5a, one re-record per family. Rejected 8b: a paid re-record per chart for the same family. Correction 2026-11-20 (A, leaf review): each re-record leaf owns the recorder staging its capture needs, checked before the paid launch: the gate-route-binding recorder stages `forms_path` with a synthetic forms.yaml and retires every exclusion the fresh capture makes obsolete (B F9, F10; D LR3 placed the recorder edit in `form-declarations-gate`, A took B's owner because the leaf that spends the grant checks admission first); the schema-spine worker staging meets page-assembly.md's approved-mirror contract (B F8); meta clauses read what each recorder writes (D LR4); `recordings/live-build/` is excluded (B F11).

Split (A's, after 1a to 8a): one standalone issue per seed, each the completion owner of its GitHub identity.
- `forms-script-declaration` (#769): leaves `forms-declared-by-script` and `form-declarations-gate`, the gate blocked by the script (consumed output `scripts/declare-forms.ts`: the ported forms-declaration test spawns the gate self-test, and the landing case runs both; final check: D X2). The gate self-test case and the landing case belong to the gate leaf.
- `status-panel-from-design` (#775): leaf `status-panel-from-design`.
- `finalize-status-obligations` (#762): leaf `status-page-obligations`, blocked by `status-panel-from-design` (the panel present after Step 8) and `form-declarations-gate` (adds a finding to its script).
- `planned-status-routes` (#752): leaves `status-page-schema-graph` (items 1 and 3) and `mockup-file-coverage` (item 2), independent.
- `form-component-wiring` (#754): leaf `form-component-wiring`.
- `redirect-after-finalize` (#760): leaf `redirect-after-finalize`.
- `assembly-recordings` (unsourced): leaves `composition-spine-rerecord`, `schema-spine-rerecord` and `gate-route-binding-rerecord`, blocked as in pick 8, each waiting on needs row N1.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: red-before at the gate boundary: the shortened-forms.yaml case cannot fail on main (no gate) and fails after; each finding code is a done-criterion with one right answer. No model or outside stage. The replay exclusion is a stated stopgap tied to a recording that predates the gate (signpost 5a); removing it is `gate-route-binding-rerecord`. No machinery: the existing suite and hook tests.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/scripts/verify-form-declarations.js`, the `form-declarations` row in `verification-gates.json`, `subroutines/phases/build-verify.md` inputs, `subroutines/phases/post-build-gate.md` gate line, the gate and landing cases in `test/forms-declaration/`, `.claude/hooks/tests/gate-route-binding-live-list.test.ts`, the exclusion in `.claude/hooks/tests/gate-route-binding-replay.test.ts`, one refusal case in `.claude/hooks/tests/validate-handoff-schema.test.ts`.

Interfaces: `node .claude/skills/dev-build-astro/scripts/verify-form-declarations.js` with the arguments Buffalo's row passes and `--self-test`; finding lines `<CODE>:<route>...` as Buffalo prints them.

State the change alters and its consumers: build-verify now requires `forms_path`; it is bound on `development-build-verify` in all five blueprints on main (`_template`, landing, local-business, ecommerce, national-brand; slots/leaf-review-D.md). `receiving-contract-draft.test.ts` compares draft required keys with admission per blueprint and picks the new key up. The gate-route-binding recorder (`record-build-verify.ts`) stages no `forms_path`; making its handoff admissible is `gate-route-binding-rerecord`'s (slots/leaf-review-B.md F9). `status-page-obligations` adds one finding to this script after this leaf.

Exclusions: the redirect-target finding (`status-page-obligations`); the recording re-capture (`gate-route-binding-rerecord`); conditional template sections and two projects sharing one forms.yaml (lock Not in scope); effective-binding route derivation (rejected, slots/contracts-rebuttal-D.md G7).

Dependencies: blocked by `forms-declared-by-script` (consumes `scripts/declare-forms.ts`). File overlap only: `verification-gates.json` and `post-build-gate.md` with browser-gate-cost leaves, `post-build-gate.md` with `status-page-schema-graph`.
