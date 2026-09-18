# Shared Subroutines

This folder contains reusable subroutine patterns that can be referenced by multiple skills.

## Usage

Skills can reference shared subroutines using the standard dispatcher pattern:

```markdown
When invoking `validation/blocking-input`:
1. Read `/.claude/skills/_shared/subroutines/validation/blocking-input.md`
2. Execute the subroutine process
3. Return to the main skill flow
```

## Available Shared Subroutines

| Subroutine | Description | Used By |
|------------|-------------|---------|
| `validation/blocking-input` | 3-step input validation protocol | All skills |
| `logging/execution-log` | Standard execution log generation | All skills |
| `loading/context-files` | Legacy `context-files` loader (deprecated) | Legacy skills only |
| `loading/kit-quickref` | Default loader for kit-based skills | All skills |
| `prep/unit-spec-generation` | Generate deterministic unit spec YAMLs from input data | Unit-execution skills |
| `prep/manifest-init` | Initialize manifest.yaml with pending units | Unit-execution skills |
| `prep/parse-team-csv` | Parse provider CSV into structured team-data-v1 JSON with location assignments | Development skills |
| `prep/media-asset-preparation` | Copy and organize user photos/brand assets into project `public/` directory before manifest generation | Development skills |
| `batch/batch-writer-base` | Canonical batch-writer template for bounded parallelization — inline execution contract, continue-on-failure, manifest sync | Unit-execution skills |
| `discovery/semantic-search` | General-purpose keyword search for any handoff path | All skills with path-based inputs |
| `forms/formspark` | Wire a form to Formspark (static POST) per the shared provider library and hand the `forms-config-v1` entry to the caller's single-writer finalize step | Development skills |
| `detection/placeholder-scanning` | Detect `<FILL: ...>`, `[TBD]`, `[...]` patterns through the shared prose contract and callable `.mjs` helper | 5+ skills |
| `connectors/context7` | Fetch library docs from context7.com API | Architecture skills, build skills |
| `connectors/gtm-api` | Authenticated GTM API calls (OAuth 2.0) | Analytics config, GTM connector skills |
| `connectors/ga4-admin-api` | Authenticated GA4 Admin API calls (OAuth 2.0) | Analytics config skills |
| `connectors/gsc-api` | Authenticated GSC API calls (OAuth 2.0) | Analytics config skills |
| `connectors/browser-automation` | Browser automation via the `browser-core` checkout adapter (CDP control + synthetic render) | Any skill that needs browser control; `invoke/browser-pack` |
| `invoke/browser-pack` | Invoke a browser pack by id — resolves from the pack registry at `.claude/browser-packs/`, validates caller inputs, expands the flat ops list into `connectors/browser-automation` calls | Any skill that needs a reusable browser workflow |
| `mapping/extension-selection` | Resolve active blueprint extension offers and the shared workspace state write recipe for selection fields | admin-select-blueprint, admin-select-extensions |
| `mapping/goal-to-gtm` | Transform goal definitions into GTM trigger and tag payloads | Analytics config skills |
| `media/resolve-assets` | Resolve user photos to page assignments and produce a media manifest | Development skills |
| `targeted/apply-change` | Focused-change subroutine - apply one bounded edit to the parent skill's artifact class via the canonical shared skeleton | arch-create-ia, arch-create-wireframe, arch-create-analytics-config, design-create-design-system, design-create-components, design-create-compositions, design-create-mockup, write-content, write-draft-landing-copy, dev-build-astro |
| `validation/build-check` | Verify the five landing-page release gates: build success, page render, no 404s, asset loading, redirects | Landing-page validation phases |
| `validation/form-integration` | Validate landing-page form structure, client-side behavior, provider wiring provenance (`forms.yaml`), and — with per-run consent — live delivery evidence | Landing-page validation phases |
| `validation/message-match` | Check keyword message match between campaign ad copy and the landing-page hero | Landing-page validation phases |
| `validation/no-navigation` | Classify landing-page links as CTA-path or navigation leakage | Landing-page validation phases |
| `validation/page-speed` | Measure landing-page performance from a preview, with static-asset fallback | Landing-page validation phases |

**Documentation lookup boundaries:** On-demand `connectors/context7` lookups happen only at three decision boundaries — dependency selection or upgrade, version-sensitive API use, and unsupported or erroring pattern. The skill's `docs:` list preloads once per run, and logs and saved artifacts carry lookup metadata only, never excerpts.

## Composition Partition

`composition/` is the partition for shared artifact-composition procedures such as pitch clip planning. Skill-specific composition subroutines stay under their owning skill until another consumer needs the same procedure.

## Invocation Partition

`invoke/` hosts zero-runtime dispatcher subroutines that resolve a higher-level artifact (by id) and drive it through an existing connector. These subroutines do not own execution state, daemons, or engines — they are adapters from an id-addressable recipe to a connector call sequence.

| Subroutine | What It Resolves | Dispatches Through |
|------------|------------------|---------------------|
| `invoke/browser-pack` | `pack_id` → `.claude/browser-packs/<id>/pack.yaml` | `connectors/browser-automation` |

## Conventions

Convention docs live in `conventions/` and define framework-wide contracts between skills.

| Convention | File | What It Does |
|------------|------|-------------|
| Deliverable Metadata Boundary | `conventions/deliverable-metadata-boundary.md` | `<!-- METADATA -->` delimiter separating renderable content from internal metadata |

Canonical constant values referenced by conventions live in `/_shared/constants/`.

## Schema Contracts

Data schema definitions for handoff artifacts live in `_shared/schemas/`. These define the JSON structure contracts between orchestrator-created artifacts and consuming skills.

| Schema | File | Description |
|--------|------|-------------|
| `forms-config-v1` | `schemas/forms-config.md` | Per-project form declaration file (`forms.yaml`) with provenance from rendered action URLs back to operator intake |
| `media-manifest-v1` | `schemas/media-manifest.md` | Photo-to-page mapping manifest with semantic safety fields (`needs_photography`, `confidence`) and cross-reference validation |
| `team-data-v1` | `schemas/team-data.md` | Structured provider data with location assignments |

## Creating New Shared Subroutines

1. Create file: `_shared/subroutines/[partition]/[name].md`
2. Update this README with the new subroutine
3. Reference from skills using the dispatcher pattern

**Note:** Subroutine IDs are exactly two segments: `<partition>/<name>` (e.g., `validation/blocking-input`).

## Difference from Skill-Specific Subroutines

- **Shared subroutines** are in `_shared/subroutines/` and can be used by any skill
- **Skill-specific subroutines** are in `[skill]/subroutines/` and are only for that skill

When a pattern appears in 3+ skills, consider extracting it to a shared subroutine.
