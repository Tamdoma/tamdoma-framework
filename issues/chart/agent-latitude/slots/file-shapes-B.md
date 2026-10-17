# Slot B: File shapes

Blind notes, 2026-10-16. No implementation or workflow run. Pilot Taken now includes network-plan through content-verify. Recommendations apply first to that segment, with paired evaluation and the existing identity/approval protections unchanged.

## Q1. How should machine readers check shared files?

### Pick, reason and cost

Publish one reusable parser/validator with the existing artifact owner, and run it when each execution loads the file. Return a validated type to the reader. The writer uses the same contract before publishing. Downstream functions in that execution trust the validated value. Do not introduce a second registry, a scanner that proves imports by spelling, or a new schema language.

**Start with `03-ia/sitemap.json`.** The concrete flow is:

- `arch-plan-satellite-network/scripts/network-plan.ts:1138` writes it. That script already imports `generateSitemap` and `validateSitemap` from `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:52` and validates the combined sitemap at :1022.
- `write-satellite-content/scripts/prepare-briefs.ts:241` loads it through `readJson<SitemapDoc>`. That helper (:84–91) checks existence and JSON syntax, then casts. The local interfaces (:145–159) are not runtime validation.
- `write-satellite-content/scripts/verify-network.ts:322–342` independently reads a reduced sitemap shape. A broad catch currently turns a missing/unreadable sitemap into null roots and an empty page map, skipping some checks.

The canonical owner should remain **arch-differentiate-satellite-anatomy**, whose existing `data/sitemap.schema.json` and `validateSitemap` define the format. Network-plan is a writer using that owner, not a reason to create another schema under its own directory. Extract the reusable contract from the generator if importing the generator brings unrelated CLI work. Proposed exports are a validated `Sitemap` type and `parseSitemap(value, sourcePath)` or equivalent. The public loader parses bytes once and calls it. Exact function naming is not an acceptance criterion.

Reuse the existing JSON Schema and semantic checks, including legal page kinds, unique URL paths and parent relationships. Do not retain separate handwritten reader interfaces or a second field definition alongside the schema. Choose a locally supported type derivation mechanism during implementation, or publish one validator-owned type with a proven relationship to the schema. Do not claim a generic `as T` proves that relationship. No new validation dependency is justified solely by this pilot.

Replace the prep cast and verification catch with the shared validated loader. Missing, malformed or wrong-shaped required sitemap input becomes a file-specific failure before it can produce a successful incomplete result. Preserve the file path and validation detail. Do not fall back to an empty array or a legacy alias unless that compatibility behavior is an explicit supported contract.

**Coverage is a separate behavioral invariant.** For an initial content run, derive expected work from the authorized affected sites and validated planned pages. Require prep's emitted page-unit identities to cover those selected pages, and final verification to account for the required units with outputs or explicit non-success outcomes. Compare identities, not only counts: two copies of one slug must not cover two different pages. For an update, derive expected work from the actual selected ideas/units and their accepted or rejected outcomes. A legitimately empty update can be a no-op when its authoritative selection is empty. A missing file, missing field or failed parse cannot manufacture that no-op. This is not a rule about heading wording or sentence order.

**What disappears:** for this migrated boundary, replace schema/location declaration pairing, path-tail reader discovery as a blocker, writer-promotion findings, and direct-schema-import checks with the actual loader plus producer-to-consumer tests. Do not require a `reads:` entry merely to prove a call already exists. Keep declarations still used for output ownership, path permissions or dispatch until admission assigns their replacement owner. The old proposed file-pairing rules are not all shipped today, so omit unimplemented requirements rather than building them and then adding exemptions.

**What proves it:** feed output from the real planner into prep and verification. Mutate a consumed field to the wrong type or name and require a useful failure. Remove expected page coverage and require non-success. Accept equivalent JSON whitespace/key order and valid content changes that preserve the machine contract. Run the shared loader indirectly through a library in one case so a direct-import spelling rule cannot sneak back in.

Cost: extracting the existing contract, aligning the planner's and content reader's types, replacing duplicated loads, and adding a few meaningful integration cases. A schema-valid artifact can still contain false facts or missing work. Those require outcome checks and review.

### Rejected options

- O1: New JSON Schemas and declarations for every boundary between prose subroutines. This creates files where no persistence or machine interface is needed.
- O2: TypeScript casts alone. They do not check disk data.
- O3: Independent schemas for each reader. They recreate incompatible descriptions of the same file.
- O4: Blanket tolerant parsing that repairs renamed fields, coerces types or supplies empty defaults. It can hide the exact mismatch the chart exists to prevent.
- O5: Treat every possible extra field as harmless without checking current consumers. The sitemap schema is currently closed. Preserve its supported domain initially. If additive extension is needed, decide it once in the canonical contract and test existing consumers, rather than loosening all schemas in this fork.

### Evidence, tier and date

All read 2026-10-16. **Operator:** chart Destination, file-shapes Carries and pilot Taken 2a/3a. **Practitioner:** Ian Robinson's [Consumer-Driven Contracts](https://martinfowler.com/articles/consumerDrivenContracts.html) draws on his Thoughtworks service-integration work and explains why providers need evidence of consumer obligations. Martin Fowler's [Tolerant Reader](https://martinfowler.com/bliki/TolerantReader.html) favors a single read boundary and accepting changes irrelevant to the consumer. They agree on avoiding needless coupling. Fowler emphasizes tolerance, while Robinson makes consumer obligations visible to the provider. Here, that means accepting harmless serialization variation while rejecting missing consumed fields, with real consumer tests. It does not mean guessing an absent field's meaning.

**Better-than-training:** source paths above, `generate-sitemap.ts:188–189,682–705`, and its `data/sitemap.schema.json`. [Pact's consumer-testing guidance](https://docs.pact.io/consumer), read 2026-10-16, distinguishes integration assumptions from testing all provider behavior. This supports a few consumer-relevant tests, not adopting Pact or constructing a broker for local files.

### Pitfalls, valid variation and retirement

| Mechanism | Defect prevented | Valid variation accepted | Removal condition |
|---|---|---|---|
| Shared boundary loader | Runtime data diverges from reader assumptions, or malformed input silently disables checks | Different JSON formatting, valid optional values, use through a shared library | Last persisted/external consumer disappears or another canonical boundary fully replaces it. Operator reviews removal of enforcement |
| Expected-work reconciliation | Zero or partial processing reported as complete | Authorized subset/update, explicit empty selection, different processing order where order has no contract meaning | Task no longer has a completeness obligation, or another owner proves the same obligation. Never remove merely because it caught nothing recently |
| Real writer-to-reader test | Writer and reader validate different invented fixtures | Legitimate producer evolution retaining consumed behavior | Consumer retired or test demonstrably duplicated by a stronger maintained case |

Do not make a reader validate the same loaded value at every helper call. A later execution or modified file crosses the boundary again and must be loaded again. Hash-only reads retain byte semantics without unnecessary shape validation.

### Missing question

Is an unavailable sitemap deliberately supported in any non-pilot verify route? The current catch describes a fallback but does not establish that it is acceptable for the selected pilot. Resolve that caller contract before changing all uses. For the planned pilot, a required sitemap must not silently disable checks.

## Q2. What should agent-read Markdown or HTML need?

### Pick, reason and cost

A human-language artifact needs an identified source, relevant scope and enough content/evidence for its assigned use. Its reader judges meaning. It does not need a JSON Schema for its prose, a fixed heading sequence or a declaration-pairing gate just because another skill reads it. Keep executable islands strict when a script actually parses them.

The pilot supplies a concrete mixed example: `write-review-copy/subroutines/lanes/satellite.md:7–23` reads authored page bodies, the writing brief and page-job instructions, then edits `04-content/bodies/<slug>.body.md`. The reviewer judges copy quality. The same body has an assembly sentinel and link targets that scripts consume, and adjacent evidence JSON binds claims and hashes. Keep the machine contract for the sentinel, targets, evidence and assembly result. Allow different paragraph structure and wording when the page's substantive requirements are met. Removing arbitrary prose layout checks must not authorize changing a link target, forging a claim or bypassing assembly.

Do not classify by extension alone. `voc/research.md` is also not currently prose-only: `write-content/subroutines/prep/extract-unit-specs.md:137–145` calls the writer's `check-voc-research.ts`, and the landing-copy consumer references that same check. The checker parses structured research fields and distinguishes usable evidence from a documented empty result. That existing executable portion needs a contract review, not automatic deletion under a “Markdown is free text” rule. Conversely, its presence does not justify schema-validating every sentence for all eleven readers.

For genuinely agent-read HTML, assess the rendered/content requirement. Keep DOM selectors, IDs or embedded data strict only where another program depends on them. Do not infer an exact DOM serialization requirement from the fact that the file is HTML.

Cost: a reviewer must inspect substantive evidence. A parser cannot cheaply decide whether the copy answers the question, and a reviewer verdict does not establish machine validity.

### Rejected options

Reject converting prose wholesale to JSON to obtain a pass/fail gate. Reject deleting real parsers because the extension is `.md`. Reject a universal heading or minimum-word check as proof of completeness. Reject a prose instruction claiming a validator was run as proof that it ran.

### Evidence, tier and date

**Operator:** function over form and the pilot's actual copy-review step. **Better-than-training:** satellite review lane, `write-satellite-content/scripts/content-weaver-contract.ts:289` (Markdown parsing), `write-content/subroutines/prep/extract-unit-specs.md:137–145`, `write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md:17`, and `write-research-voc/scripts/check-voc-research.ts:1–15`, read 2026-10-16. The practitioner boundary/consumer-obligation sources under Q1 support separating executable requirements from incidental representation.

### Pitfalls, valid variation and retirement

Agent review prevents meaningful omissions and unsupported claims, accepts equivalent organization and wording, and is removed or narrowed when another review demonstrably owns the same quality obligation or the deliverable is retired. Mechanical checks on embedded data prevent broken assembly or evidence binding, accept prose changes outside that interface, and disappear with the final machine consumer. Do not create a mandatory per-file reviewer service. Use the existing review task.

### Missing question

Which parts of each of the 18 Markdown/other files are actually parsed? The Count's extension grouping cannot answer that. The current pilot's mixed body/evidence interface is enough to decide first, without migrating every research document now.

## Q3. Which files move first?

### Pick, reason and cost

Migrate **the confirmed machine boundaries of the chosen pilot**, starting with sitemap. Being absent from today's declarations is not an exemption. Being in the Count is not enough to force immediate migration.

1. **A1: Sitemap first.** `network-plan.ts:1138` publishes `03-ia/sitemap.json`; prep reads it at :241 and verification at :330. There is an existing owner schema/validator and a concrete unsafe catch to replace. This is the smallest useful proof of the mechanism.
2. **A2: The rest of the prep input group, as needed for the pilot.** `network-plan.ts:1136–1143` writes persona, link-plan and dilutors. `prepare-briefs.ts:242–244` reads all three with local cast types. Reuse the persona generator's owner, settle one canonical link-plan contract across its writers, and coordinate any dilutors shape change with satellite-deploy-truth before editing it. The finalizer also modifies dilutors at `finalize-network.ts:420–426`, so it must use the same contract. Do not fix #184's audit behavior here or make a duplicate schema under each writer.
3. **A3: Reuse existing content output contracts.** Page briefs, evidence, chrome and weave-manifest are written/read within the content segment and across the batch/review skill boundary. Existing schemas live in `write-satellite-content/data/`. Verification already validates weave-manifest (`verify-network.ts:91–92,288–297`). Confirm each actual boundary uses that owner, replace remaining casts where needed, and retain existing valid checks rather than rewrite them to fit a new abstraction. Add only missing outcome coverage, including selected-unit reconciliation.

This order is migration planning, not permission to finish the pilot with required inputs unchecked. Its implementing leaf must enumerate the actual reads/writes exercised by the frozen tasks and account for each as checked already, migrated, opaque bytes or agent interpretation. Keep this as a bounded review artifact, not a permanent blocking discovery scanner.

The roughly 28 both-sides-undeclared candidates are an investigation list. Bring confirmed pilot readers into the first migration even if they were omitted from declarations. For the rest, identify owner, actual consumer and whether code or an agent reads it. Keep unresolved writers visibly unresolved rather than inventing schemas from a guessed reader type. After the pilot meets its widening decision, move one further workflow with its full writer-reader set. Do not launch a repo-wide 43-file promotion sweep before the pilot result. Concrete defects can still be fixed by their owners meanwhile.

Cost: the pilot group is broader than two JSON files and includes existing contracts that need no change. Scope by actual consumers to avoid both under-testing and unrelated schema cleanup. Frozen renderer copies and downstream deployment readers stay outside the initial migration unless a changed format affects them. If it does, preserve compatibility or include that dependency explicitly before landing.

### Rejected options

Reject starting with every counted output or all 18 prose files. Reject only fixing link-plan/dilutors because they have known declarations. Reject skipping sitemap/persona because neither side declared them in the earlier inventory. Reject widening automatically after the code compiles. The pilot's outcome and repair evidence decide widening.

### Evidence, tier and date

**Operator:** pilot Taken 2a/3a and systems-review Taken 2a, read 2026-10-16. **Better-than-training:** writer/reader paths above and reads-coverage Count retained from the opening map: 43 confirmed shared files, 25 JSON/YAML, 18 Markdown/other, approximately 28 undeclared cross-skill candidates with low-to-medium confidence. Those are discovery counts, not an implementation-ready file list. The fixture and actual producer-consumer evidence outrank a path-tail match.

### Pitfalls, valid variation and retirement

The bounded migration inventory prevents missed pilot readers, accepts already-valid loaders without new declarations, and is retired as a migration checklist when its units are complete. A multi-writer contract prevents finalization from publishing a shape the next reader cannot use, accepts legitimate data updates within that shape, and loses its shared machinery if only one in-process owner remains. Wider compatibility tests prevent a pilot change breaking an existing downstream consumer; remove them when that consumer is actually retired, not when it lies outside the selected trial.

### Missing question

Who owns the canonical link-plan contract across network-plan and write-network-link-plan, and which differences between their existing schemas are intentional? Resolve that ownership from actual consumers before deduplicating. Also name the coordination point with satellite-deploy-truth for dilutors so the pilot does not silently settle its untaken audit fork.
