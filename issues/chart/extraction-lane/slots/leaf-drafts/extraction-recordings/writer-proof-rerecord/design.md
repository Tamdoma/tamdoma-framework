# Design: writer-proof-rerecord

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

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md; their corrections are applied in these picks.

8. 8a. Families and owners:
   - internal-gate-function (fidelity, pre-page): re-record here, blocked by kit-contracts, shown-rule-one-definition, loader-props-forms and assembly-finalize status-page-schema-graph, forms-declared-by-script, form-component-wiring.
   - writer-proof extract: re-record here, blocked by kit-contracts, shown-rule-one-definition; before the paid launch the capture driver stages its declared inputs inside the consumer (final-check-B F3) and the synthetic compositions carry bindings the new Step 3c accepts (final-check-B F4).
   - composition-spine stage-6 then stage-10: the held assembly-finalize draft widens and adds kit-contracts, shown-rule-one-definition; a verified stage 6 is checkpointed locally before stage 10 (final-check-B F5); the verified set also keeps `extracted-entries-regressions.test.ts` and `conditional-consumer-ts-binding.test.ts` green (final-check-D R3).
   - schema-spine worker: the held draft adds kit-contracts, shown-rule-one-definition.
   - gate-route-binding, context-delivery, unit-outcome, design families: no re-record from this chart; their replays assert gate commands and order, delivery classification, outcome-store mechanics, or design text this chart leaves unchanged (final-check-B F6, final-check-D R1).
   - Grants (N1, operator-only, pending), per family in paid sessions, each stage at most 2 attempts counting every session that starts whatever its outcome (final-check-D R2): internal-gate-function `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record`, at most 4 sessions; writer-proof `capture-writer-proof.ts --extract`, at most 2; composition-spine `capture.ts --stage 6` then `--stage 10`, at most 4; schema-spine `capture.ts --stage worker`, at most 2. Launcher pin unchanged, clean worktree at a head holding the blockers, commit only a verified set.

Split: `batch-kit-contracts` (#746: kit-contracts); `extracted-entries-truth` (#749: shown-rule-one-definition, media-value-assets, loader-props-forms, variant-component-lookup, path-like-copy, joined-step-order, check16-used-imports); `extraction-finding-owners` (#750: finding-producer, producer-defect-stop, checker-command); `lane-manifest-paths` (#753: extraction-manifest-path); `layout-import-closure` (#758: check16-layout-follow); `extraction-recordings` (unsourced, held on N1: internal-gate-function-rerecord, writer-proof-rerecord). Blocked-by only where named above.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1, 2, 3, 4, 5, 6, 7 belong to other leaves or record declined work.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a model-facing input changed, so a fresh call re-records (standing design recorded-output rule). The staging fixes are checked with no session first. The run goes only under the N1 grant; no fallback.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/`, `capture-writer-proof.ts` `extract` staging and a new session-free `--check` entry point (`extract` clears the recording before launch today; B LR7), the synthetic compositions under `fixtures/writer-proof/inputs/compositions/`.

State the change alters and its consumers: `writer-proof.test.ts` and `batch-library-map.test.ts` read writer-proof fixtures. Open for the plan: whether changed compositions change any other writer-proof replay case; a case that reads them must stay green on recorded output.

Exclusions: the writer stage recording (`--writer`, unchanged inputs); every other family.

Dependencies: blocked by `kit-contracts` and `shown-rule-one-definition`. Waits on needs row N1.
