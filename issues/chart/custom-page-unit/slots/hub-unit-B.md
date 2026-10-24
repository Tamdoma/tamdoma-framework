# Hub unit: blind notes B

Inspected 2026-10-20 at framework `5ee9b523642b53cd4bad131d8dbefcc6f8273522`. These are independent positions on Q1–Q3. No current Findings or peer notes were read. Repository inspection was read-only. No model calls or implementation tests were run.

## Q1. Writing unclaimed TYPE CUSTOM pages

### Pick, reason and cost

Add `CUSTOM → custom-page → units/custom-page` for all scopes, after the existing URL-keyed mappings. Use `custom-pages/[unit_id].md` and artifact `page_type: custom`. Match the IA **TYPE** column, not its separate composition `pageType` column.

The unit writes the page's supplied editorial sections using its IA display title, SEO, business facts, voice/customer sources and permitted internal links. Wireframes remain the authority for section IDs and order. Require a render-ready page title from IA rather than deriving it from the route or using an SEO title as the display label. Do not require a service process, location, product inventory, pricing or FAQ merely because another writer requires them. A landing page with no children must remain valid.

Keep canonical listings in navigation/composition `dataSource`. The custom writer owns editorial framing and body copy, not a second inventory of services, locations or products. Existing missing-input and source-quality refusals still apply.

Cost: one scoped writer contract plus its necessary prep, dispatch and artifact registration. In particular, update `write-batch/SKILL.md` `batch.units`, the parent subroutine/context declarations, contract lists, canonical output paths, manifest directory initialization and the quickref. Trace extraction and verification consumers before changing them. Do not widen consumers that already use manifest paths and accept this artifact.

### Rejected options

- **O1:** Reuse `service-page`. It requires primary service/location data and a service-specific process. A `/locations/` or `/gallery/` hub does not meet that contract.
- **O2:** Reuse `resource-page`, `category-page` or `commerce-functional`. Their contracts describe an educational article, product taxonomy or commerce UI. Removing those requirements would broaden existing units and affect their current callers.
- **O3:** Enumerate hub URLs or change upstream TYPE values to a convenient existing type. URLs vary by site and scope. The producer already intentionally emits TYPE CUSTOM, so the consumer should support that type directly.
- **O4:** Make `custom-page` the default for every unknown TYPE or every `pageType: CUSTOM`. This hides unsupported types and can bypass existing writers, including the homepage and About page.

### Evidence: tier, source and date

- **E1, operator, 2026-10-19:** `INTAKE.md`, source #301, reports a consumer `custom-page` workaround and repeated update removal. This establishes the requested behavior and compatibility naming. The consumer implementation itself was not available in the permitted material.
- **E2, better-than-training, inspected 2026-10-20:** `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `Step 4: Determine Unit Types`, has URL precedence and no CUSTOM row. Local, B2B, B2C and ecommerce architecture templates emit CUSTOM hubs. `.claude/skills/arch-create-ia/SKILL.md`, `Step 3.5`, separately defines composition pageType. These establish an all-scope TYPE mapping without changing composition classification.
- **E3, better-than-training, inspected 2026-10-20:** Existing unit `Purpose` and `Step 1` sections require service/location labels, resource topics, category hierarchy or commerce functions. `write-batch/SKILL.md:15–31` supplies the actual unit dispatch registry. `contracts.md`, `Required Unit Spec Fields` and `Render-Ready Field Contract`, plus `.claude/docs/canonical-data-sources.md`, constrain inputs and ownership. These rule out simple relabeling and a writer-owned hub inventory.

### Pitfalls and what removes them

- **R1:** CUSTOM steals core pages. Remove this with URL-first resolution and regression cases for the existing core routes, retaining their present scope restrictions.
- **R2:** A generic writer invents details to satisfy a copied service template. Remove this with the scoped editorial contract, sourced facts and authoritative wireframe sections rather than a fixed service outline.
- **R3:** Prep emits a unit the worker cannot load, or a file extraction cannot find. Remove this with real context injection, batch creation/sync and manifest-path consumption in the proof, including a nested hub route.
- **R4:** Hub cards duplicate canonical navigation entities. Remove this by preserving `dataSource` ownership and refusing canonical enumeration inputs under the existing rule.

### Question the fork does not ask

**Q4:** What is the exact source field for the CUSTOM page's display title, and how are its page-specific wireframe sections selected? Lock those bindings before implementation. A new unit name alone does not settle its input contract.

## Q2. A page with no Step 4 mapping

### Pick, reason and cost

Halt prep with an explicit unmapped-page error before it publishes a usable manifest or batch assignments. Resolve the full IA page set before writing the current run's specs. Report every unmatched row with IA path/section, TYPE, route and active scope, so the upstream row or the missing supported mapping can be corrected. Do not emit a made-up unit type, mark the page complete, or continue with a successful subset.

Cost: a small admission step and a clear failure result. Previously skipped pages will now stop the run, which exposes the existing broken coverage rather than creating a new writing restriction. Existing per-unit failures with a known unit type, such as missing product facts, retain their current behavior.

### Rejected options

- **O5:** Warn and continue. The run can still appear complete while an intended page has no artifact.
- **O6:** Default to custom-page. An unknown TYPE is not evidence that its content fits the CUSTOM contract.
- **O7:** Create a failed unit with no valid dispatch type, or let the worker detect it later. This publishes an invalid plan and cannot give the omitted IA page a reliable writing path.

### Evidence: tier, source and date

- **E4, operator, 2026-10-19:** `INTAKE.md` expects every emitted IA page type to have a writing path. Its reported failure is missing units, not merely poor copy.
- **E5, better-than-training, inspected 2026-10-20:** `extract-unit-specs.md`, `Validation`, already requires every IA page to have a corresponding spec and every spec to have a valid type. `init-manifest.md`, `Step 1`, inventories existing spec files. `batch-lane.ts:99` validates the manifest partition. Neither latter inventory can discover an IA page omitted before spec creation. Coverage therefore belongs at the IA-to-spec boundary.

### Pitfalls and what removes them

- **R5:** Stale files make a failed prep look successful. Remove this by returning failure without advancing to manifest initialization or publishing assignments. Do not delete a previous successful run's artifacts as part of this change.
- **R6:** Unknown TYPE silently becomes CUSTOM because composition pageType is CUSTOM. Remove this by retaining the two-column TYPE/URL resolution and reporting the unmatched TYPE explicitly.
- **R7:** This refusal is mistaken for permission to implement every missing IA type. Remove this with explicit scope: add CUSTOM support and the unmapped refusal only. Other missing mappings require their own decision.

### Question the fork does not ask

**Q5:** Should the failure use `UNMAPPED_IA_PAGE` as its fixed reason code? Lock one code for the machine-facing result. Judge the diagnostic prose by whether it identifies the rows and correction, not by exact wording.

## Q3. Proof under the recorded-output rule

### Pick, reason and cost

Use fresh recorded prep and writer interactions under covering grants, then replay those outputs through real current consumers. The mapping is model-facing Markdown, not an executable mapper. A test that reads the new row cannot prove prep follows it. Existing service-page recordings cannot establish that the new unit writes a hub.

The proof should cover these outcomes:

- **A1:** Real prep maps representative unclaimed CUSTOM pages from Local, National and Ecommerce inputs to custom-page exactly once. Include a nested hub and a landing page without children. Existing URL-keyed core pages retain their mappings. Compare the input IA route set with the produced specs and manifest rather than maintaining a copied catalog of supported types in a test.
- **A2:** A real prep run with an unsupported TYPE fails with the offending row identified and does not publish a successful partial plan. An existing supported TYPE with composition `pageType: CUSTOM` retains its TYPE/URL mapping.
- **A3:** Real write-batch context injection loads the new subroutine, and a recorded writer produces a sourced custom artifact at its manifest path with the requested sections, correct route, display title and metadata boundary. Agent judgment assesses invented promises and factual support. Deterministic checks assess structure and paths, not exact copy. Existing extraction consumers must accept the artifact from that path and preserve its content contract.

For the reported mapping bug, obtain fail-before/pass-after evidence using the same realistic IA case on the base and repaired head. For newly added dispatch behavior, deliberately remove its registration and show the real context/dispatch check fail. Replaying a recorded successful model answer after damaging its prompt does not prove that prompt is correct.

Reuse existing acceptance-consumer, session capture and replay facilities. Run real batch/context/verification commands at the reviewed head. Preserve capture command, source inputs, revision/date, model settings, transcript, outputs and cost. Refresh downstream model stages whose inputs changed, including extraction if the new writer output is its input. Reuse a recording only after establishing its inputs remain valid. No fresh model call is needed on every merge when valid recordings suffice.

Cost: fresh baseline/head prep evidence, a new-unit writer capture and any affected downstream capture, followed by inexpensive deterministic checks. Exact launches and spend need a covering grant before execution. If the existing helpers cannot capture/replay these cases without new orchestration machinery, deliver that machinery as a prerequisite leaf rather than building it inside this product leaf.

### Rejected options

- **O8:** Grep for CUSTOM/custom-page or compare prose wording. This proves declarations exist, not that the consumer maps or writes pages.
- **O9:** Hand-author passing model output or reuse an old service-page answer. Neither records the changed mapping and new writer contract being exercised.
- **O10:** Run a full website/browser deployment or require fresh paid calls on every merge. The changed boundary is prep, writing and artifact consumption. Extend proof to rendering only if a locked outcome or an observed consumer constraint requires it.

### Evidence: tier, source and date

- **E6, operator, inspected 2026-10-20:** Brief-named standing design requires real provenance, refreshed recordings for changed model-facing inputs, cheapest sufficient boundary proof and a prerequisite for missing proof machinery. Opening-map X2 applies that rule to this chart.
- **E7, better-than-training, inspected 2026-10-20:** `.claude/hooks/tests/writer-proof.test.ts` demonstrates recorded write-batch and extraction output consumed by real checks. Its capture driver uses acceptance-consumer/session helpers but targets existing service/pricing inputs, so its recordings do not prove CUSTOM support. `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, `createAcceptanceConsumer`, requires a clean source head and an already trusted consumer root.
- **E8, better-than-training, inspected 2026-10-20:** `fixtures/client-voice-spine/scripts/capture-shared.ts` exports parameterized `runSession` and `recordSession`. `capture-website.ts`, `runHappy`, exercises prep, real batch creation, write-batch, sync and verification. `write-batch` declares the dispatch registry; `init-manifest` runs real batch fit before assignment publication. These provide existing proof building blocks, not evidence that the new cases already pass.

### Pitfalls and what removes them

- **R8:** Recorded outputs stay green after a prompt changes. Remove this by recording the changed inputs at the implementation head and checking their provenance, rather than treating fixture replay as a prompt execution.
- **R9:** A test of a replacement mapper bypasses actual agent prep. Remove this by capturing the real prep interaction and checking its output against that run's IA inputs.
- **R10:** A live call occurs before trust, grants or helper capability is settled. Remove this by resolving those prerequisites during readiness and naming exact capture commands before the leaf opens. Do not silently substitute handwritten output.

### Question the fork does not ask

**Q6:** Which exact existing capture invocation and trusted consumer roots will run A1–A3, under which launch/spend grant? Existing helpers are present, but this exchange has not proven the complete new-case invocation. Settle that before claiming implementation readiness.
