# Design: form-component-wiring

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1 to 5 and 7 belong to other leaves.

### Source decision: #754 lead agent (starting recommendation under signpost 3a)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator asked for systemic fixes with the lead agent's decisions recorded. Applied locally:

1. **Form components own the provider markup.**
   - `dev-build-astro/subroutines/phases/component-build.md` Step 4 gains rule 8. A component that renders a lead `<form>` takes one optional typed `formspark` prop `{action, botpoisonPublicKey, redirect, error, pageUrl}`. When the prop is set, it renders `method="post"`, the Botpoison binding, `data-source-fields`, the control and source hidden inputs (per `forms/formspark` Step 3).
   - Sections that embed the form forward the prop. Page assembly only passes the object.
   - Reason: the provider is chosen at page-assembly prep, after components are built, and batch workers cannot add markup inside a built component.
2. **Batch workers use the unit's `form_keys` row.** `_shared/subroutines/forms/formspark.md` Step 1 states that a worker which may not read the business folder resolves `form_id` and `botpoison_public_key` from its unit's `form_keys`. Prep stamps that row from `form-keys.yaml` only after provision reported the key `ready`.

Not in scope: the CSP grants for `unpkg.com`, `api.botpoison.com` and `submit-form.com`, which page-assembly finalize rebuilds after `forms.yaml` exists.

Done when: a fresh component build exposes the `formspark` prop on every lead-form component, and page batches wire Formspark with no residue.

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

6. **6a.** Reason: rule 8 alone leaves the worker told to emit markup itself; `file_upload_field` already exists on the unit and must survive the component owning the HTML. No new check: #769's gate covers endpoint and method only. Done when: a form-bearing synthetic project builds with no model run, and its component and built markup carry every formspark.md Step 3 field (Botpoison key, source fields, hidden redirect and error controls, upload carrier), including through a wrapper component and an upload-bound row (final check: B F5). Rejected 6b.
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

Interpretation for this leaf: the synthetic case is new behavior shown by one deliberate break (remove one forwarded field and the case fails). No model stage runs in this leaf: the worker prose change is re-captured by the two re-record leaves under N1. The `form-declarations` gate covers endpoint and method only, so the markup is checked against formspark.md Step 3 directly (slots/contracts-rebuttal-B.md F4).

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` rule 8, `.claude/skills/_shared/subroutines/forms/formspark.md` Step 1 clause, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` step 6 consumer clause, offer input description and checklist line, `subroutines/prep/forms-provision.md` Step 3 worker sentence, one `test/lead-trigger/` fixture project.

State the change alters and its consumers: workers in `dev-assemble-batch` read page-assembly.md step 6 (composition-spine stage-10, schema-spine worker recordings, now stale); component builds read component-build.md (internal-gate-function fidelity recording, re-recorded in extraction-lane). Open for the plan: the exact prop forwarding shape for `file_upload_field`, matching formspark.md Step 3's carrier rule.

Exclusions: CSP grants (#754 Not in scope); the collection template Step 8 wording in page-assembly.md (contracts pick 7, recorded only); the declaration and collection prose (lock #769 Not in scope); the forms gate (`form-declarations-gate`).

Dependencies: none. File overlap only: `forms-declared-by-script` edits `forms-provision.md` (routes sentence); `status-panel-from-design` edits `test/lead-trigger/` fixtures.
