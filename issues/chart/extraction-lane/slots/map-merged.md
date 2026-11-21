# Merged map: extraction-lane

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-20, main ba779b2228). Tags name the slots whose own map holds the line. Picks marked "A proposes" are A's draft for the contracts fork, open to rebuttal.

## System

Three stuck loops (A,B,D): workers never receive `kit/contracts.md` and invent shapes (#746); the extraction checker rejects correct data and blames `dev-extract-batch` for every finding, so a worker that can only change data is asked to fix compositions and components (#749, #750); two lanes write one `<output_path>/manifest.yaml` (#753). Check 16 reads one import level and one map entry per file (#758, #749 item 8). One rule ("required means shown") has several implementations, and each past fix patched one copy (D S1, B F8).

## Options by outcome

O1 #746 contracts delivery (A,B,D). Add `contracts: kit/contracts.md` under dev-build-astro `kit:`. Delivers to all routes and to both batch children (`dev-extract-batch`, `dev-assemble-batch`) through `context-build.ts` `buildContext`. Fits: D measured every render with contracts (largest default route 228.5 KB of about 278.7 KB); B rebuilt Buffalo's 7 assembly groups (187.7 to 261.2 KB, two on page 10). Guard already exists: `context-paging-walk.test.ts` fits every route and batch render (D). Rejected: route-scoped library copy (D O2), child copies (B). Cost: 19.4 KB per render. D R3: workers then read kit section G "Required Section Fields", which must state O2's rule.

O2 #749 items 1 and 7, one shown rule (A,B,D). Buffalo implemented it twice with different predicates; B and D each ran Buffalo's `requiredSectionFieldErrors` and found a blank shown heading with valid prose passes the coverage gate, while Buffalo's entry checker fails it (B F8, D F2.1 table). Pick (A,B,D): one predicate in a shared module both checkers import (D: `_shared/libraries/binding-resolution/index.js`, already imported by both); rule: a blank ref-bound shown non-heading prop passes only when another prop of the same section carries non-heading text from the same writer source; a shown heading is never exempt (D); text resemblance or any nonempty sibling is not source membership (B). Call sites: `shownFieldErrors` (section-contract.js), `checkBinding` blank-shown block (candidate-binding.js), the entry checker. Prose states the same sentence: compositions kit/contracts.md "Required means shown", dev-build-astro kit/contracts.md section G, content-extraction.md Step 3c, `_shared/schemas/section-shape-contract.md` (D). Proof: D's six-row table (prose pass, heading-only fail, blank heading + prose fail, blank heading + list fail, intro repeats heading fail, all blank fail) through both checkers, plus B's wrong-source body, blocks-only heading, literal and outside rows. Rejected: port Buffalo's two copies (carries the hole), drop the coverage gate's shown check (D O3: `extract-template-family.ts` uses it as its only halt).

O3 #749 items 2 to 6, entry-checker false positives (A,B,D). Port per mechanism, not the whole Buffalo file. Item 2 media by value shape, existing file passes and missing sibling fails (B,D). Item 3 loader reads `type Props = {...}`, unresolved named member shape unknown; B and D add: an unreadable Props form (`A & B`, `import type { Props }`, D adds `interface Props extends Base`) must surface as the existing `props-unavailable`, not a silent `{}` pass (D R8, R9; B F4 "do not silently bless it"). Item 4 both checkers resolve via existing `sectionComponent`; no fall-through to base Props when the selected file is bad (B). Item 5 `looksLikeRef` hunk only; Buffalo's candidate-binding.js diff also carries #748 and #742 hunks owned by composition-contracts (B D2, D R10). Item 6 join inside one array item, order kept; add reversed and swapped cases (B,D). A proposes one leaf for items 2 to 6 (D L3); B lists them as separate independent leaves.

O4 #749 item 8, check 16 used imports (A,B,D). Any map entry for the imported file counts used; a declared wrapper naming a map component marks it used. Fixture: base and image variant sharing a file in either map order, a sheet wrapper, a genuinely extra file still failing (B,D). No dependency on O5 (A,B,D).

O5 #758, check 16 layout (A,B,D). Imports and render order must come from the same file, or a missing-import finding becomes a render-count finding (B,D). Shared caller: check 17 overflow (B,D). Follow rule: D one hop, only to a single non-map `.astro` import that itself imports map components, only when the page imports no map section component; B follow the rendered local layout edge at its render site, no blanket recursive union. A proposes D's rule plus B's condition that the layout is rendered in the page body. Fixtures (B,D): family route importing sections, member page importing layout, layout missing a section, layout with an extra section, wrong order, page importing two non-map files, unrendered layout, unresolved import. Rejected: once per family (A,B: loses a member rendering the wrong layout), wait for #649 (D O2).

O6 #750 item 1, producer per finding (A,B,D). Replace the hard-coded `PRODUCER`. B correction: assign by which artifact is wrong, not by finding kind alone; Buffalo's `count?: number` with data `"3"` routes to component build though the data is wrong. Paired fixtures: correct Props + wrong extracted value → `dev-extract-batch`; invalid authored binding → `design-create-compositions`; unreadable or wrong component → `dev-build-astro`; mixed finding; secondary missing field (B). `REPAIR_OWNERS` `composition` row: D Q2 found no consumer (only `context-build.ts` checks `inputs.repair.kind` on direct handoffs, and halt.md re-dispatch sets no `inputs.repair`); A checked `context-build.ts` direct-handoff branch: the check runs only when `inputs.repair` is a record. A proposes: drop the row (4a, nothing consumes it). B proposed registering it.

O7 #750 item 2, finalize stop (A,B,D). No new `HALT: PRODUCER_DEFECT` code: halt.md `## Producer-Defect HALT` already covers every HALT and failed in-phase step, and `common-boilerplate.md#halt-protocol` holds the bound. coverage.md says: on findings whose producer is not this skill, stop under the existing HALT protocol carrying the finding lines and producer. Consumes O6's labels (B). One leaf with O6.

O8 #750 item 3, exact checker command (A,B,D). Keep. Every flag value from a declared subroutine input or named handoff field; coverage.md today lacks writer dir, writer manifest, composition, component map, IA (D). B: per-cohort invocation (matching units, composition and batch log per family), union covers the manifest; landing run without a website writer manifest proven separately. D R16: a function check that parses the command out of coverage.md and runs the script's own argument parser. D R17: `test/offer-scoping/run-fixtures.ts` literals stay. One leaf with O6 and O7.

O9 #750 item 4, Gate 12 rerun in fidelity-gate.md (A,B,D): drop. Component build runs `parallel-with` extraction (D, local-business blueprint), so the rerun cannot stop extraction; extraction finalize already checks built Props and O6 routes it; the rerun needs four undeclared inputs. Signposts 3a/4a. Recorded as declined, no leaf.

O10 #753 lane manifests (A,B,D). Extraction manifest beside `_content-batch-assignments.yaml` in the `.spec` context dir; assembly keeps `<output_path>/manifest.yaml`. Verified break in Buffalo's port (B,D): `batch-lane.ts` `resolveOutdir` resolves the output root from the manifest's own `output_dir` relative to the manifest dir; a moved manifest without top-level `output_dir` sends worker writes into `.spec` (B evaluated Buffalo's saved manifest: `.spec/.../src/data/pages/about-us.json`). Fix: the extraction manifest carries top-level `output_dir: /<output_path>` (D precedent `test-audit-technical-seo/.../compute-audit-batches.md`); same gap on the offer branch on main, a done-criterion (D R18, B A1). `unit-outcomes.json` sits beside the manifest, so each lane gets its own outcomes store (D). Readers to align: compute-content-batch-assignments.md Steps 4.5, 4.6 and offer note; `content-extraction-coverage.md` fallback; `parallel.md` rewrite step naming the path; `skill-partitioning-migration.md` "Always `[output_path]/manifest.yaml`"; `run-extract-worker-reads-proof.ts` site path (B,D). Binding: prep declares the manifest path it publishes so the orchestrator binds `manifest_path` on batch, finalize and verify handoffs (B A2); D prefers removing the verify fallbacks for a required `manifest_path`. A proposes: keep the corrected fallback derivation (lead agent's pick, the context-dir path) and declare the published path in prep; no new path engine (A,B,D). Proof: `batch-lane.ts create` fixture, unbound and offer, rendered `inputs.output_path` is the project; one unit id present in both lanes keeps distinct JSON and Astro paths after assembly prep (B A3, D). Buffalo's compute-batch-assignments.md hunk (noindex status pages) belongs to assembly-finalize `status-page-schema-graph`, not here (A,B).

O11 recordings (B,D; A's map was wrong). F1 changes the delivered prompt of every dev-build-astro session. internal-gate-function records two dev-build-astro sessions (fidelity at component build, pre-page at page-assembly prep), so the one re-record leaf stays in this chart, blocked by the contracts leaf and assembly-finalize `status-page-schema-graph`, `forms-declared-by-script`, `form-component-wiring` (B,D). A found more: composition-spine stage-6 records `dev-extract-batch`, stage-10 and schema-spine worker record `dev-assemble-batch` (`fixtures/*/recordings/*/meta.json`); both batch children render the parent kit, so F1 also stales those. The held assembly-finalize drafts (`slots/leaf-drafts/assembly-recordings/`) cover stage-10 and schema-spine worker only, blocked by assembly leaves. A proposes a dated N1 correction: those drafts also block on the contracts leaf, and composition-spine's draft widens to stage-6 then stage-10; drafts stay where held, all waiting on N1. Grant bound: D at most 2 recorder invocations (each two sessions), B one invocation with two sessions. A proposes at most 2 invocations of `run-internal-gate-function-proof.ts --record`, counting every invocation that reaches a paid session, and at most 2 sessions per invocation (nested bound), launcher pin unchanged, clean worktree.

## Split (A proposes, from D L1 to L8 and B D1)

| Issue (completion owner) | Leaf | Blocked by |
|---|---|---|
| batch-kit-contracts (#746) | kit-contracts | none |
| extracted-entries-truth (#749) | shown-rule-one-definition (items 1, 7) | none |
| | entry-checker-truth (items 2 to 6) | none |
| | check16-used-imports (item 8) | none |
| extraction-finding-owners (#750) | finding-producer (items 1 to 3; item 4 declined) | none |
| lane-manifest-paths (#753) | extraction-manifest-path | none |
| layout-import-closure (#758) | check16-layout-follow | none |
| gate-function-recordings (unsourced) | internal-gate-function-rerecord | kit-contracts, status-page-schema-graph, forms-declared-by-script, form-component-wiring; waits on N1 |

File overlaps only, no consumed output: entry-checker-truth, shown-rule and finding-producer all edit check-extracted-entries.js (D: entry-checker fixtures assert kinds without producer suffix where possible); check16 leaves share `checkCompositionParity`; finding-producer and open `repair-gate-exits` share gate-repairs.ts (now unedited if the row drops).

## Pitfalls and what removes them

- Contracts page headroom shrinks: existing `context-paging-walk.test.ts` (D R1).
- Kit section G states the old rule after delivery: O2's prose sites include section G (D R3).
- Exemption becomes "any text passes": same-source non-heading text required; "intro repeats heading" stays failing (D R4).
- Unreadable Props silently pass: `props-unavailable` for unreadable forms (B,D).
- Over-following layouts adds extra-import findings for header/footer: one hop, only when the page imports no map section (D R21).
- Moved manifest without root writes data into `.spec`: top-level `output_dir` and the create fixture (B,D).
- Consumer mid-run at the old path fails loud, no fallback (6a; D R19). Buffalo's local framework diverges until N10's operator rerun; its moved manifest then needs regenerating (D Q10), operator note only.
- Re-record stale on arrival: blocked by every input-changing leaf (D R25); recorder deletes both dirs before capture: own worktree, commit only when both stages pass (D R24).

## Open questions and differences

- D: one leaf for items 2 to 6; B: separate leaves per item.
- `REPAIR_OWNERS` `composition` row: B register, D show a consumer or drop, A drop.
- Verify fallbacks: D remove for a required input, B and A bind from prep outputs and keep the corrected derivation.
- Re-record bound: B one invocation, D two.
- B Q1: can two offers share one workspace/project context path? Needs an identity example before claiming offer isolation.
- D Q8: content-extraction.md Step 3c worker HALT stays, restated with O2's rule.
- D R15: coverage.md "`pages[]` entry" vs manifests' `units[]`: in finding-producer only if in scope.
