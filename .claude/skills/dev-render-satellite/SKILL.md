---
name: dev-render-satellite
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Deterministic satellite-network site renderer. Renders site-design packages with upstream persona, sitemap, schema, content markdown and link plan into a static dist per site (zero-JS except one inline menu Escape/focus-leave handler), then runs the per-site audit. Rebuilds already-built pooled sites through their frozen renderer. Records site-render and network-build ledger receipts.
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

Renderer 1.12.0 uses the saved site-design package for every page's chrome and page-kind template. Package markup and CSS own header behaviour and menu layout. The renderer supplies the native `<details class="site-menu">` through `{{{nav}}}` — the ordered `nav_routes` selection in the required `04-content/chrome.json` emitted as nested lists — and an optional `{{{nav_links}}}` beside it emits `nav.site-nav` with one `<details class="site-nav-group">` disclosure per grouped entry plus a script keeping groups exclusive and closing them on Escape or focus leaving. The only other script besides JSON-LD is the menu's: Escape closes the menu and refocuses its toggle, and focus leaving closes it. Opening and toggle-closing work with JS disabled. Only already-built sites pinned below 1.12.0 use frozen pooled chrome and `03-ia/chrome-plan.json`; their `chrome.json` must not carry `nav_routes`.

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
- `07-build/build-record.json` per site. Package sites record `sitePackageHash` as `input_hashes.design` and generate no variant assignment. Frozen pooled rebuilds retain their existing assignment/profile records.
- `07-build/favicon-assignment.json` per site. Package sites record `source: 'package'` and hashes for their mark SVG and its 96px PNG raster at `dist/favicon.png`. Frozen pooled sites retain catalog marks and draw recipes.
- `08-audit/` per site (produced by the audit skill during the run).
- `09-network/` network comparison artifacts and `reports/<network>-render-sites.md`.
- Ledger: `site-render` entry per site, `network-build` entry per run.

## Site Design Package

Renderer 1.12.0 requires `05-design-system/site-design/manifest.json` and its declared chrome, stylesheet, page-kind templates, logo, mark and font files. The package supplies the palette and fonts for every page. Font bytes are sha256-verified, copied to `dist/assets/fonts/`, and emitted with declared weight/style. Licences copy to their package-relative `licence_path` under each output root (`dist/assets/`, `06-images/preview/`, `07-build/preview/`). Each page preloads exactly the faces marked `first_screen`. Photo-gate previews use the package without photos.

The shared [site-design contract](../_shared/libraries/site-design.ts) defines package validation and binding sets. Check a saved package with `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` from the repo root. The renderer keeps head metadata, schema, canonical links, binding expansion and safety checks. It sizes the logo from its viewBox and derives the favicon from the package mark.

New sites use 1.17.2. The renderer resolves every content-weaver JSON-LD $ref marker in 02-schema/schema.json at page-input assembly: fill, remove, or halt SCHEMA_SLOT_UNRESOLVED. It binds the site-owned positions of the stored graph (node @ids, their references, and node/root url values) to the site's current address — the shared site-address lookup's answer, ledger name first then the config override rule — so a ledger rename rebuilds structured data without a replan; disagreeing stored @id origins halt SCHEMA_SITE_ORIGIN_SPLIT, and a recorded-invalid ledger name halts LEDGER_DOMAIN_NAME_INVALID before any site renders. For package local_qa sites it also removes answer `author`, answer `url` and the `answer-author` node from published JSON-LD. A package pinned below 1.12.0 halts `SITE_PACKAGE_VERSION_UNSUPPORTED`; a package-less site at 1.12.0 or newer halts `SITE_PACKAGE_MISSING` in `network-build`. The photo gate does not apply that halt: it completes package-less package-era sites without rendering, writing folders, the request and `photos.json` only. Already-built sites below 1.12.0 rebuild through their frozen bundle, including any legacy `homepage-design/` input. Their pooled data stays frozen rather than being regenerated from source.

## Validation Checklist

- [ ] Every emitted page carries exactly one bg-surface ancestor and one text-role class per text element.
- [ ] Only JSON-LD script tags plus the inline site-menu and site-nav Escape/focus-leave handlers are emitted.
- [ ] Stylesheet and logo assets exist under dist/assets/ with content-hash naming.
- [ ] Package sites generate no pooled assignment, profile, chrome plan or catalog assets.
- [ ] Package font files and licences land in dist/assets/fonts/; preload links match the faces marked first_screen.
- [ ] runPerSite is called unmodified with handoffs compatible with the audit and deploy pipeline.
- [ ] site-render and network-build ledger entries exist with output hashes.
- [ ] Failures write failed ledger entries and exit non-zero.

## Quality Criteria

Good outputs:
- Render is deterministic given identical inputs and renderer version.
- Audit passes without skill edits on the audit side.
- Halts are typed and named (RAW_HTML_IN_PAGE, BODY_H1_PRESENT, SCHEMA_PAYLOAD_MISSING, SCHEMA_SLOT_UNRESOLVED, VARIANT_ASSIGNMENT_INVALID, RENDERER_VERSION_UNAVAILABLE, SATELLITE_BODY_BINDING_STALE; SEMANTIC_CONTRAST only in frozen versions <= 1.11.0). The cross-site text gate runs before any build write and halts NETWORK_TEXT_REPEAT on repeated writer text or word-producing CSS content across compared sites, NETWORK_TEXT_INPUT when a required site source is missing or unreadable. A dilutor-liveness pre-pass probes every target's `04-content/dilutors.json` URLs before the renderer_upgrade intent write and halts DILUTOR_LIVENESS_FAILED or DILUTOR_LIVENESS_UNVERIFIED naming every failing URL with its site; a missing or invalid dilutors.json stops it at once with the audit's own DILUTORS_* code; dev_source skips it. The per-site audit still runs the same check and owns the evidence.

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
