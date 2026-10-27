# Leaf review B

Draft root below: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3f0be631-5d3d-4303-b3ed-500f6111e5d7/scratchpad/handoff/lens-gallery-restyle/`. All evidence read or inspected 2026-10-26.

## R1: the designs narrow the operator's no-testing lock

**Evidence:** Both leaf `design.md` files, `## Binding decisions, verbatim`, quote “let's not do any testing” but then require deterministic own tests, red/green demonstrations and suite execution. The instruction does not limit the prohibition to live or model calls. `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, `### Standing design lines`, supplies the default proof rules, which cannot override the explicit operator instruction.

**Exact change:** In each design, replace the paragraph beginning `Standing design:` with:

> Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. The operator's explicit no-testing instruction overrides its test-execution requirements for this work. Run no automated tests, contract-check commands or live Lens calls. The done-criteria describe the required product behavior. Report verification by code and contract inspection, with runtime behavior untested. The operator will test live after merge and seed failures.

## R2: the proposed gallery-only rule can exclude reviewed dependencies and break retries

**Evidence:** `gallery-restyle-route/design.md`, `## Leaf architecture` → `Open for the plan`, identifies gallery-only assets as “the old `index.html`'s non-HTML local refs.” That also includes assets shared with a reviewed page. In `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`, the round-1 file loop checks `expected.get(file.path)` first and grants the gallery exemption only when the asset has no reviewed-summary entry. The draft omits that distinction. Its index-based classification also changes after in-place replacement: an old logo removed before an interrupted manifest write is still listed in `publish.json` but is no longer referenced by the new index. Requiring it on retry contradicts C2's convergence guarantee in `issues/chart/lens-gallery-restyle/forks/gallery-brand.md`, `## Taken`, decision 3.

**Exact change:** Replace that first `Open for the plan` bullet with:

> Reviewed paths are all published HTML paths except `index.html`, plus their transitive local dependency closure, derived from files verified against the round's recorded hashes. A dependency shared with the gallery remains reviewed. Gallery-only paths are recorded published paths outside that reviewed set, excluding `index.html`. Do not classify them from the mutable gallery index. This classification remains valid after index replacement or removal of an obsolete gallery asset. New gallery assets must not overwrite reviewed paths with different bytes.

## R3: restyle consumes unpublished sibling changes without a dependency

**Evidence:** `gallery-restyle-route/design.md`, `## Binding decisions, verbatim`, explicitly adds no presentation validation and relies on the generator's strictness owned by `gallery-brand-required`. Its `## Leaf architecture` also requires the font gate to check the gallery. Both changes are delivered only by `gallery-brand-required/design.md`, `## Leaf architecture`; today's generator accepts partial presentations and today's gate excludes `index.html`. Yet `gallery-restyle-route/state.yaml` says `blocked-by: []`. The strict preconditions binding restyle in the fork's `## Taken`, decision 2, therefore need not exist on this leaf's base. `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, `## Leaf files` and `## Preflight and validation`, require named necessary dependencies and a statement of the producer output consumed.

**Exact changes:** In `gallery-restyle-route/state.yaml`, replace `blocked-by: []` with:

```yaml
blocked-by:
  - gallery-brand-required
```

Append to `gallery-restyle-route/brief.md`, `## What`:

> This leaf depends on `gallery-brand-required` and consumes its generator that refuses incomplete presentations and its font-delivery gate covering `index.html`.

In `gallery-restyle-route/design.md`, replace the owned-generator bullet's final sentence with:

> `gallery-brand-required` owns the token and default changes in this file and merges first. This leaf consumes that strict generator and the gallery-aware font gate through its declared dependency.
