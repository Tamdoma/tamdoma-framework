# Design: schema-spine-rerecord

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

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1 to 7 belong to other leaves.

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot, 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md (2026-11-20); their corrections are applied below and marked (final check).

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

Interpretation for this leaf: a model-facing input changed, so a fresh call re-records (standing design recorded-output rule). The run goes only under the N1 grant; no fallback. The replay test is existing; no machinery is built.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/` only, `schema-spine/scripts/capture.ts` `workerStage` staging, the worker spec files, and the replay staging in `.claude/hooks/tests/schema-spine.test.ts` `buildSite`, which copies `fixture-site` and the recorded `src/pages` and must also materialize `src/data/_approved/pages/` (extraction-lane leaf-review-B LR10); producer recordings unchanged.

Exclusions: internal-gate-function recordings (extraction-lane, signposts N1 correction); `run-formspark-build-wiring-proof.ts` (lock #769 Not in scope).

Dependencies: blocked by `form-component-wiring`, `kit-contracts` and `shown-rule-one-definition`, `template-family-key` (their merged changes are the recorded inputs).

Correction 2026-11-20 (A, extraction-lane forks/contracts.md pick 8, N1 correction): extraction-lane's `kit-contracts` and `shown-rule-one-definition`, `template-family-key` change the delivered dev-build-astro kit and Step 3c that the batch children of this family read, so this leaf is also blocked by both (slots of extraction-lane: map-rebuttal-D.md X1 to X3, map-rebuttal-B.md R9).

Correction 2026-11-21 (A, extraction-lane leaf review: slots/leaf-review-B.md LR8 to LR11, slots/leaf-review-D.md LR8): revision provenance is checked by ancestry, not by the replay; composition-spine's stage 10 runs on the stage-6 checkpoint commit; schema-spine owns its replay staging.
