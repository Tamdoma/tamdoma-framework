# Design: checker-command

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

### Source decision: #750 lead agent (starting recommendation under signpost 3a)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

Same consult and delegation as Tamdoma/tamdoma-framework#748 and #749. Applied locally:

1. **Real producer per finding.** `check-extracted-entries.js` names each finding's real producer instead of the hard-coded `PRODUCER = 'dev-extract-batch'`:
   - binding-missing, binding-invalid, n1-unresolved and shown-not-in-Props go to `design-create-compositions`.
   - props-misfit and props-unavailable go to `dev-build-astro`.
   - Everything else goes to `dev-extract-batch`.
   - `REPAIR_OWNERS` in `_shared/scripts/gate-repairs.ts` gains `composition -> design-create-compositions / apply-change`.
2. **Stop and route non-data findings.** `dev-build-astro/subroutines/finalize/coverage.md`: a finding whose producer is not dev-extract-batch is not data residue. Finalize stops with HALT naming the finding lines and producer, so the orchestrator's producer-defect repair (`.claude/workflow/orchestrator/halt.md`) re-dispatches that producer.
3. **Exact checker command.** coverage.md now gives the full checker command line, including `--asset-root <output_path>` (the Astro project root, because `/media/x` maps to `/public/media/x`).
4. **Shift left to component build.** `dev-build-astro/subroutines/phases/fidelity-gate.md` gains one item: after components are built, rerun Gate 12 (`check-candidate-bindings.js ... --component-root <output_path>/src/components`), so Props-vs-binding defects surface in the phase that made them.

Not in scope: dev-extract-batch workers cannot run the checker themselves within their two-turn budget (`dev-extract-batch/SKILL.md` line 48 vs `phases/content-extraction.md` line 234), so data defects still first appear at finalize. Fable flagged this. It is left open.


### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md; their corrections are applied in these picks.

2. 2a. One leaf per independently checkable outcome (signpost 5a; B R4): items 2, 3, 4, 5, 6 and 8 of #749 each a leaf; #750 item 1 `finding-producer`, item 2 `producer-defect-stop` blocked by `finding-producer` (consumes its producer labels), item 3 `checker-command`. Rejected 2b and D's grouped L3: a loader or step-order failure would hold the unrelated media fix.
   - `path-like-copy`: `candidate-binding.js` `looksLikeRef` takes `/^(\/|\.\.?\/|#)/`; `check-extracted-entries.js` `checkLeafTargets` takes `/^\.?\.?\//`, no `#`, so a `#` value on an asset-role leaf keeps passing (final-check-D K1).
   - `loader-props-forms`: the loader returns its unreadable result for `A & B` with a named part, `import type { Props }` and `interface Props extends Base`; the checkers surface it as the existing `props-unavailable`. Producer stamping is `finding-producer`'s (final-check-B F2). `component-build.md` Step 2 states the Props forms the loader reads.
   - `checker-command`: the checker resolves each manifest unit's composition from the manifest row (custom by unit id, template by the row's template) so one command covers a mixed manifest; the cohort-manifest option is rejected because the path hook admits only `manifest.yaml` and `_content-batch-assignments[.candidate].yaml` in the context dir and `checkManifestRule` admits one manifest (final-check-D K4). Open for the plan: how the command takes every batch log of the extraction run. Proof by functional invocation (B R7).

Split: `batch-kit-contracts` (#746: kit-contracts); `extracted-entries-truth` (#749: shown-rule-one-definition, media-value-assets, loader-props-forms, variant-component-lookup, path-like-copy, joined-step-order, check16-used-imports); `extraction-finding-owners` (#750: finding-producer, producer-defect-stop, checker-command); `lane-manifest-paths` (#753: extraction-manifest-path); `layout-import-closure` (#758: check16-layout-follow); `extraction-recordings` (unsourced, held on N1: internal-gate-function-rerecord, writer-proof-rerecord). Blocked-by only where named above.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1, 3, 4, 5, 6, 7, 8 belong to other leaves or record declined work.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a functional invocation shows the command works; a Markdown parse would break on harmless rewording. No model stage runs in this leaf; a changed model-facing text is re-captured by the re-record leaves under N1 (signpost 5a).

## Leaf architecture

Owned surfaces: `finalize/coverage.md` inputs block and command line (D LR5); per-row composition and log resolution and the offer census input in `check-extracted-entries.js` `main`; fixtures. Step 4.5 row fields are not changed (no new row field; D LR4).

State the change alters and its consumers: the checker's inputs. `main` today iterates every `--manifest` unit and halts `INVALID_INPUT` when `--composition <dir>` lacks a unit's file (D X4). Open for the plan: the batch log source per unit, from the existing candidates `unit-outcomes.json` `evidence.log_path` beside the manifest or `_content-batch-assignments.yaml` `unit_ids` (D LR4). `main` reads `--writer-manifest` unconditionally today; the offer path replaces it with the landing census (B LR2).

Exclusions: producer labels (`finding-producer`); the finalize stop (`producer-defect-stop`); the manifest's location (`extraction-manifest-path`).

Dependencies: none (B R4).
