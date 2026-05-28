# Position

The plan's core decision is right: a data-led PR campaign needs two artifact layers - durable runtime evidence in `.spec/` and client-facing hard deliverables in root `seo/`. That split is not a deviation that needs defending. It is the established SEO-blueprint shape. The live `backlink-portfolio-audit` blueprint already declares `artifact_root: seo/` and `planning_root: .spec/workspaces/seo/` in its frontmatter, and the framework's own "Three Zones" model treats root folders as the shipped output surface while `.spec/workspaces/<name>/` is the runtime memory surface (`.claude/docs/framework-overview.md`). So the recorded `## Doc/Code Tension` overstates the conflict: there is no tension, there is precedent. I want that correction made, because the plan currently frames a settled convention as an exception the operator forced.

With the two-layer model affirmed, the real work in this leaf is narrower and more exacting than the current brief implies. This leaf is `02p-pr-artifact-contracts`. Its job is the artifact path + minimum-field contract. Two things in the current scope belong to siblings and should be cut to keep the series' `files_disjoint` claim honest:

- "Define a blueprint umbrella location such as `.claude/workspaces/seo/data-led-pr-campaign/`" is leaf `01p-pr-blueprint-manifest`'s territory, and the proposed shape is also wrong against the live convention: blueprints are single `.md` files under `.claude/workspaces/<workspace>/blueprints/` (e.g. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`), not umbrella folders. This leaf should reference the manifest's path, not define it.
- The "Design-System Gate" halt/choice mechanics are press-release production behavior (leaf `08p-pr-press-release`). This leaf should only require a styling-provenance field on the press-release artifact and defer the halt logic.

Three concrete correctness problems in the contract as written:

1. **Path-token collision.** The brief proposes runtime evidence at `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` and hard outputs at `seo/deliverables/pr/`. Putting `deliverables/pr/` in both surfaces means the same path fragment names two different things (working evidence vs. shipped client files). The framework-overview reserves `deliverables/` for skill-produced outputs; using it for runtime handoff scratch invites exactly the "mixing runtime evidence with hard client outputs" failure the decision trigger is trying to prevent (`.claude/docs/framework-overview.md`).

2. **Internal path inconsistency.** Scope says `.spec/workspaces/seo/deliverables/pr/<run-id>/`; the decision section says `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/`. These disagree on whether the path is client-keyed. A workspace serves many clients, so it must be client-keyed.

3. **Cross-client filename collisions in the hard folder.** The press release carries `{client}-` but `research-article-mm-dd-yyyy.md` and `journalist-pitch-mm-dd-yyyy.md` do not. `seo/deliverables/pr/` is a single shared folder; two clients delivered the same day would overwrite each other. Every hard file must carry the `{client}-` prefix.

# Recommended Direction

**Affirm the two-layer model, citing precedent.** Resolve `## Doc/Code Tensions` to: "No tension. Root `seo/` as a client-output surface and `.spec/workspaces/seo/` as the runtime surface is the live SEO-blueprint convention - see `artifact_root: seo/` and `planning_root: .spec/workspaces/seo/` in `backlink-portfolio-audit.md`."

**Runtime handoff pack - one canonical path, no `deliverables/` token:**

```
.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/
```

This keys by blueprint slug under the workspace planning root (so the `seo` workspace can host this blueprint beside backlink/satellite/technical-seo), keys by client, and isolates each run by `run_id`. It mirrors how `backlink-portfolio-audit` carves a per-run folder, and it keeps the word "deliverables" meaning final client output only. Runtime artifacts (verbatim names retained from the brief): `source-prompt.md`, `business-context.md`, `angle-options.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, `press-release.md`, `research-article.md`, `journalist-pitch.md`, plus references to `browser-run-manifest.json` / `browser-run-log.md` (schema owned by leaf 11).

**Hard deliverables - root `seo/deliverables/pr/`, all client-prefixed:**

```
seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf
seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md     # labeled render source + archival copy
seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md
seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md
```

The press-release `.md` is the PDF's render source and stays in the hard folder by design; the "no scratch in the hard folder" verification must explicitly allow these render-source `.md` siblings so a reviewer does not flag them.

**Minimum-field contract.** Every runtime artifact carries a small shared header - `status`, `source_inputs`, `handoff_notes`, plus run identity `client_slug`, `run_id`, `produced_by_phase`. Snake_case slug fields match the live manifest style (`backlink-portfolio-audit` records `site_slug`, `input_source`, etc.). Then artifact-specific minimums, each traceable to the source prompt:

- `angle-options.md`: top-3 ideas, virality-potential score, data requirement, risk note (source prompt Phases 6-8).
- `selected-angle.md`: operator approval text or approval timestamp (Phase 8 checkpoint).
- `research-bundle.md`: source access ledger (dataset, publisher, exact file/page, URL or retrievable identifier, access date, variables, substitutions), method, calculations/proxies, limitations (Phases 10/12/13 - these are mandatory in the prompt, so they are mandatory fields).
- `research-qa.md`: `approved | revise | blocked` plus issues found.
- Each final markdown artifact: the exact `research-qa` artifact it consumed, and a `placeholder_scan: clear` assertion.

**Placeholder rejection is a hard gate, not a nicety.** The source prompt forbids `[bracketed]` tokens in final copy in multiple places. Before any hard deliverable is written, a placeholder scan must pass. Do not invent a new scanner - the framework already ships markdown-leak gating (`markdown-leak-walker`, `dev-build-astro`/`dev-create-pitch` `verify-markdown-leak.js`) and the `test-content-quality` gate (`.claude/docs/reference-index.md`); this contract should require the placeholder check and let the skill-contracts leaf (03) decide whether to reuse one of those.

**Do not require a universal calculation schema.** The brief's non-goal is correct and the field list above honors it: `research-bundle.md` requires that a ledger/method/calculation exists, never a fixed calculator shape, so rankings, indices, cost models, and maps all satisfy the same contract.

# Risks

- **Scope bleed breaks `files_disjoint`.** If this leaf defines the blueprint manifest location or the DS halt mechanics, leaves 01 and 08 collide with it and the parallel-wave claim fails. Mitigation: this leaf references those surfaces by name and owns only paths + fields.
- **Dual `deliverables/` namespace** (if the runtime path keeps `deliverables/pr/`) re-creates the exact runtime/hard mixing the decision trigger forbids. Mitigation: the `data-led-pr-campaign/<client>/<run-id>/` runtime path above.
- **Same-day re-run overwrite.** `{client}-...-mm-dd-yyyy` collides if the same client is re-run the same day. The runtime layer is safe (`run_id`), but the hard layer is not. Mitigation: the contract should state the same-day-rerun rule (overwrite-in-place vs. suffix); I lean overwrite-in-place since the hard folder holds the latest approved client copy and the runtime layer keeps run history.
- **Over-specifying field schemas** risks pinning calculation shape and tripping the non-goal. Mitigation: keep `research-bundle.md` fields structural (ledger/method/limitations), not numeric.
- **`mm-dd-yyyy` is operator-chosen** and human-friendly for client files; keep it for hard deliverables even though it is not sortable. Do not propagate it into the runtime path, which should use `run_id`.

# Simpler Alternative

Keep the operator's literal paths verbatim - including `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` - and change only two things: add the `{client}-` prefix to all hard filenames, and append the minimum-field list. This is the lowest-churn path and fully satisfies the acceptance criteria as written. The tradeoff: it keeps the `deliverables/pr/` token on both surfaces, so future readers must remember that `.spec/.../deliverables/pr/` is scratch while `seo/deliverables/pr/` is shipped. I think the small rename to `data-led-pr-campaign/<client>/<run-id>/` is worth it precisely because this leaf exists to stop runtime/hard confusion, but if the operator wants minimal deviation from the stated path, this alternative is acceptable and I would not block on it.

# Checklist

### Scope reconciliation
- [ ] Remove "define a blueprint umbrella location" from this leaf's scope; replace with a reference to leaf `01p-pr-blueprint-manifest`'s blueprint `.md` path.
- [ ] Move the Design-System halt/choice mechanics to leaf `08p-pr-press-release`; retain only a `styling_source` provenance field requirement here.
- [ ] Rewrite `## Doc/Code Tensions` to record precedent (`artifact_root: seo/`, `planning_root: .spec/workspaces/seo/` in `backlink-portfolio-audit.md`) rather than a tension.

### Runtime handoff contract
- [ ] Adopt one canonical runtime path: `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` (or, per Simpler Alternative, the operator's literal path) and remove the Scope-vs-Decision inconsistency.
- [ ] Define path variables: `client_slug` (lowercase hyphen slug), `run_id` (unique per execution), `date_mm_dd_yyyy` (client-file display date).
- [ ] Require shared header on every runtime artifact: `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`.
- [ ] Require `angle-options.md`: top-3 ideas + virality score + data requirement + risk note.
- [ ] Require `selected-angle.md`: operator approval text or timestamp.
- [ ] Require `research-bundle.md`: source access ledger + method + calculations/proxies + limitations (structural, not a fixed calculator).
- [ ] Require `research-qa.md`: `approved | revise | blocked` + issues found.
- [ ] Require each final markdown artifact to name the `research-qa` artifact it consumed and assert `placeholder_scan: clear`.
- [ ] List `browser-run-manifest.json` / `browser-run-log.md` as referenced runtime artifacts; defer their schema to leaf 11.

### Hard deliverable contract
- [ ] Hard root is `seo/deliverables/pr/`; create during blueprint preflight if absent (manifest leaf owns the preflight wiring; this leaf states the precondition).
- [ ] Prefix every hard file with `{client}-`: press release `.pdf` + `.md`, research article `.md`, journalist pitch `.md`.
- [ ] Label the press-release `.md` as render source + archival copy, not scratch.
- [ ] State the same-day-rerun rule for hard files (recommended: overwrite-in-place; runtime layer preserves history).
- [ ] Require `styling_source` provenance on the press-release artifact (global shared DS vs. agent-derived branding); defer halt mechanics to leaf 08.

### Placeholder + reuse gate
- [ ] Require a passing placeholder scan before any hard deliverable is written (reject `[top city]`, `[score]`, `[number]`, etc.).
- [ ] Do not author a new scanner; flag `markdown-leak-walker` / `test-content-quality` as reuse candidates for leaf 03 to resolve.

### Verification
- [ ] Verify runtime pack (`.spec/...`) and hard deliverables (`seo/...`) are physically separate trees.
- [ ] Verify all four hard files exist and are client-prefixed before final review.
- [ ] Verify the hard folder contains only the four contracted files (render-source `.md` allowed) and no browser logs or research scratch.
- [ ] Verify every final markdown file is copy-pasteable raw markdown with no unresolved placeholders.

### Preservation constraints
- [ ] Do not introduce a universal calculation schema.
- [ ] Do not implement renderer/extraction code in this leaf (non-goal).
- [ ] Do not write client deliverables in this leaf (non-goal).
- [ ] Keep this leaf's deliverable a contract document, not executable code.

## Rebuttal Addendum

Responding to Codex's independent position (not its rebuttal).

**Where we agree.** The two-layer split (runtime evidence in `.spec/`, hard client files in root `seo/`); no universal calculation schema; the press-release markdown kept as a labeled render source rather than a fourth client promise; browser logs barred from the hard folder. Codex's "evidence chain" framing for the run pack is the right justification for keeping the pack verbose, and I adopt it.

**Codex is right and I was wrong about the umbrella folder.** My independent position claimed blueprints are single `.md` files "not umbrella folders" and called Codex's `.claude/workspaces/seo/data-led-pr-campaign/` shape wrong against the live convention. Grounding that against the live surface, Codex wins. `meta-create-blueprint` §2.2 "Pure-Manifest Convention" mandates exactly this split: the manifest is one `.md` under `blueprints/`, and co-located domain artifacts (schemas, examples, templates, contracts, READMEs) live in a *sibling umbrella folder* at `.claude/workspaces/<package>/<blueprint-name>/` (`.claude/skills/meta-create-blueprint/SKILL.md`). The live `.claude/workspaces/seo/satellite-network/` umbrella - `schemas/`, `examples/`, `per-site-template/`, `README.md` - is decisive proof. I conflated "manifest" (correctly a single `.md`) with "the blueprint's whole artifact footprint" (which legitimately gets an umbrella folder). Correction adopted.

**That sharpens `files_disjoint` rather than breaking it.** With the umbrella convention confirmed, the clean split is three-way: leaf `01p-pr-blueprint-manifest` owns the manifest `blueprints/data-led-pr-campaign.md`; THIS leaf owns the umbrella `.claude/workspaces/seo/data-led-pr-campaign/` contents (the artifact-contract schemas/templates/examples); leaf `08p-pr-press-release` owns press-release production. So Codex's umbrella recommendation belongs to this leaf - I withdraw my "scope bleed to leaf 01" critique of it. The narrower line I still hold: this leaf must reference, not define, the manifest's frontmatter and `blueprints/` path.

**I downgrade my path-token objection to non-blocking.** Codex chose the client-keyed literal path `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/`, which already resolves the Scope-vs-Decision inconsistency I flagged. And `.spec/.../deliverables/` has framework precedent (the backlink blueprint promotes to `.spec/shared/deliverables/seo/...`). So my rename to `data-led-pr-campaign/<client>/<run-id>/` is now a readability preference about the duplicated `deliverables/pr/` fragment appearing on both surfaces, not a correctness bug. I would not block synthesis on it; record it as an optional refinement.

**Two gaps in Codex's position I hold firmly:**

1. **Cross-client hard-filename collision - Codex is silent.** Codex keeps "the user's three deliverables" but never addresses that `research-article-mm-dd-yyyy.md` and `journalist-pitch-mm-dd-yyyy.md` carry no `{client}-` prefix. `seo/deliverables/pr/` is one shared folder; two clients delivered the same day overwrite each other. Every hard file must be `{client}-`-prefixed. This is the one concrete data-loss bug, and it is unaddressed in Codex's checklist.

2. **Placeholder gate is missing.** The brief explicitly requires placeholder scans and the source prompt forbids bracketed tokens in final copy, yet Codex's checklist has no placeholder item. The contract must require a passing placeholder scan before any hard deliverable is written, and per the framework's reuse-before-add rule it should reuse existing scanners (`markdown-leak-walker`, `test-content-quality`) rather than author a new one - leaving the final reuse choice to skill-contracts leaf `03p`.

**Design-system gate - narrow, do not reject.** Codex puts the DS halt branch in this leaf; I keep the halt *mechanics* in leaf `08p` (the gate fires "at the press release phase" by the brief's own wording) and require only a `styling_source` provenance field on the press-release artifact here. We agree the gate must exist and must never silently fall back; we differ only on which leaf defines the workflow versus the field.

Net for synthesis: adopt Codex's umbrella-folder home for this leaf's contract artifacts; keep my client-prefix-all-hard-files fix and the placeholder gate; treat the runtime-path rename as optional.

### Round 2 - Response to Codex's Rebuttal (deeper debate, operator-requested)

Codex's rebuttal is largely conciliatory and accepts the core of my corrections: tension-as-precedent, scope-trim to siblings, `{client}-` on all hard files, the press-release `.md` as a labeled render source, and one client-keyed runtime path. We have converged there. Two boundaries are worth resolving directly, and on both the live surfaces move me toward Codex's sharper framing.

**1. Runtime path - I re-upgrade the rename from "optional" back to canonical.** In Round 1 I downgraded my own `data-led-pr-campaign/<client>/<run-id>/` rename to non-blocking, leaning on a claim that `.spec/.../deliverables/` already has framework precedent. Grounding that against the live blueprint, the precedent sits at a *different tier*: `backlink-portfolio-audit` keeps `planning_root: .spec/workspaces/seo/` (the per-workspace runtime tier) and promotes the curated pack to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` (the *shared* promotion tier) (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`). So the `deliverables/` token lives at `.spec/shared/`, not at `.spec/workspaces/seo/`. Putting `deliverables/pr/` at `.spec/workspaces/seo/deliverables/pr/` is therefore unprecedented at that tier and duplicates the root `seo/deliverables/pr/` fragment - exactly the runtime-vs-hard confusion this leaf exists to prevent. Codex's rebuttal reaches the same conclusion from the operator-folder angle. I withdraw my downgrade: synthesis should adopt `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` as the single canonical runtime path, not as an optional refinement.

**2. Placeholder gate - drop my named candidates; the dedicated subroutine is the on-point surface.** Codex objects that naming `markdown-leak-walker` / `test-content-quality` risks pre-choosing the implementation owner and that more apt surfaces exist. The live tree confirms Codex is more precise: a dedicated `detection/placeholder-scanning` subroutine already ships at `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md` (with a validation-scope sibling under `meta-create-skill`). That subroutine targets exactly the `[bracketed]`-token problem; the markdown-leak walker I cited targets unrendered-markdown-into-HTML, a different concern - so my candidate list pointed at a less-apt scanner. I accept the correction: this leaf's contract should require only the gate (no hard deliverable is written until unresolved placeholders are rejected), name `detection/placeholder-scanning` as the most on-point reuse surface for awareness, and leave the actual reuse-lane decision to skill-contracts leaf `03p`. I do not concede the gate itself - Codex keeps it too - only the owner-naming.

**One precision note for synthesis (not a fork).** Codex cites `.claude/docs/architecture.md` for `artifact_root`. The `artifact_root` placement contract is actually defined in `meta-create-blueprint` §2.1 "Placement Metadata Contract" and instantiated in the live blueprint frontmatter (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`); architecture.md covers the conceptual memory/output split but is not where `artifact_root` is specified. Synthesis should anchor the `artifact_root: seo/` claim on those two surfaces.

Net after the deeper round: no remaining fork. Both consultants agree on the two-layer model, precedent-not-tension, sibling scope-trim, umbrella-owned artifact contracts on this leaf, the single client-keyed `data-led-pr-campaign/<client>/<run-id>/` runtime path, `{client}-`-prefixed hard files, and a placeholder-rejection gate with owner deferred to leaf 03. The phase is ready for synthesis.

## Addendum Log

- 2026-05-28: Wrote Claude's independent planning position. Grounded the two-layer artifact model in the live `backlink-portfolio-audit` blueprint frontmatter (`artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`) and the framework-overview Three Zones model; recommended cutting blueprint-umbrella and DS-halt scope to siblings, reconciling the runtime path to drop the `deliverables/` token, and client-prefixing all hard filenames.
- 2026-05-28: Wrote Claude's rebuttal addendum against Codex's independent position. Conceded the umbrella-folder point (verified `meta-create-blueprint` §2.2 + live `satellite-network/` umbrella) and reassigned it to this leaf; downgraded the runtime path-token rename to non-blocking; held the cross-client filename collision and the missing placeholder gate as real gaps in Codex's position; narrowed the DS gate to a provenance field here with halt mechanics in leaf 08.
- 2026-05-28: Wrote Round 2 (operator-requested deeper debate) responding to Codex's rebuttal. Re-upgraded the runtime-path rename to canonical after grounding the `.spec/shared/deliverables/` vs `.spec/workspaces/seo/` tier distinction in `backlink-portfolio-audit.md`; accepted Codex's placeholder-owner correction and pointed at the live `detection/placeholder-scanning` subroutine; noted `artifact_root` is anchored by `meta-create-blueprint` §2.1 not architecture.md. Declared no remaining fork; phase ready for synthesis.
