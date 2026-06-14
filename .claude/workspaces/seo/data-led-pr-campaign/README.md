# Data-Led PR Campaign Artifact Contracts

This folder is the contract umbrella for the `data-led-pr-campaign` blueprint in the `seo` workspace. It is source material for downstream leaves, not a runnable blueprint manifest.

The blueprint manifest lives at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` when leaf `01p` creates it. This umbrella may exist first; whichever leaf runs second adds the cross-reference.

## Artifacts

The contract ships these artifacts:

| Artifact | Purpose |
|---|---|
| `schemas/runtime-artifact-header.schema.json` | Draft 2020-12 schema for the shared YAML frontmatter header used by runtime markdown artifacts. |
| `schemas/research-qa.schema.json` | Draft 2020-12 schema for the `research-qa.md` frontmatter verdict; composes the shared header contract. |
| `schemas/filled-prompt.schema.json` | Draft 2020-12 schema for the `filled-prompt.md` frontmatter; composes the shared header contract and adds the immutable `prompt_snapshot` digest. |
| `templates/runtime-pack/` | Read-only markdown skeletons copied or adapted by downstream leaves for each runtime pack artifact. |
| `examples/angle-options.example.md` | Filled, placeholder-free example for angle selection options. |
| `examples/research-bundle.example.md` | Filled, placeholder-free example for source-backed research evidence. |
| `examples/research-qa.example.md` | Filled, placeholder-free example for the research QA verdict. |
| `templates/print/press-release.html` | Print-first HTML shell for press release PDF rendering. |
| `scripts/press-release-draft.mjs` | Press-release drafting gate: composes the ChatGPT prompt through `connectors/browser-automation`, imports one raw markdown block, and verifies selected-angle/evidence continuity before writing runtime `press-release.md`. |
| `scripts/press-release-deliverables.mjs` | Press-release render gate: strips runtime frontmatter for hard markdown, resolves styling provenance, renders PDF through `browser-core render_pdf`, and records checkpoint/handoff notes. |
| `tests/press-release-scripts.test.mjs` | Regression coverage for the press-release draft boundary, PHASE 16 structure, supported-claim checks, QA alignment, and draft-time deliverable date reuse. |
| `scripts/research-article-draft.mjs` | Research-article drafting gate: composes the ChatGPT prompt through `connectors/browser-automation`, imports one raw markdown block, verifies approved-QA evidence, press-release continuity, source coverage, and article shape, then writes runtime `research-article.md`. |
| `scripts/research-article-deliverables.mjs` | Research-article delivery gate: strips runtime frontmatter into the hard markdown deliverable, verifies source-marker bijection and QA approval, and records checkpoint/handoff notes. |
| `tests/research-article-scripts.test.mjs` | Regression coverage for the research-article draft boundary, PHASE 17 structure, citation/source checks, QA alignment, and hard-deliverable date reuse. |
| `scripts/journalist-pitch-draft.mjs` | Journalist-pitch drafting gate: composes the PHASE 20 prompt, imports one raw markdown block, verifies approved-QA evidence, personalization tokens, and pitch shape, then writes runtime `journalist-pitch.md`. |
| `scripts/journalist-pitch-deliverables.mjs` | Journalist-pitch delivery gate: strips runtime frontmatter into the hard markdown deliverable, reuses the draft-time run date, and records checkpoint-6 handoff notes. |
| `tests/journalist-pitch-scripts.test.mjs` | Regression coverage for the journalist-pitch draft boundary, PHASE 20 structure, evidence and token checks, and hard-deliverable date reuse. |
| `README.md` | Canonical prose contract for paths, required artifacts, field ownership, and cross-leaf boundaries. |

## Schema Version

Contract schema versions are migration boundaries. Current versions:

| Schema | `_schema_version` |
|---|---|
| `schemas/runtime-artifact-header.schema.json` | `1.0.0` |
| `schemas/research-qa.schema.json` | `1.0.0` |
| `schemas/filled-prompt.schema.json` | `1.0.0` |

Downstream leaves must treat each schema version as a migration boundary. Changes that reshape field names, enums, path semantics, or required fields require an explicit version bump and a migration note in the owning issue.

Migration note (`filled-prompt` `1.0.0`): the runtime pack adds the required `filled-prompt.md` artifact governed by `schemas/filled-prompt.schema.json`, which composes the shared `runtime-artifact-header` `1.0.0` contract and adds the required `prompt_snapshot` digest. The shared header version is unchanged, so existing artifacts are unaffected.

Migration note (`journalist-pitch` body scaffold, shared header `1.0.0` unchanged): the runtime-pack template expands only the markdown body under the existing `# Journalist Pitch`, `## Subject Line`, `## Pitch`, and `## Supporting Links` headings. The frontmatter contract and schema version remain unchanged, so existing runtime artifacts are unaffected.

## Runtime Roots

The framework uses two separate runtime roots:

| Root | Purpose |
|---|---|
| `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` | Runtime handoff pack: source prompt, context, angle selection, research evidence, QA verdict, draft artifacts, browser-run references, and orchestration notes. |
| `seo/deliverables/pr/` | Hard client-facing deliverables that leave the runtime pack and are suitable for archive or handoff. |

Runtime handoff files are not final client deliverables. Hard deliverables must not be stored only in `.spec/`.

## Runtime Pack

Every runtime markdown artifact uses a YAML frontmatter block followed by a prose body. The shared required header fields are:

| Field | Meaning |
|---|---|
| `_schema_version` | Contract version for the frontmatter shape. |
| `status` | Current artifact state. |
| `source_inputs` | Paths or stable references read to produce the artifact. |
| `handoff_notes` | Human-readable downstream context. |
| `client_slug` | Kebab-case client identifier. |
| `run_id` | Stable run identifier within the client. |
| `produced_by_phase` | Producing blueprint phase or leaf identifier. |

The runtime pack contains these required artifacts:

| Runtime artifact | Minimum contract |
|---|---|
| `source-prompt.md` | Captures the operator request and raw brief boundaries. |
| `business-context.md` | Normalizes client facts, offer, audience, geography, and constraints. |
| `filled-prompt.md` | Submission-ready prompt: immutable master-prompt reference, filled `VARIABLES TO FILL IN` block, per-variable provenance, anti-index steering, and dormant overlay. Frontmatter also requires the `prompt_snapshot` digest (`source_path`, `sha256`, `byte_size`, `snapshot_timestamp`) per `schemas/filled-prompt.schema.json`. |
| `angle-options.md` | Lists candidate data-led PR angles with evidence needs and selection rationale. |
| `selected-angle.md` | Records the chosen angle and the rejected alternatives. |
| `research-bundle.md` | Records evidence ledger, methods, source links, limitations, and calculation notes without imposing a universal calculation schema. |
| `research-qa.md` | Records the QA verdict using `schemas/research-qa.schema.json`; `status` is `approved`, `revise`, or `blocked`. |
| `press-release.md` | Draft press release source. Frontmatter also requires `consumed_research_qa`, `placeholder_scan: clear`, and `styling_source`. |
| `research-article.md` | Draft research article source. Frontmatter also requires `consumed_research_qa` and `placeholder_scan: clear`. |
| `journalist-pitch.md` | Draft journalist pitch source. Frontmatter also requires `consumed_research_qa` and `placeholder_scan: clear`. |

`browser-run-manifest.json` and `browser-run-log.md` may be referenced by the runtime pack after leaf 11 defines their schema and ownership. This leaf does not define either browser-run artifact.

## Hard Deliverables

The hard deliverable root is `seo/deliverables/pr/`. The data-led PR campaign contract names these client-facing outputs:

| Hard deliverable | Purpose |
|---|---|
| `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf` | Client-facing press release PDF. |
| `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` | Render source and archive copy for the press release. |
| `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` | Client-facing research article. |
| `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md` | Client-facing journalist pitch. |

The `pr-press-release` execution leaf renders the press release PDF and extracts the hard markdown deliverable from the runtime `press-release.md` artifact after research QA approval and styling provenance resolution.

The press release draft step records `deliverable_run_date` in runtime `press-release.md`. The hard `.md` and `.pdf` filenames derive from that draft-time date; render reruns must reuse it and fail if an existing render note or requested `--run-date` conflicts.

PDF text verification shells out to `pdftotext` from Poppler. Install Poppler in fenced environments before running `scripts/press-release-deliverables.mjs`; absence fails the verification step after PDF rendering and before success is reported.

## Placeholder Gate

Templates under `templates/runtime-pack/` use `<FILL: ...>` tokens because templates are intentionally incomplete. Template files are exempt from final placeholder scans.

Examples under `examples/`, runtime artifacts under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, and hard deliverables under `seo/deliverables/pr/` must be placeholder-free before completion. The current shared placeholder scanning surface is `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; leaf `03p` owns whether and how enforcement binds to that surface.

## Ownership Boundaries

| Surface | Owner |
|---|---|
| Blueprint manifest `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` | Leaf `01p`. |
| This umbrella contract | Leaf `02p`. |
| Placeholder scanner binding and runtime verification lane | Leaf `03p`. |
| Press-release `styling_source` provenance field | Named here; halt mechanics are leaf `08p`. |
| Browser-run manifest and log schema | Leaf 11. |
| Final press-release deliverable generation, rendering, extraction, and verification | Leaf `08p`. |

## Design-System Provenance

The press-release runtime artifact requires a `styling_source` frontmatter field. The field records provenance only. This contract does not implement a design-system absence branch, halt behavior, or renderer decision.

## Research Boundary

`research-bundle.md` records ledger, method, limitations, and calculation notes as prose plus structured headings. It deliberately does not introduce a universal calculation schema. Downstream leaves may validate source coverage and QA status without forcing every campaign to expose the same calculation shape.
