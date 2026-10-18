# Merged map: blueprint-walk

Blind maps: [A](forks-map-A.md), [B](forks-map-B.md). Tags name the slots whose own lines support each item. Origin/main 916a0e59b.

## System view
- Target (A,B): a landing walk whose phases consume what earlier phases produce, without overlays, while website walks keep working.
- Wrong inflow (A,B): skills and blueprints declare inputs with no producer in the walk (`wireframe_path`, `ia_path`, write-content `manifest.yaml`), or the drafter and receiver name one input differently (#277).
- Wrong sensor (A,B): gaps are found at dispatch (`handoff-resolver.ts:1033`, `check-writing-pages.ts:35`). The existing static check `validate-producer-consumer-bindings.ts` scans only three website blueprints (`:14`), starts only from declared producer `consumers` (`:173`), and checks key presence, not order (`:144`, `:154`).
- Reinforcing loop (A,B): each run is unblocked by a hand overlay, so the blueprint stays broken. The landing recording bakes the workaround in: prep used the campaign brief as `wireframe_path` (`fixtures/client-voice-spine/landing/happy/meta.json:14`, `capture-landing.ts:360`, `:405`, `:422`), and the verify replay only asserts the recorded PASS (`client-voice-spine.test.ts:1849`).

## Decisions proposed
- Q1 landing source contract (A,B): O1, native landing inputs. Copy prep takes campaign, business and research inputs and writes the section sequence, and execution, verify and composition consume the prep packet and sequence. Rejected: adding wireframe or IA phases (A,B: the blueprint omits them on purpose, `advertising-landing-page.md:1355-1357`), write-content-style artifacts for landing (B), and an optional field or the brief aliased as a wireframe (A,B: body and section procedures still need it, `SKILL.md:201`, `sections/hero.md:19`).
- Q2 drafting and admission agree (A,B): O1. The resolver drafts against the same route-aware receiving contract admission uses (`validate-handoff-schema.ts:1438`, `:1571`), keeping explicit phase and overlay values. `component_map` is bound as the real JSON file from design-create-components' output. `ia_path` stays the IA file name, and a parsed page list is a different value (B). Rejected: global key renames (B: website blueprints and dev-build-astro use the current names), and restoring the union of every route procedure's inputs (B: reverses `d2e62388f`).
- A's addition to Q2: the website blueprints' `composition-maps-prep` phases bind no inputs (`local-business-website.md:111-114`), so the prep route's first entry (`prep/page-planner.md:11`, requiring `component_map`) likely rejects website drafts too since `d2e62388f`. The leaf reproduces on a website blueprint before the fix.
- Q3 early sensor (A,B): O1. Extend `validate-producer-consumer-bindings.ts` and its test to every blueprint (the list read from the blueprint folders, not a hand list) and to the consumer-to-producer direction on the effective route's required inputs: a declared upstream source must come from an earlier phase in the selected walk. Operator or business inputs and output destinations are their own classes (B). A's sharpening: a required input with no modelled source is listed by name in the check's output and counted, never passed silently, and never reported as an order proof. Rejected: a new linter or registry (A,B), and relying on dispatch errors (A,B).
- Q4 landing scope (B, A adopts): the base page, the variants that are present and the declared legal pages as SECONDARY, using the existing offer routes (`dev-build-astro/subroutines/prep/offer-reservation.md:84-85`). A run with no variants is a valid empty variant scope. A missing base page or required legal page fails.
- Shared reader (B, A adopts): one landing census (base page, present variants, legal pages, section sequence) read from the landing deliverables, used by verify and composition, and fed into the existing family rule (`family-membership.ts:49`, `:75`) rather than a second assignment algorithm.

## Proof (A,B)
- Real producer output: the landing happy recording (`meta.json:3-5`, revision 50babe6894) for prep, execution and verify artifacts. The declared-surfaces components recording and the composition-spine stage 2 recording stay as the website baseline. A landing copy plus that component library combination is labelled synthetic.
- Standing design line 15: a leaf that changes a model procedure (landing prep and execution instructions, the composition page planner) runs one real call through its consumer and checks, and re-records with existing capture machinery (`capture-landing.ts:26`, composition `recordings/README.md:3`). The leaf never hand-edits a recording.
- The verify checker is a script, so its leaf runs the real checker on the recorded artifacts with no live run.

## Proposed split (epic blueprint-walk)
1. receiving-contract-draft (#277): the resolver drafts from the route-aware receiving contract, binds `component_map`, and corrects the `ia_pages` table (`finalize/composition-validator.md:51`). blocked-by none.
2. landing-copy-sequence (#259): prep and execution input contracts, the section authority in the body and section procedures, blueprint bindings, re-recorded landing prep and execution. blocked-by receiving-contract-draft (drafting must read the new entry contracts).
3. landing-census (#260): the shared census reader, proven on the recorded landing deliverables. blocked-by none.
4. landing-copy-verify (#260): the landing route in writing verification and its repair routing. blocked-by landing-census.
5. landing-composition (#273): the landing branch in page planning, Gate 0 and extraction prep through the census and the family rule, with one recorded landing composition run. blocked-by landing-census, receiving-contract-draft.
6. producer-walk-check (no seed): the extended sensor. blocked-by 1, 2, 4 and 5, so it lands green.
