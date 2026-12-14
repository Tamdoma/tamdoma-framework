---
name: prep/variant-planner
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Execute shared preparation work (handoff validation, token loading, industry-frame
  research, brief writing) once before parallel variant builds. Writes N variant
  briefs, _variant-assignments.yaml, manifest.yaml, and _batch-assignments.yaml
  for downstream build agents.
inputs:
  required:
    - key: master_handoff_path
      type: string
      description: "Path to the master handoff JSON ($ARGUMENTS). All other inputs are extracted from the handoff at runtime."
    - key: client_direction
      type: string
      description: "Operator direction for this job; hard requirements plus softer guidance. 'explore freely' is valid."
  optional:
    - key: reskin
      type: boolean
      description: "True only when the job re-skins the reference; reference binds only then."
    - key: reference_site_path
      type: path
      description: "Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists"
    - key: reference_url
      type: string
      description: "Live URL of the reference site; alternative to reference_site_path"
    - key: landing
      type: boolean
      description: "True for landing jobs; planner writes meta.landing and the landing data block."
    - key: variant_count
      type: integer
      minimum: 1
      default: 3
      description: "Designs to build; absent resolves to the default 3, recorded as count_source: default"
    - key: supplied_briefs
      type: array
      items_type: path
      nonempty: true
      max_items_from: variant_count
      description: "Operator-supplied brief files; each becomes one verbatim unit spec"
    - key: media_path
      type: path
      description: "Declared photo pool root for prep staging (managed tree `/.spec/shared/business/media/web/photos/`); staged into the delivery folder when present"
  one_of:
    - mode: at_most_one
      keys: [reference_site_path, reference_url]
      description: "Accept at most one reference site source: reference_site_path OR reference_url (or none)"
outputs:
  - key: variant_briefs
    type: path
    description: "variant-NN-brief.md — one design brief per variant, written to the unit-specs path"
  - key: variant_assignments
    type: path
    description: "_variant-assignments.yaml — brief assignments for all variants, written to unit-specs path"
  - key: manifest
    type: path
    description: "manifest.yaml — unit manifest for batch-lane.ts create, written to output_path"
  - key: batch_assignments
    type: path
    description: "_batch-assignments.yaml — standard batch contract for design-variant-batch, published to output_path after the fit check passes"
  - key: execution_log
    type: path
    description: "Prep summary with assignments path, written to outputs.log_path"
---

# Subroutine: prep/variant-planner

## Purpose

Execute the shared preparation work once before parallel variant builds. Loads the handoff, validates inputs, reads all design tokens, researches the client's industry frame, writes one design brief per variant, copies shared assets, and writes the assignments, manifest, and batch files that each build agent reads independently. This eliminates context pollution from sequential variant building.

## When to Use

Invoke as the first phase of the three-phase parallel flow. The orchestrator spawns one prep agent, waits for completion, then reads the assignments file path from the execution log to create per-variant handoffs.

## Token Efficiency

The prep agent reads expensive shared context once. Each build agent reads only its own brief and assignment entry.

| Resource | Prep Agent (reads once) | Build Agent (reads per-variant) |
|----------|------------------------|-------------------------------|
| `tokens.yaml` | ~8 KB | ~8 KB (must inject into Tailwind) |
| WebSearch results (industry frame + gaps) | ~15 KB/query | 0 (frame and findings in briefs) |
| Variant briefs | Writes N | ~1-2 KB (reads own brief only) |
| `_variant-assignments.yaml` | Writes | ~1-2 KB (reads own entry only) |
| **Total shared context saved per build agent** | | **~30-45 KB** |

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `master_handoff_path` | string | Yes | Path to the master handoff JSON (`$ARGUMENTS`). All other inputs are extracted from the handoff at runtime. |
| `client_direction` | string | Yes | Operator direction for this job; hard requirements plus softer guidance. "explore freely" is valid. |
| `reskin` | boolean | No | True only when the job re-skins the reference; reference binds only then. |
| `landing` | boolean | No | True for landing jobs; planner writes meta.landing and the landing data block. |
| `variant_count` | integer | No | Designs to build; absent resolves to the manifest default 3. Bounds enforced by the manifest. |
| `supplied_briefs` | array of paths | No | Operator-supplied brief files; each becomes one verbatim unit spec. Bounds enforced by the manifest. |
| `media_path` | path | No | Declared photo pool root for prep staging (managed tree `/.spec/shared/business/media/web/photos/`); staged into the delivery folder when present. |

## Process

### Step 1: Read and Validate Handoff

1. Read handoff JSON from `master_handoff_path`
2. If path is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths from `handoff.outputs.*`
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`
7. Extract `variant_count` and `supplied_briefs` when present. The handoff validator has already refused a count under 1, an unreadable or empty supplied brief, and more supplied briefs than the resolved count; the planner trusts that verdict and never re-checks the bounds.

Verify ALL required inputs:
- [ ] `design_system_path` present
- [ ] `pages` array present
- [ ] `content_path` exists
- [ ] `output_path` present

If ANY required input is MISSING: `HALT: MISSING_INPUT: [list of missing]`

### Step 2: Load ALL Design Tokens

Read `tokens.yaml` from `design_system_path` and capture every token category listed in `kit/contracts.md` > "Required Token Categories" (brand colors, neutral scale, semantic colors, surface colors, typography colors, border colors, font families, Google Fonts URL, accessibility settings).

Capture every token. Build agents inject these into their Tailwind configs.

### Step 3: Extract Business Type

Extract `business_type` from `meta.business_type` in `tokens.yaml`.

This value drives the industry-frame research in Step 4.

### Step 4: Research the Industry Frame

**Mandatory web research, every job.** Research the client's industry (`business_type` from Step 3) and write a short industry frame covering what visitors of this industry expect:

- Tone and trust signals
- Key sections visitors look for
- Booking/contact/conversion patterns
- Layout types that do not fit this industry (for example agency or portfolio-style experimental layouts for a medical clinic)

Record the frame in the assignments file under `industry_frame`:

- `summary`: the frame text
- `sources[]`: the URLs the frame is grounded in

Every brief follows the frame. Free exploration, including "explore freely", stays inside it; variety happens inside the frame, never outside it.

### Step 5: Optional Named-Gap Research

A separate, optional step. When the client direction or the handoff names a real gap (an unfamiliar audience, business model, or reference), run targeted web research to fill only that gap. Record each result in the assignments file under `research[]`:

- `finding`: what was learned
- `source`: the URL

No fixed queries, no quota. Skip this step when no gap is named. Step 4 is never treated as gap-only: it runs on every job.

### Step 6: Parse Client Direction

Read `client_direction` from the handoff inputs.

- Absent or empty: `HALT: MISSING_INPUT: [client_direction]`
- `"explore freely"` is a valid value and never halts

Split the direction into:

- **Hard requirements**: non-negotiable statements (must, keep, never, always, explicit client demands). Give each an `id` (`req-1`, `req-2`, ...) and record `id` + `text` in `hard_requirements[]`.
- **Softer guidance**: preferences and direction each brief reads its own way.

**Conflict check:** if two hard requirements contradict each other, do not plan. End `HALT: MISSING_INPUT: [client_direction]` with a reason naming both conflicting requirements. No plan, briefs, or assignments are written.

### Step 7: Resolve Reference and Reskin

- `reskin: true` with no reference key: `HALT: MISSING_INPUT: [reference_site_path|reference_url]`
- `reskin: true` with a reference: the reference binds; the manifest `reference_path` carries it
- Reference provided without `reskin: true`: inspiration only; the manifest `reference_path` is `null`
- No reference and no reskin: `reference_path` is `null`

### Step 8: Write the N Variant Briefs

The variant count N is the `variant_count` input, or the manifest default 3 when it is absent. Write exactly N briefs, one per variant, at:

`.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief.md`

**Supplied briefs.** Each file in `supplied_briefs` becomes one variant's spec: write `variant-NN-brief.md` as a provenance header (the source path and the file's sha256) followed by the supplied file's bytes verbatim, followed by a `## Hard requirements` appendix listing each assigned hard requirement id with its verbatim text. The supplied text is never rewritten, reordered, or summarized. The appendix is required because the build worker is isolated to this brief plus tokens and content and never sees the assignments file: without it, hard requirements are worker-invisible and get dropped. The planner still resolves that variant's section order, requirement ids, fonts, and staged assets and records them in the assignments file and manifest; the supplied spec is delivered to its build agent through the single `spec_path` injection like every other unit spec. When `supplied_briefs` has fewer entries than N, the remaining variants get generated briefs; supplied entries take the first variant numbers.

Each generated brief is free Markdown (no fixed headings) covering all of:

- **Structure**: the section order for the page. Each variant gets a different section order, recorded as `section_ids[]` in page order in the assignments file. Name the layouts to avoid.
- **Type**: the type hierarchy and scale approach.
- **Colour**: how brand, neutral, and semantic colors are used.
- **Imagery**: image treatment and placement approach.
- **Motion**: what moves, why it moves, what drives it, and what makes it distinct from the other variants.
- **Fonts**: client families from `primitive.typography.client_fonts.fonts` are fixed. Also list fonts available to the variant: licensed local files already in `asset_paths` and hosted kits whose `access.status` is `granted`. Other roles are left to the variant.
- **Avoids**: a short named-avoid list from the impeccable rules and observed repeats.
- **Hard requirements**: every requirement in `hard_requirements[]`.
- **Industry frame**: the Step 4 frame, restated as it applies to this variant.
- **Research**: the Step 5 findings, when a gap was researched.

Every brief keeps the hard requirements and the avoids, follows the industry frame, and reads the softer direction its own way.

When `landing` is true, each brief also covers the five landing facts (audience, offer, conversion action, approved copy path, form intent) in free prose with no fixed headings. All N variants use the same approved primary copy and CTA wording from `approved_copy_path`; copy is never rewritten per variant. The copy-prep recommended section order may be used for one variant; the other variants commit to different orders.

### Step 9: Self-Check the Briefs

Before writing the assignments, compare the N briefs:

- **Same structure in new words must change.** If two briefs describe the same structure in different words, that is a repeat: rewrite one brief so its structure genuinely differs. Supplied specs are exempt: their text is verbatim operator input and is never rewritten; a repeat involving a supplied spec stays as the operator wrote it.
- **Shared structure required by a hard requirement is allowed.** When a hard requirement forces the same structure across all N variants, sharing it is not a repeat that needs repair. The same applies to conventions the industry frame shares.
- **Supplied conflicts are recorded, not rewritten.** When a supplied brief contradicts a `hard_requirements[]` entry, record it in the assignments file `conflicts[]` (`variant`, `requirement`, `note`) and in the prep log. The plan still writes; the operator sees the conflict report.

Also verify:

- [ ] Each brief covers structure, type, colour, imagery, motion (what moves, why, driver, distinctness), fonts, avoids, hard requirements, and industry frame
- [ ] Landing jobs: each brief covers the five landing facts and all N variants use the same approved primary copy and CTA wording
- [ ] Every declared requirement id appears in every variant's `requirement_ids[]`
- [ ] Each variant's `section_ids[]` is non-empty and in page order

### Step 10: Copy Shared Assets

Create `[output_path]/assets/` and copy into it:

- The client logo (from `brand_assets_path` or the tokens asset reference)
- Client font files

The manifest `asset_paths` lists these copies plus the staged `assets/photos/…` paths from Step 10.5 when `media_path` is present. A copied client font file keeps its path under the tokens `assets_root`, so the variant note can use `assets_root: "assets"` with the same `files[].path`.

Allowed asset types: exactly the keys of `LENS_MOCKUP_CONTENT_TYPES` in `integrations/lens/mockup-types.ts` (Lens revision recorded there), each file at most 25 MiB (26,214,400 bytes).

A client font delivered as `.otf` cannot be used: end `HALT: MISSING_INPUT` naming a `.woff2` or `.ttf` build of that font, with the client as owner.

### Step 10.5: Stage the Photo Pool (when `media_path` present)

Run once before assignments and manifest writes:

```bash
bun .claude/skills/_shared/scripts/mockup-bundle.ts stage --spec-root <repo root> --output-path <output_path>
```

The script stages the declared pool into `<output_path>/assets/photos/` (pool subdirectory shape preserved) and writes `<output_path>/assets/provenance.json` as `{files: [{delivered_path, source_path, derivative_hash, kind}]}`. Provenance also covers every file already under `assets/` when staging runs (the Step 10 logo and font copies, which is why Step 10 precedes this step) as `kind: 'asset'` entries with `source_path` equal to `delivered_path`. It reruns the optimizer itself when the pool result is stale; when the result still is not current, the script fails staging — end `HALT: PHOTO_STAGING_FAILED` and route the job back to photo-intake-optimizer instead of building.

The same call also stages declared video uses (video, poster and caption files under `assets/videos/`) and writes `video_groups[]` into `provenance.json`; staged video `delivered_path`s still join `asset_paths` (video file paths may appear there — they are read-only references, builders never write them).

Read `media/photos/README.md` "Best For" mappings when present; resolve each README basename to its staged `assets/photos/…` path through `provenance.json` (`source_path` basename → `delivered_path`), never through `media_path`.

Every staged `delivered_path` joins each unit's `asset_paths` beside the logo and font copies; `media_context` (assignments block below) carries the staged bundle root plus `provenance_path`.

### Step 11: Write Variant Assignments

Write `_variant-assignments.yaml` to `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/`:

```yaml
meta:
  project: "[project_name]"
  business_type: "[extracted business_type]"
  created: "[YYYY-MM-DD]"
  total_variants: [N]
  count_source: [explicit|default]  # explicit when variant_count was provided, default when it resolved to 3
  landing: [true|false]

client_direction: "[verbatim client direction text]"

hard_requirements:
  - id: "req-1"
    text: "[requirement text]"
  # ... one entry per hard requirement; omit the key when none

industry_frame:
  summary: "[what visitors of this industry expect: tone, key sections, trust and booking patterns, layout types that do not fit]"
  sources:
    - "[URL]"
    # ... one per source

research:  # present only when Step 5 ran
  - finding: "[what was learned]"
    source: "[URL]"

landing:  # present only when meta.landing is true
  audience: "[who the page converts]"
  offer: "[the single offer]"
  conversion_action: "[the one conversion action]"
  approved_copy_path: "[repo-relative path to the approved landing-page.md]"
  form_intent: "[what the form collects and why]"

conflicts:  # present only when a supplied brief contradicts a hard_requirements[] entry
  - variant: variant-NN
    requirement: "req-N"
    note: "[what the supplied brief says vs the requirement]"

media_context:  # present only when media_path is provided and Step 10.5 staged the pool
  media_path: "[output_path]/assets/"  # staged bundle root, not the pool
  provenance_path: "[output_path]/assets/provenance.json"

variants:
  - id: variant-01
    slug: "[kebab-case-name]"
    provenance: supplied  # generated | supplied
    supplied_source:  # required iff provenance is supplied
      path: "[repo-relative path of the supplied brief file]"
      sha256: "[sha256 of that file's bytes]"
    brief_path: ".spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-01-brief.md"
    path: "variant-01-[slug].html"
    section_ids: ["[section id]", "[section id]"]  # page order
    requirement_ids: ["req-1"]  # every declared hard requirement id
  - id: variant-02
    slug: "[kebab-case-name]"
    provenance: generated
    brief_path: ".spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-02-brief.md"
    path: "variant-02-[slug].html"
    section_ids: ["[section id]", "[section id]"]
    requirement_ids: ["req-1"]
  # ... one entry per variant, N total
```

**Landing jobs:** copy the handoff `landing` input into `meta.landing` (`false` when absent). When true, resolve the five landing facts from the approved copy package: `approved_copy_path` is the one repo-relative `landing-page.md` every variant shares; `audience`, `offer`, `conversion_action`, and `form_intent` come from the approved copy and its prep packet (awareness-and-offer mode, section sequence, field mapping). All five values must be non-empty; if any cannot be resolved: `HALT: MISSING_INPUT: [landing.<key>]`. Write the top-level `landing` block only when `meta.landing` is true.

**Immutability:** This file is written once by prep and read-only during build. Build agents must not modify it.

### Step 12: Write Manifest

Write `manifest.yaml` to `output_path` in the manifest contract `batch-lane.ts create` requires:

```yaml
blueprint: [repo-relative blueprint path from handoff.blueprint]
output_dir: [output_path, repo-absolute with a leading /]
skill: design-create-mockup
status: in_progress
units:
  - unit_id: variant-01
    unit_type: variant
    path: variant-01-[slug].html
    spec_path: .spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-01-brief.md
    tokens_path: [design_system_path]/tokens.yaml
    content_files: [repo-relative content files for the pages]
    ia_path: [ia_path or null]
    asset_paths: [copies under output_path/assets/ plus staged assets/photos/… delivered_paths]
    reference_path: [reference path or URL when reskin: true, else null]
    status: pending
  # ... one unit per variant, N total, all 10 keys each
```

`unit_type` must equal `design-variant-batch`'s `batch.units` key: `variant`. `path` is the variant HTML file relative to `output_dir` (`variant-NN-[slug].html`) and is the only key the generator rebases. All other paths are repo-relative. `reference_path` is `null` unless `reskin: true`.

### Step 13: Write Batch Assignments

Stage `_batch-assignments.candidate.yaml` at `output_path` in the standard batch contract format consumed by `design-variant-batch` workers:

```yaml
total_units: [N]
total_batches: [N]
units_per_batch: 1
batches:
  - batch_id: 1
    unit_ids: ["variant-01"]
  - batch_id: 2
    unit_ids: ["variant-02"]
  # ... one batch per variant, N total
```

`unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`. One variant per batch: each variant builds in its own worker.

### Step 13.5: Check Batch Fit

Run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [output_path]/manifest.yaml [output_path]/_batch-assignments.candidate.yaml design-variant-batch --parent [parent-handoff-path]` (check only, writes nothing; pass `--objective`, `--log-dir`, `--id-prefix`, `--round` when the subroutine already knows the create-time values). One-unit batches still run `fit` — a single variant's slot render can exceed the page bound on its own.

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish the assignments by renaming the candidate to `[output_path]/_batch-assignments.yaml`; the published file is final.
- `reason=context-over-limit batch=<id>`: split that batch's variant units into more batches, rewrite `_batch-assignments.candidate.yaml`, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_batch-assignments.yaml` untouched, report to the operator.

### Step 14: Write Execution Log

Write prep execution log to `outputs.log_path` with:
- **Summary:** Business type, variant count, brief slugs
- **Assignments path:** Full path to `_variant-assignments.yaml` (orchestrator reads this to create per-variant handoffs)
- **Industry frame:** Summary and sources
- **Research:** Gap findings and sources, when Step 5 ran
- **Decisions:** Brief differentiation rationale, self-check result, asset copies, reference/reskin resolution

## Output

| File | Location | Description |
|------|----------|-------------|
| `variant-NN-brief.md` | `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/` | One design brief per variant (N total) |
| `_variant-assignments.yaml` | `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/` | Brief assignments for all variants |
| `manifest.yaml` | `output_path` | Unit manifest for `batch-lane.ts create` |
| `_batch-assignments.yaml` | `output_path` | Standard batch contract for `design-variant-batch`, published after the fit check passes |
| `assets/` | `output_path/assets/` | Copied logo and client font files |
| Execution log | `outputs.log_path` | Prep summary with assignments path |

### Prep Handoff Contract

The prep handoff follows the explicit-route contract: `route: variant-planner` selects this subroutine through the skill's `routes:` map, and `outputs` carries `deliverable_dir` plus `log_path`. The removed fields `subroutines` and `outputs.deliverable_path` are blocked — never write them.

```json
{
  "$schema": "handoff-v1",
  "id": "mockup-002-prep",
  "skill": "design-create-mockup",
  "route": "variant-planner",
  "mode": "blueprint",
  "inputs": {
    "pages": ["homepage"],
    "client_direction": "[operator direction or 'explore freely']",
    "variant_count": 3,
    "supplied_briefs": [".spec/workspaces/[workspace]/context/design/[project]/supplied/brief-01.md"],
    "content_path": ".spec/workspaces/[workspace]/deliverables/writing/pages/[project]/",
    "output_path": ".spec/workspaces/[workspace]/deliverables/design/mockups/[project]/",
    "design_system_path": ".spec/workspaces/[workspace]/deliverables/design/systems/[project]/",
    "master_handoff_path": ".spec/orchestrator/handoffs/mockup-002.json"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/",
    "log_path": "/.spec/workspaces/[workspace]/logs/design/design-create-mockup/2026-01-22-mockup-002-prep.md"
  },
  "user_confirmation": {
    "proceed": true
  }
}
```

**Note:** `variant_count` and `supplied_briefs` are optional. Omit both for the default count of 3 generated briefs. `deliverable_dir` is the mockup output directory; the orchestrator reads the assignments path from the execution log to create per-variant handoffs.

## Validation

- [ ] Handoff read and validated (`$schema: handoff-v1`)
- [ ] All required inputs present (design_system_path, pages, content_path, output_path)
- [ ] ALL tokens loaded from tokens.yaml (not a subset)
- [ ] `business_type` extracted from meta
- [ ] `client_direction` present and non-empty ("explore freely" accepted)
- [ ] Hard requirements extracted with ids; conflicting requirements halted naming both
- [ ] Industry frame researched this job with sources recorded
- [ ] Named-gap research recorded under `research[]` when a gap was named
- [ ] N briefs written, N = `variant_count` or the default 3; each generated brief covers structure, type, colour, imagery, motion, fonts, avoids, hard requirements, industry frame
- [ ] Each supplied brief written verbatim after its provenance header with a Hard requirements appendix carrying every assigned requirement text; source path and sha256 recorded
- [ ] Each variant has a different section order; layouts to avoid named
- [ ] Self-check passed (no same-structure-in-new-words repeats among generated briefs; supplied specs exempt; hard-requirement sharing allowed)
- [ ] Supplied-brief conflicts with `hard_requirements[]` recorded in `conflicts[]` and the prep log, never rewritten
- [ ] `meta.count_source` is `explicit` or `default`; every variant carries `provenance`, and supplied variants carry `supplied_source`
- [ ] Logo and client fonts copied to `[output_path]/assets/`; `.otf` halted for a `.woff2`/`.ttf` build
- [ ] `media_path` present: Step 10.5 staging ran, `<output_path>/assets/provenance.json` exists, every `delivered_path` joined `asset_paths`, and `media_context` carries the staged bundle root plus `provenance_path`
- [ ] `reskin: true` without a reference halted; reference without reskin left `reference_path: null`
- [ ] `landing` copied to `meta.landing`; when true, the `landing` block carries all five non-empty keys and one shared repo-relative `approved_copy_path`
- [ ] `_variant-assignments.yaml` written to unit-specs path
- [ ] `manifest.yaml` written with all 10 unit keys and `reference_path` per reskin rule
- [ ] `_batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_batch-assignments.yaml` with `units_per_batch: 1` and N one-unit batches
- [ ] Execution log includes assignments path for orchestrator

## Return

```
DONE
Log: [outputs.log_path]
```
