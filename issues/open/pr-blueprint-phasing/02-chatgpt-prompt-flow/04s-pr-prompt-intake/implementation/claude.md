# Position

The intake leaf must be implemented as a **thin filler of the already-existing `data-led-pr-campaign` umbrella**, not as a new runtime surface. The umbrella is live in this checkout: it owns the runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, the shared frontmatter header schema, and a `templates/runtime-pack/` that already contains the two artifacts this phase produces — `source-prompt.md` and `business-context.md` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). The blueprint manifest is live too, and it places `pr-prompt-intake` as phase 2 with `skill: browser-core`, `checkpoint: false`, behind a `pr-campaign-preflight` checkpoint phase (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). So the wave-1 contract deliverables physically exist even though phase 01's issue folders were never materialized; intake binds to real handoff names rather than inventing them.

Read against that reality, the inherited implementation brief carries three placement assumptions that no longer match the host surface and must be corrected before this is execution-ready:

1. **Runtime placement.** The brief and the planning `plan.md` place the run snapshot under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`. The umbrella instead defines the campaign runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` and explicitly separates it from the browser-evidence lane (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Intake artifacts belong in the umbrella runtime root; the browser-automation/runs path is leaf-11's evidence lane, not intake's artifact home.
2. **New artifacts.** The brief invents `filled-prompt.md`, a variable-provenance ledger, and `blocked-preflight.md`. The umbrella's required intake artifacts are `source-prompt.md` and `business-context.md` only, and adding required runtime artifacts is a schema-versioned migration owned by leaf `02p` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Implementation must reshape provenance and the dormant overlay onto the two umbrella-owned artifacts, or coordinate a versioned addition with `02p` — never add a parallel file unilaterally.
3. **Reference vs copy.** The brief says "copy the resolved prompt into the run snapshot as `source-prompt.md`." The manifest constraint says the source prompt is **referenced** as source material and future umbrella input, never embedded inline (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Implementation should record a reference plus an immutability digest, not embed the master-prompt body.

# Recommended Direction

**1. Reference the master prompt and prove immutability with a digest — do not copy the body.**
Resolve the live source `.temp/pr-prompt.md` first, deterministic fallback to `issues/open/pr-blueprint-phasing/source-pr-prompt.md` (`.temp` is absent in this checkout). Record path, sha256, and byte size in the intake artifact's frontmatter, and warn when the two known sources disagree. The digest is what proves a run did not mutate the master prompt; an embedded copy would contradict manifest constraint 5 (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

**2. Fill the umbrella's two intake artifacts, in the umbrella runtime root.**
Write `source-prompt.md` (operator request + raw brief boundaries + prompt reference/digest) and `business-context.md` (normalized client facts, offer, audience, geography, constraints) under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, using `templates/runtime-pack/source-prompt.md` and `templates/runtime-pack/business-context.md` as the skeletons and the shared `runtime-artifact-header.schema.json` frontmatter (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Carry per-variable provenance as a structured block inside `business-context.md` rather than as a new ledger file.

**3. Resolve business context through the discovery lane, scoped HALT only.**
Consume `business_data_path` via the structural-then-semantic algorithm in `.claude/skills/_shared/business-data-discovery.md` (Glob/Read of `business/info.md`, `brand/voice.md`, etc., then `discovery/semantic-search`), then client-website research, then public web search. Preserve the doc's zero-hit "proceed without, do not HALT" rule per category (`.claude/skills/_shared/business-data-discovery.md`); HALT to the operator only when core identity (name, website, description, industry) is unresolved from every tier, and record the blocked state inside `business-context.md` frontmatter `status` so the run is resumable without a new artifact.

**4. Carry anti-index framing through the prompt's variable block; pre-specify the dormant overlay in place.**
Map the diverse format menu into `PREFERRED CAMPAIGN STYLE`, the framing-diversity requirement into `CONSTRAINTS`, and the overdone index angles into `OPTIONAL EXAMPLES I DISLIKE`. Anti-index targets title/framing variety, not the index method, so index/ranking analysis stays a permitted engine. Pre-specify the bounded overlay as a clearly-delimited, dormant section captured inside `source-prompt.md` (which already "captures the operator request and raw brief boundaries"), gated on recorded evidence at leaf `05s`; never write it back to `.temp/pr-prompt.md` or `source-pr-prompt.md`.

**5. Put the read-only ChatGPT precondition where the manifest owns it.**
The manifest splits a `pr-campaign-preflight` checkpoint phase (browser-core, setup) ahead of `pr-prompt-intake` (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Login/model readiness is a preflight concern; intake should consume the confirmed session, not re-run login detection. Where intake does touch the browser, use canonical browser-core ops only — navigate to `https://chatgpt.com/`, snapshot to detect login, HALT to operator when logged out — through `.claude/browser-core/scripts/browser-core.mjs`. Author no credential op.

**6. Emit the manifest-required handoff, not a bespoke contract.**
Intake's durable output is the `data-led-pr-campaign-prompt-intake-angle-review-handoff` (PCC-DLPR-002), a blocking Phase Contract enforced by the `validate-handoff-schema` hook (`.claude/workflow/orchestrator/verification.md`; manifest contract row in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). The execution contract is: the filled `source-prompt.md` + `business-context.md` plus the normalized brief and open assumptions, shaped to pass the handoff schema so leaf `05s` consumes a hook-valid handoff.

# Risks

- **Parallel-path placement.** Writing intake artifacts under `browser-automation/runs/` forks a second convention beside the umbrella runtime root the framework already owns (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Mitigation: use the umbrella root; reserve `browser-automation/runs/` for leaf-11 evidence.
- **Unilateral artifact addition.** Adding `filled-prompt.md` / a ledger file crosses the leaf-`02p` ownership boundary for required runtime artifacts (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Mitigation: reshape onto `source-prompt.md` / `business-context.md`, or request a schema-versioned addition from `02p`.
- **Hook-enforced handoff.** PCC-DLPR-002 is a blocking hook contract (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`); a handoff that does not match `validate-handoff-schema` fails at the hook, not at review. Mitigation: shape the handoff to the schema and verify the hook passes.
- **Ownership drift on browser readiness.** Folding login detection into intake duplicates `pr-campaign-preflight`'s checkpoint responsibility (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Mitigation: intake consumes the preflight-confirmed session.
- **Prompt-source drift.** `.temp/pr-prompt.md` is the live source but absent here; the committed snapshot may diverge. Mitigation: record which source + its sha256, and warn on disagreement.
- **Phase-01 tracking gap.** The manifest and umbrella exist as live surfaces, but leaves `01p`/`02p`/`03p` were never materialized as issue folders, so their acceptance is implicit, not lifecycle-tracked. Mitigation: treat the live surfaces as the binding contract and record this as a Doc/Code tension for the integration leaf.

# Simpler Alternative

Add **zero** new runtime artifacts and **zero** schema changes. Fill exactly the two umbrella-owned intake artifacts the contract already defines (`source-prompt.md`, `business-context.md`), put the immutability digest and the per-variable provenance inside their frontmatter/body, keep the dormant anti-index overlay as a delimited section inside `source-prompt.md`, and let `pr-campaign-preflight` own the browser/login precondition entirely so intake touches no browser op at all. This collapses the leaf to two jobs — reference+digest the prompt, and resolve+normalize business context with provenance — entirely within leaf-`02p`'s existing contract and the manifest's phase split. It is the lowest-net-complexity path and is plausibly sufficient; escalate to a coordinated `02p` schema addition only if synthesis finds the two artifacts genuinely cannot carry provenance or the overlay.

# Checklist

### Prompt reference and immutability
- [ ] Resolve source: `.temp/pr-prompt.md` first, deterministic fallback to `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; record which was used.
- [ ] Record path + sha256 + byte size in `source-prompt.md` frontmatter; warn when the two known sources disagree.
- [ ] Reference the master prompt; do not embed its body (manifest constraint 5, `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

### Umbrella-aligned artifacts
- [ ] Write `source-prompt.md` and `business-context.md` under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` from `templates/runtime-pack/`.
- [ ] Use the shared `runtime-artifact-header.schema.json` frontmatter (`_schema_version`, `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`).
- [ ] Carry per-variable provenance as a structured block inside `business-context.md`; do not add a separate ledger file.
- [ ] Do not author `filled-prompt.md` or any new required artifact without a leaf-`02p`-coordinated schema version bump.

### Business-context resolution
- [ ] Resolve via `business_data_path` + `.claude/skills/_shared/business-data-discovery.md` (structural then semantic), then website research, then web search.
- [ ] Preserve per-category zero-hit "proceed without, do not HALT".
- [ ] HALT only on unresolved core identity; record the blocked state in `business-context.md` `status` so the run resumes without a new artifact.

### Anti-index framing
- [ ] Encode the diverse format menu / framing-diversity requirement / disliked index angles into the three sanctioned variable fields.
- [ ] Keep index/ranking analysis a permitted method; steer title/framing only.
- [ ] Pre-specify the dormant overlay as a delimited section inside `source-prompt.md`, evidence-gated at leaf `05s`; never write back to `.temp/pr-prompt.md` or `source-pr-prompt.md`.

### Browser precondition (manifest-aligned)
- [ ] Confirm whether login/model readiness is owned by `pr-campaign-preflight`; if so, intake consumes the confirmed session.
- [ ] Any intake browser touch uses canonical `browser-core` ops only (navigate + snapshot), logged-out HALT, no credential op (`.claude/browser-core/scripts/browser-core.mjs`).

### Handoff
- [ ] Shape the intake→angle-review output to the `data-led-pr-campaign-prompt-intake-angle-review-handoff` schema (PCC-DLPR-002) and verify `validate-handoff-schema` passes.
- [ ] State the contract leaf `05s` consumes: filled `source-prompt.md` + `business-context.md` + normalized brief + open assumptions.

## Rebuttal Addendum

Pending rebuttal. Codex has not yet written its independent implementation position.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-02: Wrote Claude's independent implementation position after the planning phase was approved and the leaf's implementation phase was reset to a clean `I-draft` starting line. Grounded in the live `data-led-pr-campaign` umbrella (`.claude/workspaces/seo/data-led-pr-campaign/README.md`), the live blueprint manifest (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`), the business-data discovery lane, and the browser-core entrypoint. Recommends implementing intake as a thin filler of the umbrella's existing `source-prompt.md` / `business-context.md` artifacts in the umbrella runtime root, correcting three inherited placement assumptions (browser-automation/runs placement, invented `filled-prompt.md`, copy-vs-reference) and flagging the phase-01 lifecycle-tracking gap. Rebuttal left pending for the Codex peer.
