# Design: repair-brief-projection

## Binding decisions, verbatim

Signposts (A's picks under full autopilot, verbatim from forks/signposts.md `## Taken`):

A's picks under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words:

1a, 2a, 3a, 4a, 5a, 6a, 7a.

Account: this session puts first removing failures at their source with the fewest new parts, keeping consumers independent and normal runs free of new spend. It gives up full feature builds (#575 shared memory, #576 a paid generation lane by default), new repair commands and waiver switches. No handed chart is dropped.

### repair-projection (forks/repair-projection.md `## Taken`, verbatim)

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: prep's client-link projection moves into a pure helper in `scripts/content-weaver-contract.ts` that builds a fresh writer link (url, anchor_type, anchor_text, position 'body') or none for an absent or footer placement. prepare-briefs uses it. verify-network repairBrief removes any copied `client_link` and overlays the projection for every page-style repair (copied prep base and synthesized no-prep base, every page kind); dilutor-choice envelopes and display/chrome contexts carry none. verify-network validates every composed page-style repair brief, after overlays and refreshed update blocks and before write or dispatch, against `data/page-brief.schema.json`, halting through the existing verifier halt path with a named code (for example `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`), site, slug, repair path and schema errors. Assembly keeps its own check.

Binding avoidance mechanisms: one projection for both writers; overlay replaces stale copied links and fills synthesized bases; every emitted page-style base must pass, with minimal projection fixes for other illegitimate fields such as the full editorial_identity, never a weaker schema; validation on the final payload inside the existing halt path, before dispatch; display/chrome contexts outside the page schema; proof through the emitted spec_path and the real assemble-page.ts.

Reason: removes the copy-instead-of-derive class at its source and makes the producer refuse its own invalid deliverable (signpost 5a, 6a).

Rejected: strip at the topn copy site only; widen the schema or strip upstream; validate only at assembly; rebuild from or fall back to prep; a batch instruction (B, withdrawn: producer validation and the spec_path contract already exclude substitution).

Standing dissent: none.

Drawing:

```text
link-plan row --> project (4 fields | none) --> prep brief   --> validate --> write
                                          \--> repair brief --> validate --> write / halt
```

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Proof uses bun tests in write-satellite-content's suite that run verify-network to emit a repair and pass the emitted spec path to the real assemble-page.ts, as existing verify tests do; no model call. Criterion 4 is the consequential negative. One deliberate break: restoring the raw plan-link copy turns criterion 1 red.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (the projection helper beside the writer ClientLink type), `prepare-briefs.ts` (clientLinkFor replaced by the helper), `verify-network.ts` (repairBrief overlay for every page-style base, removal of copied links, the synthesized-base identity projection, and schema validation of composed page-style repair briefs inside the existing halt path before the repair write loop), and tests.

Literal interface: helper input is a link-plan page's optional `client_link`; output a new object with exactly url, anchor_type, anchor_text, position 'body', or no link for position other than 'body' or absent.

State changed and consumers: repair briefs under `04-content/briefs/repairs/`. Consumers: assemble-page.ts (validateBriefSchema), write-satellite-batch repair units via spec_path, repair-links/paragraphs/review subroutines. Open for the plan: which other fields of synthesized bases fail the schema with a real persona (editorial_identity is known) and the minimal projection for each; how the validation failure reaches the existing halt result given the write loop sits outside the halt-catching block.

Exclusions: no schema change; no change to link-allocator's body_link_planning; display and chrome repair contexts not validated against page-brief.schema.json; no batch instruction.
