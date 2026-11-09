# repair-projection: blind notes B

## Pick, reason, cost

D1. Extract prep's existing client-link projection into a pure shared helper in `scripts/content-weaver-contract.ts`, which prep, verify and assembly already import. It accepts the current plan page's optional link and returns a freshly constructed writer link containing only `url`, `anchor_type`, `anchor_text`, `position: 'body'`, or no link for an absent/footer placement. Keep the existing writer `ClientLink` shape. No new projection framework or module is needed.

Use it for prep and for every page-style repair, after choosing the repair base. The current link plan is authoritative. Remove a copied base's `client_link` before overlaying the projection, so a removed body link or a footer placement cannot survive from stale prep. Do this for home and other page kinds as well as top-N. Retain the existing separate ranking-window, planned-top-N, client-context and update/source projections.

D2. Validate the complete composed page-style repair brief against the existing `page-brief.schema.json` in verify-network, after all overlays and refreshed update blocks, before writing it or dispatching repair jobs. Reuse verify's existing Ajv setup. Assembly retains its schema check because it independently consumes saved/external briefs. These checks guard different boundaries; producer validation prevents spending a worker on a broken generated artifact.

On failure, use the existing verifier halt path with a named error such as `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`, including site, unit/slug, intended repair path, instance/schema paths and schema error details. The remedy names the verifier's producer, followed by rerunning verification to regenerate the repair. Do not create a writer repair for a schema-invalid writer brief.

Compose and validate the repair payloads before publishing their writes/repair dispatch. An invalid generated payload must not yield a runnable repair handoff. Reuse the existing halt reporting rather than throwing after the main try/catch and leaving no normal gate result. No extra staging files are needed.

D3. Preserve the strict schema and planner fields. `body_link_planning` is legitimate link-plan data. Strip it by constructing the consumer shape, not by mutating the plan or adding this field to the writer schema. Producer validation supplements the common projection; validation alone would only detect this repeat failure after building another bad object.

D4. Remove the improvised prep-brief substitution through the corrected producer, pre-dispatch validation and the batch's authoritative `spec_path` contract. No checked-in fallback was found in the named batch/repair instructions. The report describes worker improvisation, not an existing fallback implementation to delete. Add one focused batch instruction: a brief-schema error fails the unit with its spec_path and diagnostic; do not substitute a prep brief or edit planner/brief data to make assembly pass. Ordinary body/evidence findings retain their current paragraph repair loop.

Cost: one local schema validation per emitted page-style repair and a shared small projection. No paid call. Real malformed repair inputs stop before consuming a repair worker.

## Writer surfaces

| Surface | Required behavior |
|---|---|
| S1. `prepare-briefs.ts` `briefJson` for ordinary create/review page briefs | Replace local `clientLinkFor` construction with the shared projection. Preserve existing prep schema validation. Choice units have no planned body-link row. |
| S2. `repairBrief` copied prep base | Overlay the current plan projection for every page unit, replacing or omitting any copied client link. Never trust an old prep link's shape or placement. |
| S3. `repairBrief` synthesized page base with no prep | Derive the same link directly from the plan for that slug. A home-body repair must not lose its link simply because the current special case only handles `topn_list`. |
| S4. `repairBrief` synthesized/copied dilutor-choice envelope | Omit client_link. This envelope uses page-brief fields and can be validated with page-brief.schema.json, but the choice worker does not assemble a page. |
| S5. Display/chrome early-return repair contexts | Carry no client_link and keep their specialized input contracts. Do not apply the page-brief schema, whose required page fields they intentionally lack. |

Predeploy swaps and rebalance only create refresh ideas. They do not build an independent client-link brief. Their eventual choice/page repairs use S2–S4. The batch hashing snippet and assembly's `planPageFor` consume a validated writer brief; they do not copy a raw planner link into a new writer-facing brief and need no separate projector.

## Rejected options

O1. Delete only `body_link_planning` at the offending top-N assignment. It preserves duplicated projection knowledge, misses inherited/synthesized non-top-N bases and leaks the next planner-only field.

O2. Widen the writer schema or remove planning fields upstream. The planner and writer have different required shapes. The previous leaf explicitly rejected both changes.

O3. Validate only at assembly, as today. That makes the paid worker discover the producer bug and invited the reported stale-prep substitution. The producer must refuse its own invalid deliverable.

O4. Validate every repair against the page schema, including chrome and display contexts. Their dedicated briefs are not page envelopes. This would introduce predictable unrelated failures.

O5. Rebuild every repair entirely from fresh prep, or fall back to the old prep file. Repairs intentionally refresh current source bodies, group outcomes, ranking context and evidence bindings. Replacing their context loses the actual repair instructions and is unnecessary for a four-field projection.

## Evidence

Read on 2026-11-08. Code/tests were inspected, not executed. The proof below is required implementation evidence, not a claim that this read-only fork changed the behavior.

F1. Tier `operator`: intake #572 reports two top-N body-link repair briefs rejected with `ASSEMBLY_BRIEF_SCHEMA_INVALID`, while prep works and workers substitute the stale prep brief. Signposts 4a/5a/6a require existing recovery, one projection at the source and named halts.

F2. Tier `better-than-training`: `prepare-briefs.ts`, `clientLinkFor`/`briefJson`. Prep already constructs the four writer fields and omits non-body links, then validates the whole brief. Its local plan-entry type explicitly includes `body_link_planning`.

F3. Tier `better-than-training`: `verify-network.ts`, `repairBrief` and repair write loop. The copied prep base is reused; synthesized page and choice bases carry their own fields; chrome/display return early. Only the top-N branch replaces client_link, and it assigns the entire `planRow.client_link`. Completed payloads currently go straight to `atomicWrite` without page-brief validation. The loop is outside the earlier halt-catching assessment block.

F4. Tier `better-than-training`: `link-allocator.ts` `allocateSiteLinks` writes body_link_planning on body placements. `page-brief.schema.json` permits only four properties under client_link and rejects additional properties. `assemble-page.ts` validates rawBrief before body processing and already resolves a repairs/ path back to the 04-content ancestor.

F5. Tier `better-than-training`: `content-weaver-contract.ts` already owns the writer ClientLink type and is consumed by all three scripts. Its body-link selector returns an existing link for internal use; it does not construct a schema projection and must not be mistaken for the required helper.

F6. Tier `better-than-training`: write-satellite-batch SKILL.md, Handoff/Work, and repair-links/repair-paragraphs/repair-review input and work instructions. Workers receive a spec_path, repair its current update context and call assembly with that path. The checked-in instructions provide no prep-substitution fallback. Swap repairs use the published-body path while preserving the repair brief.

F7. Tier `better-than-training`: closed brief-plan-projection brief Done-criteria, design Binding decisions and plan Decisions/Open limitation. That leaf required explicit consumer projection and prep-time validation, rejected schema widening/planner stripping and proved only the initial-plan/prep route. It did not cover verifier repairs. Existing verify tests already call real assembly against emitted repairSpecAbs paths, providing a usable regression pattern.

## Pitfalls and removers

R1. Fixing only the raw top-N assignment leaves stale copied client links and missing synthesized home links. Apply the shared overlay once for every page repair, before either no-cycle or refreshed-update return. Keep choice/display/chrome link omission explicit.

R2. Adding validation exposes other unsupported fields in a legitimate synthesized envelope. Both synthesized bases currently copy the full persona editorial_identity, while prep projects its five writer fields and explicitly excludes about_title. Test with real persona-shaped identity, not only a hand-built five-field fixture. Correct the projection needed for those legitimate envelopes to pass the existing schema; do not weaken validation or turn this into unrelated brief redesign.

R3. Validation runs on a base before the invalid overlay is added, or outside normal halt handling. Validate the final return payload and route failure through the existing verifier halt result, before any repair dispatch. Assembly's independent check remains.

R4. A worker substitutes prep and appears successful while ignoring current update/source context. Bind the regression to the emitted repairs.json spec_path and assert the refreshed repair-specific content is consumed. A prep path cannot satisfy that proof.

R5. A broad source-text test says the planner field is absent but never exercises the failure. Use the actual verifier and assembler with planner-shaped input containing body_link_planning. Check schema/output function, not the spelling of implementation source.

## Required proof and missing question

P1. Stage a valid body-link top-N plan carrying body_link_planning, trigger a real verification finding and read the emitted repair at the repair unit's spec_path. Validate it against the assembly schema. Cover both copied-prep and synthesized-no-prep page bases, retaining ranking/update context.

P2. Pass that exact emitted repair path, a suitable repaired body and valid evidence through real assemble-page.ts. Require ASSEMBLY_OK and the correct client link in the resulting body, without editing the brief, changing schemas or substituting prep. Include current repair-specific update/source context so the test cannot accidentally prove only the original prep path.

P3. Cover non-top-N body placement, absent/footer link omission, a stale copied client_link, and choice/chrome/display validation boundaries. A genuinely schema-invalid generated page envelope must halt verification with its path and diagnostics before a repair job is emitted. Preserve the existing prep projection/validation tests.

Q1. Producer validation may reveal synthesized identity/about-title projection failures alongside #572. Are all legitimate emitted page/choice bases required to pass now? My pick is yes for the existing branches this verifier promises to dispatch, with minimal field projection fixes only. A top-N-only fixture with reduced identity fields would conceal that blocker.
