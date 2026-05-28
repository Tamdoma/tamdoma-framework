# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `01-blueprint-contract`
Issue root: `issues/pr-blueprint-phasing/01-blueprint-contract/D-merge-02p-pr-artifact-contracts/`

## User Intent Snapshot

Requested change: Define the artifact contracts for the PR blueprint so every phase hands off concrete files instead of relying on ChatGPT conversation memory.

Outcome sought: A stable artifact map covering the source prompt, business context, angle options, selected angle, research bundle, research QA report, press release markdown/PDF, research article markdown, journalist pitch markdown, and browser-run evidence.

Why this matters now: The live run needed manual correction because the prompt produced plausible copy before calculations and source checks were complete.

Constraints and exclusions: Final hard deliverables must land under `seo/deliverables/pr/`. Intermediate runtime state belongs under `.spec/workspaces/seo/`. Do not require one universal calculation schema.

Decision trigger: The plan is ready when implementation can create artifact contracts without inventing new paths or mixing runtime evidence with hard client outputs.

## Scope

- Own the artifact-contract files (schemas, templates, examples) in the blueprint's sibling umbrella folder `.claude/workspaces/seo/data-led-pr-campaign/`; reference (do not define) the manifest `.md` owned by leaf `01p-pr-blueprint-manifest`.
- Define the runtime handoff contract at `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`.
- Define hard deliverables under `seo/deliverables/pr/`, every file `{client}-` prefixed.
- Preserve raw markdown copy blocks before PDF rendering; keep the press-release `.md` as a labeled render source + archival copy.
- Require placeholder scans, source ledgers, method disclosure, and approval-status fields.
- Require a `styling_source` provenance field on the press-release artifact; defer the design-system halt mechanics to leaf `08p-pr-press-release`.

## Non-Goals

- Do not implement the renderer or extraction code in this leaf.
- Do not force every PR campaign into an index/ranking output.
- Do not write client deliverables.
- Do not define the blueprint manifest (leaf `01p`) or press-release production behavior (leaf `08p`).
- Do not choose the placeholder-scanner implementation owner (leaf `03p`).

## Deliverables

- Planning contract for artifact paths and minimum fields.
- Implementation brief for the umbrella artifact-contract files/templates under `.claude/workspaces/seo/data-led-pr-campaign/`.
- Codex independent position on runtime vs hard deliverable separation (complete).

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
- Existing SEO blueprints plus the live `.claude/workspaces/seo/satellite-network/` umbrella folder

## Findings

- `.spec/workspaces/<workspace>/` is the per-workspace runtime memory tier; root workspace folders are the final output surface; `.spec/shared/deliverables/...` is the shared promotion tier.
- The operator explicitly wants hard deliverables in root `seo/deliverables/pr/`, so final client-facing artifacts must not be hidden only in `.spec/`.
- `meta-create-blueprint` §2.2 keeps manifests as single `.md` files under `blueprints/` and moves co-located domain artifacts into a sibling umbrella folder `.claude/workspaces/<package>/<blueprint-name>/` — confirmed by the live `satellite-network/` umbrella (`schemas/`, `examples/`, `per-site-template/`, `README.md`).
- The source prompt now contains one-run safeguards, but blueprint artifacts should make those safeguards durable across phases.

## Artifact Contract Decision

Two layers, with this blueprint's artifact-contract files living in the umbrella folder.

1. Runtime handoff pack (per-workspace runtime tier): `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`
2. Hard deliverable folder (root output surface): `seo/deliverables/pr/`

The runtime path keys by blueprint slug, then client, then run, and deliberately omits the `deliverables/` token so the same fragment never names both runtime scratch and shipped output.

Minimum runtime artifacts:

- `source-prompt.md` - prompt snapshot used for the run.
- `business-context.md` - shared/business findings plus web research fallback notes.
- `angle-options.md` - top ideas, virality scores, data requirements, risk notes.
- `selected-angle.md` - operator-approved subject and constraints.
- `research-bundle.md` - source ledger, method, data notes, calculations/proxies, limitations.
- `research-qa.md` - approve/revise/blocked status with issues found.
- `press-release.md` - raw markdown source for the PDF.
- `research-article.md` - raw markdown with footnotes.
- `journalist-pitch.md` - raw markdown pitch.
- `browser-run-manifest.json` and `browser-run-log.md` references (schema owned by leaf 11).

Hard deliverables (all `{client}-` prefixed):

- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`
- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` (labeled render source + archival copy)
- `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`
- `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`

The press-release markdown is the PDF's render source and stays in the hard folder by design; the client-facing deliverable is the PDF, and the "no scratch in the hard folder" check must explicitly allow these render-source `.md` siblings.

Minimum-field contract:

- Shared header on every runtime artifact: `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`.
- `angle-options.md`: top-3 ideas + virality-potential score + data requirement + risk note.
- `selected-angle.md`: operator approval text or approval timestamp.
- `research-bundle.md`: source access ledger (dataset, publisher, exact file/page, URL or retrievable identifier, access date, variables, substitutions) + method + calculations/proxies + limitations — structural, never a fixed calculator.
- `research-qa.md`: `approved | revise | blocked` + issues found.
- Each final markdown artifact: names the `research-qa` artifact it consumed and asserts `placeholder_scan: clear`.
- Press-release artifact: `styling_source` provenance (global shared design system vs agent-derived branding).

## Judge Synthesis

Both consultants converged with no remaining fork. The synthesized contract:

- Records the runtime/hard split as live SEO-blueprint precedent, not an operator-forced tension.
- Scopes this leaf to the umbrella artifact-contract contents; the manifest (leaf 01) and press-release production (leaf 08) are referenced, not redefined.
- Adopts a single canonical client-keyed runtime path that drops the `deliverables/` token.
- Client-prefixes every hard file to prevent same-day cross-client overwrite.
- Requires a hard placeholder-rejection gate, naming `detection/placeholder-scanning` as the most on-point reuse surface for awareness while deferring the owner choice to leaf 03.
- Keeps a `styling_source` provenance field here and defers design-system halt mechanics to leaf 08.

Runtime-path resolution (the one item both sides explicitly handed to synthesis): the live `backlink-portfolio-audit` blueprint keeps `planning_root: .spec/workspaces/seo/` but promotes its curated pack to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`. So the `deliverables/` token lives at the `.spec/shared/` promotion tier, not the per-workspace runtime tier. Placing `deliverables/pr/` at `.spec/workspaces/seo/` is unprecedented at that tier and duplicates the root `seo/deliverables/pr/` fragment — exactly the runtime-vs-hard confusion this leaf exists to prevent. Canonical runtime path: `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`.

## Decision

Adopt the two-layer contract above. This leaf owns:

1. The umbrella artifact-contract files under `.claude/workspaces/seo/data-led-pr-campaign/`.
2. The canonical client-keyed runtime path `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`.
3. The `{client}-`-prefixed hard deliverable set, with the press-release `.md` as a labeled render source.
4. The minimum-field contract (shared header + artifact-specific minimums).
5. A hard placeholder-rejection gate before any hard deliverable is written (implementation owner deferred to leaf 03).
6. A `styling_source` provenance field on the press-release artifact (halt mechanics deferred to leaf 08).

No universal calculation schema. Awaiting operator approval to advance to implementation.

## Dependencies

- Depends on leaf `01p-pr-blueprint-manifest` for the manifest `.md` path and blueprint slug this leaf's umbrella sits beside.
- Feeds leaf `03p` (skill/verifier contracts), which resolves the placeholder-scanner reuse owner.
- Feeds leaf `08p-pr-press-release`, which consumes the press-release artifact + `styling_source` field and owns the design-system halt mechanics.
- Browser-run artifact schema (`browser-run-manifest.json` / `browser-run-log.md`) is owned by leaf 11; this leaf only references them.

## Detailed Checklist

### Scope reconciliation
- [ ] Reference leaf `01p-pr-blueprint-manifest`'s blueprint `.md` path; do not define the manifest here.
- [ ] Own only the umbrella artifact-contract contents under `.claude/workspaces/seo/data-led-pr-campaign/`.
- [ ] Retain only a `styling_source` provenance field for design-system; move halt/choice mechanics to leaf `08p-pr-press-release`.

### Runtime handoff contract
- [ ] Adopt the single canonical runtime path `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`.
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
- [ ] State the same-day-rerun rule for hard files (recommended: overwrite-in-place; runtime layer preserves history via `run_id`).
- [ ] Require `styling_source` provenance on the press-release artifact; defer halt mechanics to leaf 08.

### Placeholder + reuse gate
- [ ] Require a passing placeholder scan before any hard deliverable is written (reject `[top city]`, `[score]`, `[number]`, etc.).
- [ ] Name `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md` as the most on-point reuse surface for awareness; defer the final reuse-lane decision to leaf 03.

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

## Acceptance Criteria

- Implementation can create artifact contracts without ambiguity about paths or required fields.
- The contracts support variable PR angles and calculations without a universal calculator.
- Every hard deliverable is `{client}-` prefixed and cannot be written until the placeholder scan passes.
- The press release PDF carries a `styling_source` provenance field, with halt behavior owned by leaf 08.
- The four requested hard deliverables are represented under `seo/deliverables/pr/`, with the press-release `.md` labeled as render source.

## Done Means

- Planning names the contract files, path conventions, hard deliverable names, minimum fields, and verification checks.
- Both consultants have written substantive independent positions and rebuttal addendums, and the synthesis records one decision with no remaining fork.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` - live precedent for `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`, and the `.spec/shared/deliverables/...` promotion tier.
- `.claude/workspaces/seo/satellite-network/` - live umbrella-folder precedent for co-located domain artifacts.
- `issue-series-structure.md` - referenced by the framework index but absent in this checkout.

## Doc/Code Tensions

- No tension. Root `seo/` as the client-output surface and `.spec/workspaces/seo/` as the per-workspace runtime surface is the live SEO-blueprint convention — see `artifact_root: seo/` and `planning_root: .spec/workspaces/seo/` in `backlink-portfolio-audit.md`, with the `deliverables/` token reserved for the `.spec/shared/deliverables/...` promotion tier. The earlier entry framing this as an operator-forced exception is withdrawn.

## Addendum Log

- 2026-05-27: Materialized artifact contract leaf from the updated operator request.
- 2026-05-28: Planning synthesis. Merged both consultant positions and rebuttals (incl. operator-requested deeper rounds) into one decision: two-layer contract with the umbrella artifact-contract files owned by this leaf, canonical client-keyed runtime path `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` (token-free, grounded in the `.spec/shared` vs `.spec/workspaces` tier distinction), `{client}-`-prefixed hard files with the press-release `.md` as render source, minimum-field contract, hard placeholder gate (owner deferred to leaf 03), and `styling_source` provenance (halt deferred to leaf 08). Doc/Code Tension rewritten to precedent. No remaining fork; awaiting approval.
