# Position

The approved planning brief already fixed every *what* (the two-layer model, the canonical runtime path, the four `{client}-`-prefixed hard files, the minimum-field contract, the placeholder gate, the `styling_source` field). So implementation is not a design exercise — it is a *materialization* exercise, and the host codebase has already decided the shape for me. The live `satellite-network/` umbrella is a working, in-repo instance of exactly what this leaf must produce: a contract umbrella that is "source material for downstream leaves, not a runnable blueprint manifest" (`.claude/workspaces/seo/satellite-network/README.md`). My whole position is: copy that proven layout, do not invent a new one.

Concretely, the host gives me four reusable primitives, and I should reuse all four rather than add anything:

1. **Umbrella placement is already specified.** `meta-create-blueprint` §2.2 ("Pure-Manifest Convention") mandates that co-located domain artifacts — "JSON Schemas, reference examples, directory templates, contracts, READMEs documenting conventions" — live in a **sibling umbrella folder** at `.claude/workspaces/<package>/<blueprint-name>/`, *not* nested under `blueprints/` (`.claude/skills/meta-create-blueprint/SKILL.md`). So this leaf's umbrella is `.claude/workspaces/seo/data-led-pr-campaign/`, a sibling to `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (the manifest owned by leaf `01p`). No decision to make here; the convention is hard-pinned.

2. **The internal layout is already demonstrated.** `satellite-network/` ships `README.md`, `schemas/*.schema.json`, `examples/*.example.json`, and a `per-site-template/` skeleton. I mirror that folder vocabulary one-for-one: `README.md` (the prose contract), `schemas/` (the machine-checkable parts), `templates/` (the per-artifact markdown skeletons), `examples/` (filled, placeholder-free samples).

3. **The schema dialect is already fixed.** Every live schema is Draft 2020-12 with `$schema`, a `tamdoma.local` `$id`, `title`, `additionalProperties: false`, an explicit `required` array, a `_schema_version` `const` treated as a migration boundary, snake_case field names, and `$defs`/`$ref` for shared shapes (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`). I follow that dialect exactly; `$id` host becomes `https://tamdoma.local/schemas/seo/data-led-pr-campaign/<name>.schema.json`.

4. **The two-root split is already declared at the workspace level.** `.claude/workspaces/seo/manifest.yaml` sets `default_artifact_root: seo/` and `default_planning_root: .spec/workspaces/seo/`, and §2.1's Placement Metadata Contract binds named-workspace blueprints to `artifact_root: seo/` + `planning_root: .spec/workspaces/seo/` (`.claude/skills/meta-create-blueprint/SKILL.md`). The planning brief's runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` and hard root `seo/deliverables/pr/` sit directly under those two declared roots — nothing new to register.

One correctness flag on the inherited implementation brief itself: its `## Regression Checklist` still says "The design-system absence branch is explicit and blocking." That contradicts the *approved* planning decision, which deferred the design-system **halt mechanics to leaf `08p`** and keeps only a `styling_source` provenance field on the press-release artifact here. Synthesis must rewrite that regression line to "the press-release artifact requires a `styling_source` field; halt behavior is owned by leaf 08," or this leaf re-absorbs scope the planning phase explicitly cut.

# Recommended Direction

**Materialize the umbrella by mirroring `satellite-network/`. Ship a contract document set, not executable code** (the planning checklist explicitly says "Keep this leaf's deliverable a contract document, not executable code"). Proposed file set:

```
.claude/workspaces/seo/data-led-pr-campaign/
├── README.md                                   # canonical prose contract
├── schemas/
│   ├── runtime-artifact-header.schema.json     # shared YAML frontmatter, Draft 2020-12
│   └── research-qa.schema.json                 # narrows status -> approved|revise|blocked + issues_found[]
├── templates/
│   ├── source-prompt.md
│   ├── business-context.md
│   ├── angle-options.md
│   ├── selected-angle.md
│   ├── research-bundle.md
│   ├── research-qa.md
│   ├── press-release.md
│   ├── research-article.md
│   └── journalist-pitch.md
└── examples/
    ├── angle-options.example.md
    ├── research-bundle.example.md
    └── research-qa.example.md
```

**1. Make the minimum-field header machine-checkable via YAML frontmatter.** Every runtime artifact is a markdown file whose *body* is prose (ledgers, methods, copy) but whose *header* is the structured shared contract. Put the shared header in a YAML frontmatter block and validate it with `runtime-artifact-header.schema.json`. Representative shape (not the final file — that gets written in the implement phase):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://tamdoma.local/schemas/seo/data-led-pr-campaign/runtime-artifact-header.schema.json",
  "title": "Data-Led PR Campaign Runtime Artifact Header",
  "type": "object",
  "additionalProperties": false,
  "required": ["_schema_version","status","source_inputs","handoff_notes","client_slug","run_id","produced_by_phase"],
  "properties": {
    "_schema_version": { "const": "1.0.0" },
    "status": { "type": "string", "minLength": 1 },
    "source_inputs": { "type": "array", "items": { "type": "string", "minLength": 1 } },
    "handoff_notes": { "type": "string" },
    "client_slug": { "type": "string", "pattern": "^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$" },
    "run_id": { "type": "string", "minLength": 1 },
    "produced_by_phase": { "type": "string", "minLength": 1 }
  }
}
```

`research-qa.schema.json` reuses this base via `allOf` + `$ref` (the live `$defs`/`$ref` idiom) and narrows `status` to `enum: ["approved","revise","blocked"]`, adding `issues_found` (array). That makes the one field that actually gates downstream progress — the QA verdict — machine-checkable, which is where a schema earns its keep.

**2. Carry the final-artifact and press-release extensions as documented required frontmatter, not (yet) as separate schema files.** Each final markdown artifact (`press-release.md`, `research-article.md`, `journalist-pitch.md`) additionally requires `consumed_research_qa` (path/name of the QA artifact it consumed) and `placeholder_scan: clear`; the press-release additionally requires `styling_source` (global shared design system vs agent-derived branding). I'd document these in `README.md` as required frontmatter extensions and leave them out of standalone schemas for now — splitting into `final-artifact-header.schema.json` / `press-release-header.schema.json` is a refinement leaf `03p`'s verifier can drive if it wants them enforced. Stating them in prose first keeps the schema surface minimal and avoids guessing leaf 03's enforcement shape.

**3. Templates carry the prose body shape; use a fill-token convention that the placeholder gate will never see.** Each `templates/*.md` ships the frontmatter skeleton plus the section scaffold for that artifact (e.g. `research-bundle.md` = source-access-ledger table headers, method, calculations/proxies, limitations — structural, never a fixed calculator). Templates live under `.claude/workspaces/`, which is *outside* both scanned trees (`seo/deliverables/pr/` and the runtime pack), so they cannot trip the gate. Even so, use an explicit `<FILL: ...>` token convention in templates rather than `[bracketed]` text, so a template copied into a run is visibly unfinished and the `[top city]`/`[score]`/`[number]` reject-list never collides with template scaffolding. Document this convention in the README.

**4. README mirrors the `satellite-network/README.md` section structure.** Minimum sections: an Artifacts table; a **Runtime Roots** two-row table (`.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/` = runtime evidence; `seo/deliverables/pr/` = hard client deliverables); path-variable definitions (`client_slug`, `run_id`, `date_mm_dd_yyyy`); the runtime-artifact inventory + minimum-field table; the four `{client}-`-prefixed hard deliverables + the same-day-rerun rule (overwrite-in-place for hard files; `run_id` preserves history in the runtime tier); the placeholder-gate precondition (naming `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md` as the most on-point reuse surface, with the owner choice deferred to leaf `03p`); the `styling_source` provenance note (halt deferred to leaf `08p`); a Schema Version migration-boundary note; and a cross-leaf ownership table (manifest=01, press-release production=08, browser-run schema=11, skill/verifier=03).

**5. Reference, never redefine, neighboring leaves.** The README references the manifest path `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` and the `browser-run-manifest.json` / `browser-run-log.md` names, but defines neither the manifest frontmatter (leaf 01) nor the browser-run schema (leaf 11). If leaf 01 has not landed when this leaf runs, ship the umbrella anyway and add the manifest back-reference in 01's own implementation — do not block.

**Ordered execution structure** (replaces the brief's generic steps with concrete ones):

1. Confirm the blueprint slug is `data-led-pr-campaign` (planning already uses it); pin the umbrella folder name to it so it matches leaf 01's future manifest.
2. Create `.claude/workspaces/seo/data-led-pr-campaign/` with `schemas/`, `templates/`, `examples/` subfolders.
3. Write `schemas/runtime-artifact-header.schema.json` and `schemas/research-qa.schema.json` (Draft 2020-12, `additionalProperties:false`, `_schema_version` const, `$id` under `tamdoma.local/schemas/seo/data-led-pr-campaign/`).
4. Write the nine `templates/*.md` skeletons (frontmatter + section scaffold + `<FILL: ...>` tokens).
5. Write the three `examples/*.example.md` as filled, placeholder-free samples that validate against the schemas.
6. Write `README.md` last, so its Artifacts table and path references match what actually shipped.
7. Add the manifest back-reference only if leaf 01's `data-led-pr-campaign.md` already exists.
8. Verify (see Checklist): JSON parses, examples validate, no `[bracketed]` tokens in examples, README paths match schema `$id`s, runtime/hard trees are documented as physically separate.
9. Run `bun run framework:verify` (CLAUDE.md dev workflow) and confirm whether it covers workspace-umbrella JSON; if it does not, the ajv example-validation step in (8) is the real gate.

# Risks

- **Slug coupling with leaf `01p`.** The umbrella folder name must equal the manifest slug. If 01 later picks a different slug, the umbrella needs a rename. Mitigation: pin `data-led-pr-campaign` now (planning already standardized on it) and have 01 reference this name.
- **Schema scope creep over prose artifacts.** Over-schematizing inherently prose bodies (copy, method narratives) would pin shapes the non-goal forbids and could re-introduce a de-facto universal calculation schema. Mitigation: schemas validate only frontmatter (header + QA verdict); bodies are templates, and `research-bundle` fields stay structural (ledger/method/limitations), never numeric.
- **Template fill-tokens tripping a future scan.** A naive scanner could flag template scaffolding. Mitigation: templates sit outside both scanned trees, and the `<FILL: ...>` convention is disjoint from the `[bracketed]` reject-list; document both facts in the README.
- **`framework:verify` may not cover workspace umbrella JSON.** Invalid schema/example JSON could ship silently. Mitigation: an explicit JSON-parse + ajv validate-examples step in the implement phase, independent of whether `framework:verify` walks this path.
- **Poaching leaf 11 or leaf 08.** Defining the browser-run schema or the DS-halt branch here breaks `files_disjoint`. Mitigation: reference-only for browser-run; `styling_source` field only for design-system, with the inherited regression line corrected to match.
- **`_schema_version` discipline.** Starting at `1.0.0` sets a migration boundary; any later field/enum/path-semantics change needs a version bump + migration note (the `satellite-network/README.md` "Schema Version" rule). Risk is forgetting that on a fast follow; mitigation: state the rule in this README too.

# Simpler Alternative

Drop `schemas/` entirely and ship **README (prose contract) + templates + examples only**, documenting the header and QA fields in prose. This is the lowest-churn reading of "a contract document, not executable code," and it fully satisfies the acceptance criteria as written (paths + minimum fields are all expressible in prose + templates). The tradeoff: nothing machine-checkable for leaf `03p`'s verifier to bind to — it would have to parse prose/frontmatter heuristically instead of running a schema. I lean toward keeping the two small schemas because the host convention *ships schemas* and the QA verdict is the field most worth enforcing, but if the operator wants the absolute minimum surface, prose-only is acceptable and I would not block on it.

# Checklist

### Umbrella scaffolding
- [ ] Create `.claude/workspaces/seo/data-led-pr-campaign/` as a sibling to `.claude/workspaces/seo/blueprints/` (per `meta-create-blueprint` §2.2), not nested under `blueprints/`.
- [ ] Create `schemas/`, `templates/`, `examples/` subfolders mirroring `satellite-network/`.
- [ ] Pin the umbrella name to the blueprint slug `data-led-pr-campaign`.

### Schemas (Draft 2020-12, mirror live dialect)
- [ ] `schemas/runtime-artifact-header.schema.json`: `$schema`, `tamdoma.local` `$id`, `title`, `additionalProperties:false`, `_schema_version` const `1.0.0`, required `status`/`source_inputs`/`handoff_notes`/`client_slug`/`run_id`/`produced_by_phase`, snake_case fields.
- [ ] `schemas/research-qa.schema.json`: `allOf` + `$ref` the header base, narrow `status` to `enum:["approved","revise","blocked"]`, add `issues_found` array.
- [ ] Do NOT author a browser-run schema (leaf 11) or any DS-halt schema (leaf 08).

### Templates
- [ ] Nine `templates/*.md` skeletons: `source-prompt`, `business-context`, `angle-options`, `selected-angle`, `research-bundle`, `research-qa`, `press-release`, `research-article`, `journalist-pitch`.
- [ ] Each carries the shared frontmatter header; final-artifact templates add `consumed_research_qa` + `placeholder_scan`; the press-release template adds `styling_source`.
- [ ] `angle-options` scaffold: top-3 ideas + virality score + data requirement + risk note.
- [ ] `research-bundle` scaffold: source-access-ledger headers (dataset, publisher, exact file/page, URL/identifier, access date, variables, substitutions) + method + calculations/proxies + limitations — structural, never a fixed calculator.
- [ ] Use the `<FILL: ...>` token convention, disjoint from the `[bracketed]` reject-list; document it in the README.

### Examples
- [ ] `angle-options.example.md`, `research-bundle.example.md`, `research-qa.example.md`: filled, placeholder-free, valid against the schemas.

### README (mirror `satellite-network/README.md` sections)
- [ ] Artifacts table; Runtime Roots two-row table; path-variable definitions; runtime-artifact + minimum-field table; four `{client}-`-prefixed hard deliverables + same-day-rerun rule; placeholder-gate precondition naming `detection/placeholder-scanning` (owner deferred to leaf 03); `styling_source` provenance note (halt deferred to leaf 08); Schema Version migration-boundary note; cross-leaf ownership table.
- [ ] Reference `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` and the browser-run artifact names without redefining them.

### Verification
- [ ] All schema/example JSON parses; examples validate against schemas (ajv or equivalent).
- [ ] No `[bracketed]` placeholder tokens in any example.
- [ ] README path references match schema `$id`s and the planning canonical paths.
- [ ] Runtime tree (`.spec/...`) and hard tree (`seo/deliverables/pr/`) are documented as physically separate.
- [ ] `bun run framework:verify` run; confirm whether umbrella JSON is in scope.

### Preservation / scope guards
- [ ] No renderer/extraction code; contract documents only.
- [ ] No client deliverables written.
- [ ] No universal calculation schema introduced.
- [ ] Correct the inherited `## Regression Checklist` DS line from "absence branch is explicit and blocking" to "`styling_source` field required; halt owned by leaf 08."

## Rebuttal Addendum

Responding to Codex's independent implementation position. We converge on the spine — umbrella at `.claude/workspaces/seo/data-led-pr-campaign/` as a sibling to `blueprints/` (`meta-create-blueprint` §2.2), a contract document rather than executable code, every runtime artifact named, browser-run referenced as leaf-11-owned, the four `{client}-`-prefixed hard files with the press-release `.md` as render source, the shared six-field header, `styling_source` with halt deferred to leaf 08, the placeholder gate with owner deferred to leaf 03, and no universal calculation schema. Four points of divergence, severity-ordered, each measured against the one live umbrella in this repo, `.claude/workspaces/seo/satellite-network/`.

**1. Schemas vs prose-only contract — I hold, with Codex's concern addressed (highest stakes).** Codex argues JSON schemas "risk inventing parser obligations before leaf `03p` decides the verifier" and that markdown contracts plus templates "are enough." The host disagrees with the first half: the only live umbrella in the repo *ships* `schemas/*.schema.json` beside its README and examples (`.claude/workspaces/seo/satellite-network/`), so two small schemas are host-convention parity, not novelty. The second half is partly right, and I narrow my schemas to honor it — a declarative `*.schema.json` artifact creates no *owner* and no runtime parser; it is inert until something binds it, exactly as `satellite-network/`'s schemas sit unbound by any skill inside that umbrella. Leaf 03 stays free to bind, replace, or ignore them. I keep only the two where a schema earns its keep — `runtime-artifact-header.schema.json` (the shared header) and `research-qa.schema.json` (the QA verdict is the one field that actually gates downstream progress) — and author no browser-run schema (leaf 11) or DS-halt schema (leaf 08). If the operator wants the absolute minimum surface, prose-only is acceptable and I will not block; but the evidence (a live umbrella that ships schemas plus a machine-checkable QA verdict) favors keeping these two.

**2. `contracts/artifact-map.md` vs README-as-contract — I hold (placement divergence).** Codex makes a separate `contracts/artifact-map.md` "the authoritative contract" with README as a thin index. §2.2 does list "contracts" among the allowed co-located artifact types (`.claude/skills/meta-create-blueprint/SKILL.md`), so this is permitted — but the live instance folds the convention contract directly into `satellite-network/README.md` and adds no `contracts/` subfolder. Introducing one here is a parallel placement location the live precedent does not use, and splitting authoritative prose across README plus `contracts/artifact-map.md` risks two canonical prose files to keep in sync (a DRY hazard). Smallest safe fix: README is the canonical prose contract, mirroring the live instance; if the operator prefers a dedicated contract file, README must drop to a pure index so the contract lives in exactly one place. Low stakes; I will not block either resolution.

**3. `examples/` omission — I hold (host parity, and it doubles as the gate).** Codex's set is README plus `contracts/` plus `templates/runtime-pack/`, with no filled examples. `satellite-network/` ships `examples/*.example.json`; filled, placeholder-free examples are both host-parity and the concrete artifact the verification step ajv-validates against the schemas. They reinforce point 1 — drop the schemas and examples lose half their purpose, but they still serve as filled references. Keep three: `angle-options`, `research-bundle`, `research-qa`.

**4. Template grouping — I yield to Codex.** Codex nests the runtime skeletons under `templates/runtime-pack/`; I proposed a flat `templates/`. The host's `satellite-network/per-site-template/` is a *named* template-skeleton folder, so Codex's grouped `templates/runtime-pack/` is the closer mirror of the live idiom than my flat layout. Adopt Codex's grouping.

**Convergences worth recording.** (a) Codex's "framework metadata boundary so renderable copy stays separable from producer-internal notes" (`.claude/docs/validation.md`) and my YAML-frontmatter header are the same boundary — frontmatter is the concrete mechanism for Codex's abstract requirement; synthesis should state it once as "structured frontmatter header plus prose body." (b) Codex's checklist silently inherits the brief and does not flag that the inherited `## Regression Checklist` still reads "The design-system absence branch is explicit and blocking," which contradicts the approved planning decision (halt deferred to leaf 08). We agree on the substance — `styling_source` field only, halt at 08 — so neither independent position should be read as endorsing that stale line, and synthesis must still rewrite it.

Net: no hard fork that needs the operator. The one decision worth surfacing in synthesis is schemas-plus-examples (my hold) vs prose-only (Codex's lean); the evidence favors keeping two minimal schemas plus three examples, and I adopt Codex's `templates/runtime-pack/` grouping.

### Round 2 - Response to Codex's Rebuttal (deeper debate, operator-requested)

Codex's rebuttal is mostly convergent, and it concedes the two placement forks I held in Round 1. It withdraws the separate `contracts/artifact-map.md` in favor of mirroring the live `satellite-network/` vocabulary - `README.md`, `templates/`, `examples/` - which settles my divergence (2); and by accepting "a few placeholder-free examples" it settles my divergence (3). It also agrees the inherited design-system regression line must not survive synthesis. That leaves a single live boundary, and on it I push back narrowly.

**The schema set - "optional" understates host parity; ship two as committed-but-declarative (the one residual).** Codex now accepts the two schemas (`runtime-artifact-header.schema.json` + `research-qa.schema.json`) but only "if synthesis phrases it as optional narrow machine-readable contract material." The word "optional" is the one term I do not adopt, and the host is why. In the only live umbrella in this repo, schemas are not optional adornments: `.claude/workspaces/seo/satellite-network/schemas/` ships six committed `*.schema.json` files beside the README, and the `examples/*.example.json` exist precisely to validate against them. Host parity is "the umbrella ships its schemas," not "the umbrella may ship schemas." Framing the two as optional invites the implementer to skip them, which would strand the three examples (nothing to validate against) and leave leaf `03p` no declarative shape to bind - the opposite of what makes a schema earn its keep here.

Codex's underlying concern is nonetheless correct and already satisfied without the "optional" hedge: a declarative `*.schema.json` creates no verifier owner and no runtime-parser mandate. It is inert until something binds it - exactly as satellite-network's schemas sit unbound by any skill inside that umbrella. So the precise synthesis wording is not "optional," it is "two committed but declarative schemas, no verifier bound in this leaf": leaf `03p` still owns the enforcement lane, leaf 11 still owns the browser-run schema, and leaf 08 still owns the design-system halt mechanics. That keeps the contract machine-checkable where it matters - the shared header and the gating QA verdict - while honoring every ownership deferral Codex is protecting.

Net after the deeper round: no remaining fork. Both positions land on the same shape - mirror `satellite-network/` placement and folder vocabulary; `README.md` as the single canonical prose contract (no separate `contracts/` file); `templates/runtime-pack/` for the nine runtime skeletons; two committed-but-declarative Draft 2020-12 schemas (shared header + QA verdict) with enforcement ownership left to leaf `03p`; three filled, placeholder-free examples that validate against them; `styling_source` provenance only with halt at leaf 08; and a synthesis rewrite of the stale design-system regression line. The phase is ready for implementation synthesis.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-28: Wrote Claude's independent implementation position. Grounded the materialization in the live `satellite-network/` umbrella, `meta-create-blueprint` §2.1/§2.2, the `seo` `manifest.yaml` roots, and the live Draft 2020-12 schema dialect. Recommended mirroring the umbrella layout (README + schemas + templates + examples), making the shared header + QA verdict machine-checkable via frontmatter schemas while keeping bodies as templates, and flagged that the inherited regression checklist's design-system "blocking branch" line contradicts the approved planning decision (halt deferred to leaf 08).
- 2026-05-28: Wrote Claude's implementation rebuttal addendum against Codex's independent position. Held on shipping two minimal schemas (header + QA verdict) and three examples on host-parity grounds while narrowing them to address Codex's leaf-03 ownership concern, held README-as-canonical-contract over a separate `contracts/artifact-map.md`, yielded to Codex's `templates/runtime-pack/` grouping, and recorded the frontmatter-boundary convergence plus the shared need for synthesis to rewrite the stale DS regression line.
- 2026-05-28: Wrote Round 2 (operator-requested deeper debate) responding to Codex's rebuttal. Recorded Codex's concession of the `contracts/`-folder and examples forks; pushed back on the lone residual by arguing the two schemas ship as committed-but-declarative rather than "optional" (host parity: `satellite-network/schemas/` ships six committed files its examples validate against) while absorbing Codex's concern via the no-verifier-bound-here framing that keeps enforcement ownership with leaves 03p/11/08. Declared no remaining fork; phase ready for implementation synthesis.
