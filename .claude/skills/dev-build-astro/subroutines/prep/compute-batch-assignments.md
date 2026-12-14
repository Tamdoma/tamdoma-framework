---
name: prep/compute-batch-assignments
parent_skill: dev-build-astro
version: "1.1.1"
description: |
  Generates _batch-assignments.yaml for the page assembly phase.
  Reads the page manifest, verifies all components exist (phase gate),
  and partitions pages into batches for parallel processing.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root directory"
  optional:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory"
outputs:
  - key: batch_assignments_path
    type: path
    description: "Path to the published _batch-assignments.yaml file in the unit-specs lane: /.spec/workspaces/[workspace]/context/development/[project]/unit-specs/_batch-assignments.yaml"
---

# Compute Batch Assignments

## Purpose

Generates `_batch-assignments.yaml` that partitions pages into batches for the parallel page-assembly phase. Enforces the phase gate: all Astro components must exist before page assembly can begin.

## Precondition

All sequential phases must be complete:
- `phases/environment-check`
- `phases/mockup-analysis` or `phases/component-library-analysis`
- `phases/content-extraction`
- `phases/component-build`

## Process

### Step 1: Verify Component Phase Gate

```
components = Glob("src/components/**/*.astro", output_path)
IF components.length === 0:
  HALT: PHASE_GATE_FAILED — No Astro components found. component-build must complete first.
```

### Step 2: Collect Pages to Assemble

Run the family-membership resolver before enumerating pages:

```
bun .claude/skills/_shared/scripts/family-membership.ts check \
  --compositions <composition_maps_path> \
  --writer-manifest <writer manifest.yaml> \
  --secondary <unit-id list file>
```

Inputs: `--compositions` is `composition_maps_path`; `--writer-manifest` is the writer `manifest.yaml` whose `units[]` array is the census; `--secondary` lists unit IDs from the page-planner plan YAML `secondary_pages.pages`. Exit 0 prints `{families, custom, secondary}`; exit 1 prints named errors routed to their producers — HALT and report, never assemble on a partial assignment. This check reruns on the consumed revision before extraction dispatch so a stale or partial assignment never carries into assembly. Writer `page_type`, IA `pageType`, folder names, and data files never decide membership.

Emit one unit per page unit the assembly writes, not per page it emits:

- Each CUSTOM and SECONDARY page keeps its own unit, unchanged.
- Each family in the resolver's `families` map emits exactly one unit, however many members the family holds:
  - `unit_id: family:<key>` — the `family:` prefix keeps the unit distinct from a custom hub page whose slug equals the family key.
  - `unit_type: page`.
  - `path`: the family's root rest route file `src/pages/[...<param>].astro`, one family per route file, `<param>` per `../phases/page-assembly.md` Named Template Types step 2.
  - `spec_path`: the family's template composition `[composition_maps_path]/templates/<key>.json`.
  - `composition_path`: the same template composition path, and `data_files`: every resolved member's derived data file `src/data/<family>/<member>.json` — the fields the assembly worker reads members from.

Member pages never appear as units: one route file is one unit's `path`, and two rows on one path collide at dispatch.

Read the composition maps directory or content manifest to get the list of pages that need assembly, joined to the resolved sets by `unit_id`. Keep each page's existing `page_id` and `pageType` as pass-through attributes; page identity is owned here, not by the handoff resolver.

### Step 2.1: Attach Page-Assembly Fidelity Sources

When the incoming page-assembly handoff has a `canonical` `fidelity_sources` entry, carry it to the HOME page row. Do not re-derive the HOME source here.

For CUSTOM pages, check only definitive page-mockup artifacts in:

```
/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/
```

A CUSTOM page has a definitive page-mockup artifact only when exactly one explicit artifact path for that `page_id` exists, either from page-mockup assignment metadata or `[page_id].html` in the page-mockups directory. Attach that artifact as:

```yaml
path: "/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/[page_id].html"
authority: canonical
surface: page
page_id: "[page_id]"
```

Attach the entry as a `fidelity_source` key on that page's unit row (per-unit key, passed through to `work.items`). Do not attach `fidelity_source` for template pages, SECONDARY pages, or CUSTOM pages with no definitive page-mockup artifact.

HALT conditions:
- `HALT: PAGE_ASSEMBLY_FIDELITY_UNMAPPED_HOME` when the HOME handoff-level entry exists but no HOME row can receive it.
- `HALT: PAGE_ASSEMBLY_FIDELITY_CUSTOM_UNREACHED` when a CUSTOM page has a definitive page-mockup artifact but no unambiguous canonical entry reaches its row.
- `HALT: PAGE_ASSEMBLY_FIDELITY_DUPLICATE_CANONICAL` when more than one canonical entry maps to the same `page_id` and `surface`.

### Step 2.2: Write Route Schema Facts

When the running handoff binds `schema_recommendations_path`, assemble `facts.json` and run the schema-facts injector, writing its output to the project's schema-facts file. Facts never travel on unit rows or batch handoffs: the pages themselves import the file at build time and emit their own route's graph (the consumption contract in `libraries/schema-graph-rendering.md`).

Assemble `facts.json`:

| `facts.json` key | Source |
|---|---|
| `tokens["site-url"]` | The canonical site URL: `site` in `[output_path]/astro.config.mjs`. |
| `tokens["<business-name>", ...]` | Business fields from the canonical business/site data the shared-data prepass wrote under `[output_path]/src/data/` (the token-source table in `libraries/schema-graph-rendering.md` maps token names to these fields). |
| `routes["<route>"]` | Per-route token values from page-data files already present under `[output_path]/src/data/`; an empty object when globals cover the route. Every route the plan binds needs a `routes` entry. |

Run:

```
bun .claude/skills/_shared/scripts/inject-schema-facts.ts [schema_recommendations_path] [facts.json]
```

The injector prints `{ "<route>": schema_facts }` for every planned route. Write that object verbatim to `[output_path]/src/data/shared/schema-facts.json` — for an offer run, `[output_path]/src/offers/<slug>/data/schema-facts.json` — creating parent directories as needed. The file is a build input, so a prep rerun is its only refresh path: when facts change, prep writes the file again and the pages rebuild from it. Nothing in this subroutine or in `batch-lane.ts` copies facts onto units, manifests or handoffs.

HALT conditions:
- `HALT: SCHEMA_FACTS_MISSING:<route-or-unit>` when the plan binds a route that no emitted page covers — covered means a CUSTOM or SECONDARY unit's projected route or any member route of a family unit — or a bound route gets no facts entry in the injector output. The status-page routes the finalize generator emits for the run's `form-keys.yaml` rows have no page unit and are named in the log instead of halting: `/404` always; when rows exist, `/form-error`, `/thank-you` for each owner `site` row, and `/<slug>/thank-you` for each owner `offer/<slug>` row, as `generate-status-pages.mjs` `pagePathOf`/`targets` derive them from the row owner (finalize Step 8's `--schema-facts` inlines their graphs, `../finalize/page-assembly-finalize.md`; `schema-conformance` checks planned routes, noindex included). Any other planned route with no unit still halts — including `/thank-you` on a map whose rows are all owner `offer/<slug>`.
- The injector's stderr codes are HALT names verbatim: `SCHEMA_PLAN_*` failures mean the bound `schema-recommendations.md` carries no readable machine plan; `SCHEMA_FACTS_MISSING:<route>` means the plan binds a route with no `facts.json` routes entry.

### Step 3: Partition into Batches

Partition the manifest units from Step 2 using `units_per_agent_per_round` from skill frontmatter (default: 8). Each family consumes one slot. Set `page_count` to the number of `unit_ids` in the batch.

```yaml
batches:
  - batch_id: 1
    unit_ids: [homepage, about, contact]
    page_ids: [homepage, about, contact]
    units:
      - unit_id: homepage
        fidelity_source:
          path: "/.spec/workspaces/website/deliverables/design/mockups/acme-site/variant-01-clean.html"
          authority: canonical
          surface: page
          page_id: homepage
      - unit_id: about
        fidelity_source:
          path: "/.spec/workspaces/website/deliverables/design/page-mockups/acme-site/about.html"
          authority: canonical
          surface: page
          page_id: about
    page_count: 3
  - batch_id: 2
    unit_ids: [family:services]
    page_ids: [plumbing, drain-cleaning]
    page_count: 1
```

`unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`; `page_ids` stays as human-readable context.

### Step 4: Stage _batch-assignments.candidate.yaml

Stage the candidate beside the canonical `unit-specs` lane path:

```
/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/_batch-assignments.candidate.yaml
```

Set `batch_assignments_path` to the canonical `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/_batch-assignments.yaml`, which matches the `unit-specs/_batch-assignments.yaml` pattern in `validate-spec-path.ts`; the candidate sits beside it until the Step 4.6 fit check publishes it.

### Step 4.4: Join Form Keys onto Manifest Units

When `prep/forms-provision` published `form-keys.yaml` (`form-keys-v1`) in the unit-specs lane (`/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/form-keys.yaml`), read it before writing the manifest. If the file is absent, skip this step entirely — the build renders no provisioned forms. A present file whose `forms` is `[]` (`forms: []`) means zero forms: read it and continue normally; no unit is stamped. The absent case stays the skip.

Stamp each manifest unit whose `route` matches a form's `routes[]` entry with `form_keys: [<map row verbatim minus routes>]`, where each row is the `form-keys-v1` entry's `{key, owner, form_id, botpoison_public_key, file_upload_field?}` — `routes` stays in the map and is not carried to the unit, and `file_upload_field` is optional, carried verbatim only when the map row declares it. A unit's route is its manifest route (the `src/pages/` path projected to a URL route); a family unit is stamped with every form-keys row whose `routes[]` meet any member route of its family — formspark tolerates duplicate registration across member pages, and the worker needs no per-member splitting. One route may carry several form entries.

Re-enumerate the composition maps' form-bearing sections (the same inventory rule `prep/forms-provision` used — a section whose `binding.props` carries a bound `action` plus its submit prop, alternate-provider forms excluded). Any such form-bearing route with no matching `form-keys.yaml` entry halts:

```
HALT: FORMSPARK_KEY_MISSING:<route>
```

— the map is stale or incomplete; rerun `prep/forms-provision` before dispatching batches.

`batch-lane.ts create`/`fit` carry `units[]` rows verbatim into `work.items` (`batchItems` spreads each unit and drops only `status`). The batch worker resolves the key and provider fields from its unit's stamped `form_keys` row. Prep has already verified readiness.

### Step 4.5: Write Manifest

Write `manifest.yaml` to `output_path` in the manifest contract `batch-lane.ts create` requires:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: dev-build-astro
status: in_progress
units:
  - unit_id: homepage
    unit_type: page
    path: src/pages/index.astro
    status: pending
  - unit_id: about
    unit_type: page
    path: src/pages/about.astro
    status: pending
    form_keys:           # per Step 4.4, only on form-bearing units
      - key: site/contact
        owner: site
        form_id: "<provisioned form id>"
        botpoison_public_key: "<receipt public key>"
        file_upload_field: "<name>"  # optional, only when the map row declares it
  - unit_id: family:services
    unit_type: page
    path: src/pages/[...services].astro
    status: pending
    spec_path: [composition_maps_path]/templates/services.json
    composition_path: [composition_maps_path]/templates/services.json
    data_files:
      - src/data/services/plumbing.json
      - src/data/services/drain-cleaning.json
    form_keys:           # every form-keys.yaml row meeting any member route, minus routes
      - key: site/service-inquiry
        owner: site
        form_id: "<provisioned form id>"
        botpoison_public_key: "<receipt public key>"
  # ... one unit per custom or secondary page, one unit per family
```

No unit ever carries `schema_facts` and the manifest carries no `schema_unit_ids`: schema facts live only in the facts file Step 2.2 writes.

`batch-lane.ts create` takes mode, blueprint and phase from the parent phase handoff (the `--parent` above), not from the manifest; keep copying `blueprint` from the running handoff's `blueprint` field for the manifest record. `unit_type` must equal `dev-assemble-batch`'s `batch.units` key: `page`. `path` is the unit's assembled page file relative to `output_path`.

When the phase resolved lookup subjects, prep writes `subject_identity` top-level in the manifest (one entry per subject: `name`, `resolution: installed|planned`, `version` or `api_revision`, `links`, `unavailable`); `batch-lane.ts create` carries it into every emitted handoff verbatim.

When `handoff.inputs.schema_recommendations_path` is present (the blueprint binds it in the phase inputs), prep copies it to a top-level `schema_recommendations_path` key in the manifest; `batch-lane.ts create` and `repair` carry it into every emitted handoff's `inputs`, which is the binding signal the branch contract in `schema-graph-rendering.md` reads.

### Step 4.6: Check Batch Fit

Run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [output_path]/manifest.yaml [candidate_assignments_path] dev-assemble-batch --parent [parent-handoff-path]` (check only, writes nothing; pass `--objective`, `--log-dir`, `--id-prefix`, `--round` when the subroutine already knows the create-time values).

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish the assignments by renaming `_batch-assignments.candidate.yaml` to `[batch_assignments_path]`; the published file is final.
- `reason=context-over-limit batch=<id>`: split that batch's page units into more batches, rewrite `_batch-assignments.candidate.yaml`, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_batch-assignments.yaml` untouched, report to the operator.

### Step 5: Return

```
DONE
Log: [log_path]
Batch assignments: [batch_assignments_path]
Total batches: [N]
```

## Validation

- [ ] All components exist (phase gate passed)
- [ ] `_batch-assignments.candidate.yaml` staged beside and published to `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/_batch-assignments.yaml` with `unit_ids` on every batch
- [ ] `manifest.yaml` written with top-level `blueprint:` and `units:` carrying `unit_id`/`unit_type: page`/`path`/`status`
- [ ] `_batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_batch-assignments.yaml`
- [ ] `family-membership.ts check` ran before page enumeration (exit 0, or named errors reported to producers); rerun on the consumed revision before extraction dispatch
- [ ] Every page in manifest has a batch assignment
- [ ] No page appears in more than one batch
- [ ] `form-keys.yaml` present → every form-bearing route's unit stamped with `form_keys` (map row minus `routes`), family units stamped from any member route; an unstamped form-bearing route halted `FORMSPARK_KEY_MISSING:<route>`
- [ ] HOME canonical fidelity source, when present, is mapped to the HOME unit row
- [ ] `schema_recommendations_path` bound → injector ran, its output written verbatim to `src/data/shared/schema-facts.json` (offer runs: `src/offers/<slug>/data/schema-facts.json`), and every planned route is covered by a unit or member (`SCHEMA_FACTS_MISSING` halts dispatch)
- [ ] CUSTOM page-mockup artifacts map only to the matching `page_id` unit
- [ ] Template and SECONDARY pages do not receive `fidelity_source`
