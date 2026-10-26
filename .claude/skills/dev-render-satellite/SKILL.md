---
name: dev-render-satellite
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Deterministic satellite-network site renderer. Converts upstream artifacts (persona, sitemap, schema, content markdown, link plan) into a static dist per site (zero-JS except one inline menu Escape/focus-leave handler), seeds variant assignments, emits tokens and image manifests, then hands off to the unmodified per-site audit. Records site-render and network-build ledger receipts.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: dev
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: network_id
      type: string
      description: "Satellite network id under the satellite-network workspace."
  optional:
    - key: site_ids
      type: array
      description: "Explicit site list; defaults to affectedSites(ledger, config)."
    - key: renderer_upgrade_path
      type: path
      description: "JSON file {to_version, site_ids[]} to pin a renderer upgrade."
    - key: audit_evidence_dir
      type: path
      description: "Directory of recorded audit tool outputs keyed by site id (tests)."
produces:
  - key: site_dist_path
    output_path_pattern: "/seo/satellite-network/[network_id]/[site_id]/07-build/dist"
    format: directory
    description: "Rendered static site tree (zero-JS except one inline menu Escape/focus-leave handler)"
  - key: build_record_path
    output_path_pattern: "/seo/satellite-network/[network_id]/[site_id]/07-build/build-record.json"
    format: json
    description: "Per-site build record with dist tree hash and input hashes"
  - key: network_deploy_readiness_path
    output_path_pattern: "/seo/satellite-network/[network_id]/09-network/network-deploy-readiness.json"
    format: json
    description: "Network comparison readiness artifact"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/run
  photo-gate:
    - phases/photo-gate
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS" --page 10`

# Satellite Renderer

## Purpose

Render each affected satellite site into a semantic-carrier static dist, run the shared per-site audit against it as-is, and leave ledger receipts (site-render per site, network-build for the batch). Site handoff shape stays compatible with the existing audit and deploy pipeline: sitemap.xml, robots.txt, JSON-LD payloads, and link-plan footer links all match what it reads.

Header behaviour and menu come from each site's `03-ia/chrome-plan.json` (`header_behaviour`: pinned | pinned-bar | static, `mobile_menu`: drawer | overlay | sheet), never from variant-assignment.json. Every header variant renders the full section-root nav through one `<details class="site-menu">`: pinned adds a sticky header, pinned-bar a sticky body-level topbar plus a static header nav row, static stays plain. The only script emitted besides JSON-LD is one inline handler that closes the open menu on Escape (refocusing the toggle) and on focus leaving it; opening and toggle-closing are native `<details>`, so pages still work with JS disabled. This pooled chrome applies only to sites pinned to frozen renderers below 1.12.0; 1.12.0 sites take their chrome, header behaviour and menu from the saved site-design package (design.md §site-design package), and network plan no longer writes chrome-plan.json.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/run` | Render all affected sites and audit them end to end. | A network build runs and dist output is needed per site. | no | network_id, optional site_ids, renderer_upgrade_path | dist trees, build records, audit receipts, network-build ledger entry |
| `phases/photo-gate` | Collect operator photos, prepare previews, and write validated photos.json. | The photo gate phase runs before a network build. | no | network_id, optional site_ids, reply, placements, renderer_upgrade_path | drop folders, photo-request.md, previews, per-site photos.json |

When the resolved route carries no entries, use `handoff.objective` and resolved `handoff.inputs.*` to choose the best advertised subroutine, run an ordered set, run the whole-skill/default path, or HALT with `NEEDS_CLARIFICATION`. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run Step 0 and startup validation before dispatch. A resolved route with entries executes exact targets in order, including the length-1 case `subroutines: ["partition/name"]`; never use a singular target field. A resolved route with no entries delegates local planning to this `SKILL.md`; `handoff.mode` does not decide dispatch behavior. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Input

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

Required handoff inputs:
- `network_id`: Satellite network id.

Optional handoff inputs:
- `site_ids`: explicit site list.
- `renderer_upgrade_path`: JSON upgrade pin file.
- `audit_evidence_dir`: recorded tool outputs for test runs.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`.
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: handoff_path`.
3. Validate `$schema` is `handoff-v1`.
4. Extract `handoff.inputs.*`.
5. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`.

### Step 1: Validate Inputs (BLOCKING)

- `network_id` must resolve to a control root with ledger + config.
- Missing inputs halt with `HALT: MISSING_INPUT: [list]`.

### Step 2: Dispatch or Plan

Execute the resolved route's subroutine via its CLI with the resolved inputs: `phases/run` for a build, `phases/photo-gate` for the photo gate.

### Step 3: Run Selected Work

`phases/run` shells the CLI; do not reimplement pipeline steps inline.

### Final Step: Report

The CLI writes the render report under the network artifact root and appends the network-build ledger entry. Report the report path plus per-site audit statuses.

## Output

- `07-build/dist/` per rendered site (HTML, hashed assets, sitemap.xml, robots.txt, 404.html).
- `07-build/build-record.json`, `07-build/variant-assignment.json` per site. The assignment record (schema 1.1.0) carries slots plus the seeded `profile` id drawn from `profiles.json`; 1.0.0 records upgrade in place.
- `07-build/favicon-assignment.json` per site: the site's permanent mark (`<shape>:<accent>:<letter>` from `.claude/shared/favicon-marks/`) plus the full draw recipe. It is authoritative for re-renders; the PNG at `dist/favicon.png` is byte-derivable from it. Marks are unique across the live network and change only via `run-sites.ts --favicon-reassign <site-id>`.
- `08-audit/` per site (produced by the audit skill during the run).
- `09-network/` network comparison artifacts and `reports/<network>-render-sites.md`.
- Ledger: `site-render` entry per site, `network-build` entry per run.

## Homepage Design

A site may carry `05-design-system/homepage-design/`: `manifest.json` (v1), `home.html`, `home.css` and `fonts/`. With the design present and the resolved renderer at 1.11.0 or newer, the homepage renders from the bound design instead of the hero and content modules: `tokens.yaml` serializes the manifest palette, design font files plus licences copy to `dist/assets/fonts/<family>/` (sha256-verified), and `home.<hash>.css` carries the faces, the `--design-font-heading|body` vars and verbatim home.css. A designed site pinned below 1.11.0 halts `DESIGN_VERSION_UNSUPPORTED`; `prepare` (photo-gate preview) ignores the design.

`home.html` bindings are `{{ kind.id }}` with optional inner whitespace: `copy.<sectionId>` and `copy.opening` are an element's sole text child and receive that copy group's rendered markdown (every group bound exactly once); `display.headline` and `display.line.<n>` (1-based) are text positions, with the h1 exactly one element whose sole text child is `{{display.headline}}`; `nav.<id>` is a text label (id = url_path minus `/`, so `/` is `home`); `route.<slug>` and `contact` bind `href` only; `photo.<slot>` binds `src`/`href` and `photo.<slot>.alt` binds `alt` (decorative resolves empty). Design halts precede every write: `DESIGN_MANIFEST_VERSION`, `DESIGN_SCRIPT_FORBIDDEN` (`<script`, `on*` attributes, `javascript:` values), `DESIGN_FONT_MISSING`, and the binding halts `DESIGN_BINDING_UNRESOLVED`, `DESIGN_BINDING_UNBOUND`, `DESIGN_BINDING_INVALID` — each binding halt writes `binding-repair.json` {site, binding, evidence, missing `copy|photo|design`} first.

## Validation Checklist

- [ ] Every emitted page carries exactly one bg-surface ancestor and one text-role class per text element.
- [ ] Only JSON-LD script tags plus the single inline site-menu Escape/focus-leave handler are emitted.
- [ ] Every referenced asset (css, svg) exists under dist/assets/ with content-hash naming.
- [ ] variant-assignment.json is written before dist emission; fixture files are honored verbatim.
- [ ] The recorded profile's woff2 faces land in dist/assets/fonts/ with licenses.json; each page emits exactly one font preload.
- [ ] runPerSite is called unmodified with handoffs compatible with the audit and deploy pipeline.
- [ ] site-render and network-build ledger entries exist with output hashes.
- [ ] Failures write failed ledger entries and exit non-zero.

## Quality Criteria

Good outputs:
- Render is deterministic given identical inputs and renderer version.
- Audit passes without skill edits on the audit side.
- Halts are typed and named (RAW_HTML_IN_PAGE, BODY_H1_PRESENT, SCHEMA_PAYLOAD_MISSING, VARIANT_ASSIGNMENT_INVALID, RENDERER_VERSION_UNAVAILABLE, SATELLITE_BODY_BINDING_STALE; SEMANTIC_CONTRAST only in frozen versions <= 1.11.0).

Bad outputs:
- Silently skipping raw HTML, missing schema payloads, or contrast failures.
- Mutating audit code to fit renderer output.
- Writing renderer state outside the site artifact root.

## Handoff Requirements

Return only:

```text
DONE
Report: <report path>
```
