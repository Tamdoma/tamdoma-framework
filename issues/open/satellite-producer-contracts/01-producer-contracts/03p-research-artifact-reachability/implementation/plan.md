# Implementation Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md`
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/03p-research-artifact-reachability/`

## Inherited Intent Snapshot

- Requested change: The content-writing skill's prep-scope allowed-subroutine set omits the sole producer of the domain-research artifact, so prep-scope runs emit null research on every spec, report success at advisory severity, and ship factless guide pages.
- Execution outcome sought: A prep dispatch that cannot reach the research artifact is refused by name before any unit spec is written, and the whole-project null-research state becomes unreachable rather than merely reported.
- Why this implementation matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints` below
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Decision trigger: Whether the producer becomes reachable from prep scope, or the always-produced invariant is withdrawn; and what a waiver looks like.
- Execution trigger: This combined synthesis is the plan of record; execution begins at `I-ready`.

## Scope

Four surfaces, all inside `.claude/`:

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — the consumer's input manifest and its Step 2.6 read, plus the Step 6.5 depth scan.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` — the producer, which currently carries no frontmatter at all.
- `.claude/workflow/orchestrator/parallel.md` — the canonical prep handoff that omits the artifact path.
- `.claude/skills/write-content/SKILL.md` (Step 0.7 prose only), `.claude/docs/reference-index.md`, `.claude/hooks/tests/`, `package.json`.

## Non-Goals

The brief's deliverable 3 (a waiver form) is withdrawn by D4. The brief's deliverable 1 wording ("wired in `.claude/skills/write-content/SKILL.md`") is superseded by D1 and D2: the routing table named there is not the surface that governs this, and the real edit is the consumer's own manifest.

## Inputs Reviewed

`planning/plan.md`, `planning/a.md` (claims `a-C1`..`a-C7` plus its round-1 addendum), `planning/b.md` (claims `b-C1`..`b-C8` plus its round-1 addendum), `planning/alignment.yaml` (11 rows, 3 conflicts, 8 unmatched, escalation `none`), and the live surfaces in `## Grounding Anchors`.

## Decisions

No decision-table row was agreed by the alignment matcher; every decision below the merge is a judge ruling.

**D1 — The producer stays a Step 0.7 startup step; `unit_execution.allowed_prep` is not edited.** `isAllowedPrepSubroutine` returns `false` for any subroutine id that does not start with `prep/` before it ever reads `allowed_prep` (`.claude/hooks/validation/validate-parallel-execution.ts:isAllowedPrepSubroutine`), so adding `research/page-section-intelligence` to that list changes no dispatch outcome. Evidence: `a-C1`, `a-C2`; `b-C2` amended by slot B's own round-1 response. Losing option: `b-C2` as originally written — add the id to the allowlist. Consequence: the leaf's problem is not reachability, and `SKILL.md`'s `unit_execution` block is not touched, which also keeps this leaf clear of `style-enforcement-asymmetry`'s file set.

**D2 — The blanket-null state is made unreachable by promoting `content_research_path` to a required input on the consumer's own frontmatter, refused before dispatch by `validate-handoff-schema`.** Both positions' proposed mechanisms were wrong in placement and this ruling replaces both. `resolveEffectiveInputManifest` uses the *subroutine's* manifest whenever `handoff.subroutines` is non-empty, falling back to the skill manifest only when the subroutine declares none (`.claude/hooks/validation/validate-handoff-schema.ts:resolveEffectiveInputManifest`). `prep/extract-unit-specs` declares its own, so the skill-level `inputs.variants` mechanism in `a-C4` would never be consulted for a prep handoff — verified by resolving the effective manifest for a live prep handoff, which returns the subroutine's six required keys and empty `variants`. The plain `required` block is therefore both the correct surface and the smaller change. Losing options: `a-C4`'s skill-level variant entry (never evaluated on this path) and `b-C4`'s post-assembly aggregate guard (prose an LLM executes, firing after a whole project is already assembled — the observed symptom's own timing). Consequence: one moved manifest entry produces `Missing required input: content_research_path` on a prep handoff that omits it, proven live.

**D3 — The always-produced invariant is kept and made machine-readable.** `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Degraded-Mode Fallback` states the artifact is always produced and its `## Output` block defines `research_status: complete | degraded | domain_only`, so degraded research is a schema-shaped artifact and a required input stays satisfiable in degraded mode. The file opens at `# Subroutine:` with no frontmatter, so nothing machine-readable asserts any of it. Evidence: `a-C7`, `b-C3`. Losing option: withdrawing the invariant. Consequence: the producer gains standard subroutine frontmatter including `outputs_written`, per `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`.

**D4 — No waiver is added.** `decline_new_stores` is operator-locked in `planning/plan.md` `## Addendum Log`, and `content_research_waiver` with `reason` and `decided_by` (`b-C5`) is a new operator-facing store. The escape it would buy already exists: a project that cannot research emits `research_status: domain_only`, which the producer guarantees and which satisfies a required path input. What a waiver would uniquely permit is proceeding with no artifact at all, which is the exact state this leaf exists to make unreachable. Losing option: `b-C5`. Consequence: the brief's deliverable 3 and its acceptance clause are withdrawn, and the brief's "unless a waiver is present and logged at warning or above" is replaced by "there is no permitted blanket-null state".

**D5 — `content_research` is removed from the Step 6.5 incident set rather than having its severity raised.** The incident set covers only `product-page`, `category-page`, `buying-guide`, `comparison-page`, `solution-page`, and `industry-page` (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5`). A local-business project writes `service-page`, `location-page`, `core-*`, and `legal-page` units, so the observed symptom's own project class emits no row at any severity — raising the floor would change nothing there. The same section classifies `null` as "no data source available", which cannot distinguish an unrouted input from an absent source. Evidence: `a-C5`; adopted by slot B's round-1 response to `a-F3`. Losing option: the brief's W3 severity raise. Consequence: once D2 lands the field cannot be null, and the value-derived signal that stood in for a routing contract is retired.

**D6 — The Step 0.7 consumer sentence is corrected; the unit-writer hop stays out of scope.** `.claude/skills/write-content/SKILL.md:Step 0.7` claims `_content-research.yaml` is "consumed by unit writers as optional context"; the only reader is `prep/extract-unit-specs` at Step 2.6, which projects it into a spec block no unit writer reads. Evidence: `a-C6`, adopted by slot B at row A5. Consequence: one sentence changes. Wiring sixteen unit subroutines to read `inputs.content_research` is a separate contract change and is fenced in `## Constraints`.

**D7 — Per-page and mixed nulls keep their current behavior.** Evidence: `b-C6`, adopted at row A8. Consequence: `content_research` stays a nullable spec field, and the non-`content_research` depth rows in Step 6.5 keep reporting unchanged. No unit-writer contract surface changes.

**D8 — The producer and its artifact are indexed in the existing reference index only.** `.claude/docs/reference-index.md` `## Skills` carries a row for the extractor and none for the producer or `_content-research.yaml`. Evidence: `a-C7`, `b-C7`, adopted at row A9. Consequence: rows are added in the section's existing alphabetical order and column shape; no new documentation surface is created.

**D9 — Proof is one authored test plus the repository's own gates.** `bun run framework:verify` exists (`package.json`) but chains roughly eighty suites; it is the merge gate. The per-edit gates are `bun run hooks:verify` (which chains `test:handoff-fixtures` and, after P1, the new routing test), `bun run skills:scan`, and `bun run docs:audit-drift`. Evidence: `b-C8`, adopted at row A10 with this narrowing. Consequence: the scenario list in `b-C8` is honored, with waiver scenarios dropped under D4.

**D10 — The `wireframes_path` gap in the canonical prep handoff is recorded, not fixed here.** `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff` omits `wireframes_path`, which the consumer's frontmatter declares required and Step 2.6 HALTs on. Same routing-omission shape as this leaf, different key. Evidence: `planning/a.md` `## Outside Frame`, ruled `out-of-scope` by slot B at row A6. Consequence: P1 adds `content_research_path` to that example; the `wireframes_path` omission is left in place and named in `## Risks And Open Questions`.

**D11 — `outputs_written` on the producer does not satisfy the D2 gate, and the orchestrator handoff supplies the path explicitly.** Cross-row interaction discovered while ruling D2 and D3 together: `resolveInPhaseInputProvenance` can satisfy a required path input from an earlier subroutine's declared outputs only for subroutines listed in `handoff.subroutines` (`.claude/hooks/validation/validate-handoff-schema.ts:resolveInPhaseInputProvenance`). Under D1 the producer is a Step 0.x startup step and is never a dispatch entry, so no provenance applies. Both `a-C7` and slot B's row-A4 response implied a provenance benefit that does not exist on this path. Consequence: `content_research_path` is written into the canonical prep handoff `inputs` block by the orchestrator, resolved from `output_path`, and the D3 declaration stands on its own merits — the machine-readable form of the invariant and the index's basis — not as a gate shortcut.

## Ground First

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` (why the subroutine manifest wins), `resolveInPhaseInputProvenance` (why D11 holds), and the `Missing required input:` message at the `activeRequiredPathInputs` site. Snapshot-relative; live reality wins.
- [ ] `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — frontmatter `inputs.required` / `inputs.optional`, Step 2.6, Step 6.5.
- [ ] `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` — the file has no frontmatter; note where `# Subroutine:` starts.
- [ ] `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` — a working instance of the frontmatter shape to copy.
- [ ] `.claude/hooks/tests/test-handoff-fixtures.ts` — the harness idiom (`test`, `finish`, `assert`) and the `--preload` sandbox invocation.

## Execution Packets

### Packet P1 — Require and route `content_research_path`
grade: code — config-key plumbing on the handoff input manifest, which every prep dispatch is validated against.
Basis: D1, D2, D4, D7, D9, D10, D11
acceptance: machine-covered

#### Context

The consumer declares `content_research_path` optional and the canonical prep handoff never passes it, so a prep run reaches spec extraction with no research artifact and no complaint. Moving the key into the consumer's required block turns that into a named refusal before any spec is written. Verified live: with the key moved, a prep handoff omitting it produces exactly one `Missing required input: content_research_path` error and one carrying it produces none.

#### Ground first

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`; confirm the subroutine manifest still wins over the skill manifest for a non-empty `subroutines` array.
- [ ] `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — the frontmatter `inputs` block and Step 2.6's existing `MISSING_INPUT: wireframes_path` HALT sentence.
- [ ] `.claude/workflow/orchestrator/parallel.md` — the `#### Prep Phase Handoff` JSON block.
- [ ] `.claude/hooks/tests/test-handoff-fixtures.ts` — the harness import idiom and the `bun --preload` invocation shape.

#### Checklist

- [ ] In `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, delete the `content_research_path` entry from frontmatter `inputs.optional`. Before: `    - key: content_research_path` / `      type: path` / `      description: "Path to _content-research.yaml (consensus topics, recommended structure per page type)"` under `optional:`. After: absent from `optional:`.
- [ ] In the same file, insert the key into frontmatter `inputs.required` immediately before the `wireframes_path` entry, preserving the block's two-space list indentation. After shape: `    - key: content_research_path` / `      type: path` / `      description: "Path to _content-research.yaml produced by research/page-section-intelligence at Step 0.7"`.
- [ ] In `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2.6, replace `Also read \`content_research_path\` if provided — content research informs topic depth and coverage within sections, NOT section naming:` with an unconditional read plus a HALT modeled verbatim on the `wireframes_path` sentence in the same section: read `content_research_path`; if absent, **HALT** with `MISSING_INPUT: content_research_path`, naming `_content-research.yaml` and its producer `research/page-section-intelligence`. Keep the "informs topic depth and coverage, NOT section naming" clause unchanged.
- [ ] In `.claude/workflow/orchestrator/parallel.md`, add `"content_research_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/_content-research.yaml"` to the `inputs` object of the `#### Prep Phase Handoff` JSON block, after `meta_mapping_path`. Add one sentence below the block stating the path is the `output_path` directory plus `_content-research.yaml`, written by Step 0.7 before this handoff is issued.
- [ ] Create `.claude/hooks/tests/test-content-research-routing.ts` with the verbatim source in `#### Acceptance` below.
- [ ] In `package.json`, add `"test:content-research-routing": "bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-content-research-routing.ts"` to `scripts`, placed in the existing `test:` ordering.
- [ ] In `package.json`, append ` && bun run test:content-research-routing` to the `hooks:verify:core` chain, after `bun run test:handoff-fixtures`.

#### Constraints

- Do not edit `.claude/skills/write-content/SKILL.md` `unit_execution` or its `inputs.variants` block (D1, D2).
- Do not add `wireframes_path` to the prep handoff example (D10).
- Do not touch `.claude/hooks/validation/validate-parallel-execution.ts` — three other `unit_execution.batching` skills depend on its partition guard.
- Leave `content_research` nullable in the generated unit-spec template (D7).

#### Acceptance

`Synthesis probe` (run before implementation; the second and third assertions pass, the first fails red until the manifest edit lands):
`bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-content-research-routing.ts`

`Gate` (run after implementation; refuses on test-source drift, then runs):
`git diff --exit-code -- .claude/hooks/tests/test-content-research-routing.ts && bun run test:content-research-routing && bun run hooks:verify`

Verbatim source for `.claude/hooks/tests/test-content-research-routing.ts`:

```ts
#!/usr/bin/env bun

import { validateHandoffSchema } from '../validation/validate-handoff-schema';
import { assert } from './harness/asserts';
import { finish, test } from './harness/test-harness';

// Environment-independent probe: this file asserts only on the missing-required-input verdict for
// `content_research_path`. Envelope and path-existence errors depend on the sandbox, not on the
// routing contract under test, so they are neither asserted nor required to be absent.
const MISSING_RESEARCH_PATH = 'Missing required input: content_research_path';

function prepHandoff(extra: Record<string, string>): unknown {
  return {
    $schema: 'handoff-v1',
    id: '2026-01-27T10-00-00Z__content-prep',
    mode: 'blueprint',
    objective: 'Generate writer unit specs for the content phase',
    skill: 'write-content',
    subroutines: ['prep/extract-unit-specs'],
    blueprint: 'local-business-website',
    phase: 'content',
    inputs: {
      ia_path: '/.spec/workspaces/w/deliverables/architecture/ia/project.md',
      business_data_path: '/.spec/shared/business/',
      spec_output_path: '/.spec/workspaces/w/context/writing/project/unit-specs/',
      output_path: '/.spec/workspaces/w/deliverables/writing/pages/',
      meta_mapping_path: '/.spec/seo/deliverables/meta-mapping.md',
      wireframes_path: '/.spec/workspaces/w/deliverables/architecture/wireframes/',
      ...extra
    },
    outputs: {
      deliverable_dir: '/.spec/workspaces/w/context/writing/project/unit-specs/',
      log_path: '/.spec/workspaces/w/logs/writing/write-content/2026-01-27-prep.md'
    }
  };
}

function researchPathErrors(extra: Record<string, string>): string[] {
  return validateHandoffSchema(prepHandoff(extra), 'write-content').errors.filter((error) =>
    error.startsWith(MISSING_RESEARCH_PATH)
  );
}

console.log('Content Research Routing Tests');
console.log('==============================');

test('prep handoff omitting content_research_path is refused by name', () => {
  const errors = researchPathErrors({});
  assert(errors.length === 1, `Expected exactly one "${MISSING_RESEARCH_PATH}" error, got: ${JSON.stringify(errors)}`);
});

test('prep handoff carrying content_research_path raises no missing-input error for it', () => {
  const errors = researchPathErrors({
    content_research_path: '/.spec/workspaces/w/deliverables/writing/pages/_content-research.yaml'
  });
  assert(errors.length === 0, `Expected no missing-input error for content_research_path, got: ${JSON.stringify(errors)}`);
});

test('a units/service-page handoff is unaffected by the prep-scoped requirement', () => {
  const handoff = prepHandoff({});
  (handoff as { subroutines: string[] }).subroutines = ['units/service-page'];
  const errors = validateHandoffSchema(handoff, 'write-content').errors.filter((error) =>
    error.startsWith(MISSING_RESEARCH_PATH)
  );
  assert(errors.length === 0, `Expected no content_research_path requirement outside prep scope, got: ${JSON.stringify(errors)}`);
});

finish();
```

#### Done

All three assertions pass, `bun run hooks:verify` exits 0, and the canonical prep handoff example carries the key.

### Packet P2 — Declare the producer's output contract
grade: contract
Basis: D3, D11

#### Context

`.claude/skills/write-content/subroutines/research/page-section-intelligence.md` opens at `# Subroutine:` with no frontmatter, so the always-produced invariant its Degraded-Mode Fallback states is prose nothing asserts. Adding standard subroutine frontmatter with `outputs_written` makes the invariant machine-readable and gives D8's index rows a real contract to point at. Under D11 this does not satisfy P1's gate and is not expected to.

#### Ground first

- [ ] `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` — the `outputs_written` item schema (`path`, `description`, optional `ownership`).
- [ ] `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` — a working frontmatter instance with `inputs.required`, `outputs_written`, and `outputs`.
- [ ] `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` — the `## Output` block naming `_content-research.yaml` and the `## Purpose` line to reuse as `description`.
- [ ] `.claude/skills/write-content/SKILL.md` — the `research/page-section-intelligence` catalog row, for the key-inputs list to mirror.

#### Checklist

- [ ] Prepend YAML frontmatter to `.claude/skills/write-content/subroutines/research/page-section-intelligence.md`, above the existing `# Subroutine: research/page-section-intelligence` heading, following the `brand-tokens.md` shape: `name: research/page-section-intelligence`, `parent_skill: write-content`, `description` taken from the existing `## Purpose` paragraph.
- [ ] In that frontmatter, declare `inputs.required` with the five keys the `SKILL.md` catalog row already advertises: `business_type`, `page_types`, `ia_pages`, `business_data_path`, `industry`.
- [ ] In that frontmatter, declare `outputs_written` with one entry: `path: "[output_path]/_content-research.yaml"` and a description naming `research_status`, `coverage`, and `degraded_reasons`.
- [ ] In `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` `### Degraded-Mode Fallback`, leave the invariant sentence unchanged and append one sentence stating that `complete`, `degraded`, and `domain_only` are all valid states and all satisfy the consumer's required input.

#### Constraints

- Do not change the producer's research procedure, its methodology list, or its `## Output` schema.
- Do not add the producer to any dispatch list (D1).
- Do not claim in-phase provenance for the declaration (D11).

#### Acceptance

`Synthesis probe`: `bun run skills:scan`
`Gate`: `bun run skills:scan && bun run contracts:verify`

Reader-judged clause, which is why this packet is not `machine-covered`: whether the `description` and `outputs_written` wording faithfully restate the producer's existing `## Purpose` and `## Output` blocks. `skills:scan` proves the frontmatter parses and the skill stays `COMPLIANT`; it does not judge the wording.

#### Done

`bun run skills:scan` reports `write-content: COMPLIANT` with `failures=0 shape_findings=0`, and the producer's frontmatter declares `outputs_written`.

### Packet P3 — Reconcile the prose and index surfaces
grade: contract
Basis: D5, D6, D8
after: P1

#### Context

Three stale statements survive once P1 lands: a depth-scan row for a field that can no longer be null and never covered local projects anyway, a Step 0.7 sentence naming a consumer that does not exist, and a lookup index with no row for the producer or its artifact.

#### Ground first

- [ ] `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — the Step 6.5 incident-set table and the `null` / `[]` classification lines beneath it.
- [ ] `.claude/skills/write-content/SKILL.md` — the Step 0.7 `**Output:**` sentence.
- [ ] `.claude/docs/reference-index.md` — the `## Skills` section's alphabetical ordering and the three-column row shape, using the `prep/extract-unit-specs.md` row as the template.

#### Checklist

- [ ] In `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 6.5, remove `content_research` from all six rows of the incident-set table (`product-page`, `category-page`, `buying-guide`, `comparison-page`, `solution-page`, `industry-page`), leaving every other depth field in place.
- [ ] In `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, confirm all six Step 6.5 rows survive that removal with at least one depth field each — `product_features` / `product_specifications`, `category_description_points`, `comparison_criteria`, `comparison_criteria`, `solution_fit`, `industry_challenges` / `solution_fit` — and delete no row.
- [ ] In `.claude/skills/write-content/SKILL.md` Step 0.7, replace `consumed by unit writers as optional context for research-informed section structure and content depth` with a sentence naming `prep/extract-unit-specs` as the consumer and stating the path is passed as the required `content_research_path` handoff input.
- [ ] In `.claude/docs/reference-index.md` `## Skills`, add a row for `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` immediately after the `prep/extract-unit-specs.md` row, describing it as the sole producer of `_content-research.yaml` and naming its `complete` / `degraded` / `domain_only` statuses, with related links to `.claude/skills/write-content/` and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`.
- [ ] In the same section, add a row for the `_content-research.yaml` artifact naming its producer and its single consumer, in the same three-column shape.

#### Constraints

- Do not change the `null` / `[]` severity classification itself, the audience-language USP scan, or any other depth field (D7).
- Do not add a new documentation file or section heading (D8).
- Do not change any unit-writer subroutine (D6).

#### Acceptance

`Synthesis probe`: `bun run docs:audit-drift && bun run skills:scan`
`Gate`: `bun run docs:audit-drift && bun run skills:scan && bun run test:content-research-routing`

Reader-judged clauses, which is why this packet is not `machine-covered`: whether the two new index descriptions are accurate, and whether the rewritten Step 0.7 sentence matches the contract P1 established. `docs:audit-drift` runs a self-test only and does not validate index rows against reality (`issues/.scripts/audit-reference-index-drift.ts`), so row correctness is inspected, not asserted.

#### Done

No `content_research` entry remains in the Step 6.5 incident set, Step 0.7 names the real consumer, and both index rows are present in alphabetical order.

## Constraints

- No local rewriting of the affected guide pages.
- The closed-world unit-writer contract is unchanged; wiring the sixteen `subroutines/units/*` writers to read `inputs.content_research` is deferred and owned by a future issue, not this leaf (D6).
- No general quality or tone rewrite of the content-writing skill.
- The targeted-change remediation lane and the non-blocking content-depth advisory in `test-content-quality` are unchanged.
- `.claude/skills/write-content/SKILL.md` is shared with the sequential sibling `style-enforcement-asymmetry`; this leaf edits only the Step 0.7 prose sentence there and nothing in `unit_execution` or the writing-quality rule set.
- `.claude/hooks/validation/validate-parallel-execution.ts` is untouched.
- No waiver mechanism is added (D4).

## Verification

- Per packet, the `Gate` command in its `#### Acceptance`.
- Mid-cycle, `bun run quality:maintainer:diff` over the changed surface.
- Before merge, `bun run framework:verify` at repository scope (D9).
- Walk-through: construct a prep handoff for a local-business project omitting `content_research_path`, run it through `validateHandoffSchema(handoff, 'write-content')`, and observe exactly one `Missing required input: content_research_path` error naming the producer in its description. Add the key and observe the error disappear while the `units/service-page` path stays unaffected.
- Applicable advisory quality standard (`advisory-quality-standards.md` Tier 2, Agent Markdown): every edited markdown surface preserves machine-parsed text, identifiers, paths, and lifecycle semantics byte-for-byte except where a decision above explicitly changes them; the new frontmatter introduces no skipped heading levels and no bold-as-heading. Tier 1 dimensions have no applicable surface — the only code this leaf adds is one test file with no branching beyond its assertions.

## Acceptance Criteria

A prep dispatch that omits `content_research_path` is refused by name before any unit spec is written; a dispatch carrying it proceeds; the canonical prep handoff supplies the path; the producer declares `outputs_written` and its degraded and domain-only statuses remain valid; per-page and mixed nulls are unaffected; no `content_research` row remains in the Step 6.5 incident set; Step 0.7 names the real consumer; the producer and `_content-research.yaml` appear in `.claude/docs/reference-index.md`; and there is no waiver path. The brief's original waiver clause is withdrawn by D4.

## Done Means

All three packets' `Gate` commands exit 0, `bun run framework:verify` exits 0, and the walk-through above reproduces both observed behaviors.

## Risks And Open Questions

- An existing orchestrator prep handoff written before this change now fails validation until it carries `content_research_path`. That is the intended refusal, but it is a behavior change for any in-flight handoff; the canonical example in `parallel.md` is updated by P1 so new handoffs are correct by copy.
- `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff` still omits `wireframes_path`, which the consumer declares required and Step 2.6 HALTs on. Same defect shape, different key, ruled out of scope by D10. It needs its own issue.
- `docs:audit-drift` runs a self-test only, so no gate proves the new index rows stay accurate as the producer changes.

## Grounding Anchors

- `.claude/hooks/validation/validate-handoff-schema.ts` - `resolveEffectiveInputManifest` decides which manifest a prep handoff is validated against; `resolveInPhaseInputProvenance` bounds D11.
- `.claude/hooks/validation/validate-parallel-execution.ts` - `isAllowedPrepSubroutine` is the partition guard that makes the allowlist edit dead.
- `.claude/skills/write-content/SKILL.md` - `unit_execution.allowed_prep`, `inputs.variants`, the Step 0.7 producer step and its consumer sentence.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - the consumer's input manifest, Step 2.6, the spec template's `content_research` block, and the Step 6.5 incident set.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` - the producer, its `## Output` schema, and the Degraded-Mode Fallback invariant.
- `.claude/workflow/orchestrator/parallel.md` - the canonical prep handoff example.
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` - the `outputs_written` item schema.
- `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` - a working subroutine frontmatter instance.
- `.claude/hooks/tests/test-handoff-fixtures.ts`, `.claude/hooks/tests/harness/asserts.ts`, `.claude/hooks/tests/harness/test-harness.ts` - the test harness idiom P1 reuses.
- `.claude/docs/reference-index.md` - the lookup index and its `## Skills` row shape.
- `package.json` - `hooks:verify:core`, `framework:verify`, `skills:scan`, `docs:audit-drift`.
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` - skill, subroutine, and phase vocabulary.

## Doc/Code Tensions

- `.claude/skills/write-content/SKILL.md:Step 0.7` claims `_content-research.yaml` is consumed by unit writers; no unit subroutine reads `content_research`. Live code wins: the only consumer is `prep/extract-unit-specs`. Corrected by P3.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Degraded-Mode Fallback` states the artifact is always produced; nothing machine-readable asserts it and the file carries no frontmatter. Corrected by P2.
- `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff` omits `wireframes_path`, which the consumer's frontmatter declares required. Left in place by D10.
- `planning/plan.md` `## Recommended Direction` names the prep-scope allowed set as the fix surface; `validate-parallel-execution.ts:isAllowedPrepSubroutine` shows that surface is never reached for a `research/` id. Superseded by D1.
- `planning/a.md` `a-C4` names `.claude/skills/write-content/SKILL.md:inputs.variants` as the enforcement surface; `resolveEffectiveInputManifest` shows the skill manifest is not consulted when the subroutine declares its own. Superseded by D2.
- `issues/precedents.md` is absent, so the precedent book contributed no tiebreak; the fail-closed default (no precedent binds) was applied and is recorded here.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-25
- Merge readiness: not yet merge-ready
- Summary: Broad first check (inspector 1). The routing contract itself is correct and machine-covered — I reproduced all three `test-content-research-routing` assertions green and confirmed `PCC-DLPR-003` also existence-checks the new required path input. Three required fixes remain: the plan's own repository-scope merge gate was never run, the `_content-research.yaml` index row breaks the index's machine-parsed row contract, and P2's procedure-freeze constraint was crossed without a plan amendment. Evidence reused: R-01/R-02/R-03 certificates V-02/V-03/V-04; evidence reproduced this pass: R-01, R-02, R-03 gates and `bun run quality:maintainer:diff` (V-06).

#### Fix Checklist
- [ ] The plan's stated merge gate has no certificate, and the recorded merge gate covers none of this issue's changed files. `## Verification` and `## Done Means` require `bun run framework:verify` at repository scope (D9); the ledger holds no such requirement or certificate. The gate standing in for it, V-06, is recorded `tier: full` with `coveredPaths: []` but runs `bun run quality:maintainer:diff`, which I reproduced as `diff gate: no gate-relevant changes (ignored=[...all eight changed files])`. `issues/config.yaml` declares no `quality.analyzed_scopes`, so `maintainerAnalyzedScopes` (`issues/.scripts/quality/maintainer-gate.ts:92`) resolves to `issues/.scripts` alone and no `.claude/` path can ever be gate-relevant. Merge would proceed on a gate that measured nothing this issue touched.
  - [ ] From `issues/worktrees/research-artifact-reachability`, run `bun run framework:verify`.
  - [ ] Record it: `bun issues/.scripts/verification.ts record series satellite-producer-contracts research-artifact-reachability --worktree issues/worktrees/research-artifact-reachability --plan issues/open/satellite-producer-contracts/01-producer-contracts/03p-research-artifact-reachability/implementation/plan.md --command "bun run framework:verify" --tier full --purpose "D9 repository-scope merge gate"`.
  - [ ] Acceptance: `bun issues/.scripts/verification.ts status series satellite-producer-contracts research-artifact-reachability --worktree issues/worktrees/research-artifact-reachability --plan <this file>` lists a fresh passing certificate for that command against fingerprint `sha256:9e3d3866a06f0e33cd6d5c5bb77cbaee06067c2cafe289a0793b4fe9c723a2c9`.
- [ ] The `_content-research.yaml` row in `.claude/docs/reference-index.md` violates the index's row contract and D8's ordering. D8 requires rows "in the section's existing alphabetical order and column shape". `parseReferenceIndexRows` (`issues/.scripts/reference-index-change-classifier.ts:37-48`) reads cell 0 as a repo-relative path, and `issues/.scripts/lifecycle/grounding-scan.ts:58` states the same contract. Every other `## Skills` row is a repo path; `_content-research.yaml` is a runtime deliverable under `/.spec/`, so the row registers a path that does not exist and whose `parentPath()` is `''`, making it a false sibling precedent for any repo-root file in `findSiblingPrecedent`. It also sits between the `write-content/...` and `write-draft-landing-copy/` rows, while this section sorts `_`-prefixed entries at its end beside `_fixtures/` and `_template/`.
  - [ ] Delete the `_content-research.yaml` row; the producer row above it already names the artifact.
  - [ ] Extend the producer row's Purpose cell to name `prep/extract-unit-specs` as the sole consumer through the required `content_research_path` input, so no information is lost.
  - [ ] Record the supersession of P3's fifth checklist item in `## Addendum Log`.
  - [ ] Acceptance: every first cell in `## Skills` resolves to an existing repo path, and `bun run docs:audit-drift && bun run skills:scan` exits 0.
- [ ] P2's constraint "Do not change the producer's research procedure" was crossed without a plan amendment. `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` `### Step 2: Domain Knowledge Integration (Source 2)` changed from "If `business_data_path` is provided, read..." to an unconditional read, and the `## Input` table flipped `business_data_path` and `industry` from Required `No` to `Yes`. The edit is coherent with the new frontmatter, so the repair is to record it, not revert it — but the plan of record carries neither the edit nor a reason, and the only note that exists lives in the worktree snapshot's `### Bounded QA Checklist`, which never names the constraint it crosses.
  - [ ] Add one `## Addendum Log` line in this file stating that P2's procedure-freeze constraint is superseded for Step 2 and the `## Input` Required cells because the frontmatter now declares both keys required, and that the methodology list and `## Output` schema are untouched.
  - [ ] Acceptance: `git diff` on the producer shows changes only in frontmatter, `## Purpose`, the two `## Input` Required cells, Step 2's conditional, and the appended Degraded-Mode sentence, and this file names each.

#### Risk Claims (inspector 1)

- A1 `a-F1` — refuted. The diff touches neither `validate-parallel-execution.ts` nor `unit_execution.allowed_prep`; no batching skill's partition guard changes.
- A1 `b-F1` — verified guarded. `parallel.md` supplies the key and states Step 0.7 writes the file first; `validate-handoff-schema.ts:1186` additionally raises `PCC-DLPR-003 input "content_research_path" does not exist`, so a key pointing at an unwritten artifact is refused too.
- A2 `a-F2` — refuted. Enforcement is the subroutine manifest's `required` block, checked before dispatch; the Step 2.6 HALT is a backstop, not the only gate.
- A2 `b-F2` — refuted. The check is key presence plus path existence, never project content; an empty project still emits `research_status: domain_only` at a real path.
- A3 `a-F4` — verified guarded. D3 kept the invariant, P2 declared `outputs_written`, and the appended Degraded-Mode sentence states all three statuses satisfy the required input.
- A3 `b-F5` — verified guarded, prose only. Nothing machine-side distinguishes degraded from missing, and nothing needs to: the gate is path presence, not status.
- A4 `a-F3` — verified. D5 removed the six `content_research` cells rather than raising severity; all six rows keep at least one depth field.
- A5 `a-F5` — verified guarded. `SKILL.md` changes exactly one line, inside Step 0.7; nothing in `unit_execution` or the writing-quality rule set moves.
- A7 `b-F3` — refuted. No waiver token appears anywhere under `.claude/skills/write-content/`.
- A8 `b-F4` — verified guarded. No `subroutines/units/*` file changes and `content_research` stays a nullable spec-template field.
- A9 `b-F6` — partially unresolved. No new documentation surface was created, but the artifact row introduces a new row kind into an existing one; see the second fix item.
- A10 `b-F7` — unresolved, accepted as residual. The authored test covers handoff-input routing only; no fixture exercises degraded or mixed-null cases. D9 narrowed proof to one authored test plus the repository's gates, and P3's own "all six rows survive" checklist item is satisfied by inspection, so this is a coverage gap rather than a defect.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

The packet carried no `verification.qualitySelfCheck` locator, so this revision arrived unmeasured and I inventoried and swept it here. The host's `duplication`, `architecture`, and `dead-code` steps analyze `issues/.scripts` only and reach none of this diff, so every item below is hand-swept over the changed surface.

- AQ-DRY-01 — low — DRY — `.claude/hooks/tests/test-content-research-routing.ts:72-76` re-inlines the `validateHandoffSchema(...).errors.filter(...)` expression that `researchPathErrors` already owns, measured as a 2-line, ~20-token clone against the 10-line/100-token clone-family threshold. Have the third test mutate the handoff and call `researchPathErrors`, or lift the filter into one helper taking the handoff.
- AQ-MARKDOWN-01 — low — Agent Markdown — the producer's new frontmatter `description` repeats its `## Purpose` paragraph verbatim, so one sentence now has two authoritative copies that will drift independently. Shorten the frontmatter `description` to a single clause and leave `## Purpose` as the detail.
- AQ-MARKDOWN-02 — low — Agent Markdown — `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:177-179` ends the introducing sentence with a period and inserts the HALT sentence between it and the `content_research_by_type` code block, leaving the block without an introducing clause. Move the HALT sentence above the read sentence, or restore a colon on the sentence immediately preceding the block.
- AQ-SIZE-01 — low — Agent Markdown — `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` is 871 lines against the 500-line advisory band. Pre-existing debt this change adds 3 lines to; recorded as context, no remedy proposed in this leaf.

## Addendum Log

- 2026-08-24: scaffolded at series materialization; awaiting planning approval.
- 2026-08-24: unified synthesis. Alignment recorded 3 conflicts and 8 unmatched rows, escalation `none`. Fork A1 (a-F1/b-F1, routing surface) resolved to D1; fork A2 (a-F2/b-F2, enforcement boundary) resolved to D2 against both positions' proposed placements on new evidence; fork A3 (a-F4/b-F5, the invariant) resolved to D3 by merging both rationales. Contested unmatched row A7 (b-F3, the waiver) resolved to D4 against slot B, on the operator-locked `decline_new_stores` default. Rows A4, A5, A8, A9, A10, A11 were adopted and carry D5, D6, D7, D8, D9. Row A6 was ruled out of scope and carries D10. D11 records a cross-row interaction neither position saw.
- 2026-08-24: the brief's deliverable 3 (a waiver form) and its acceptance clause are withdrawn by D4; the brief's deliverable 1 edit surface is superseded by D1 and D2. `planning/plan.md` is unchanged and remains the debate's brief; this document is the plan of record.
- 2026-08-25: slot A contract review, broad first check (inspector 1), phase `C-ready`. 3 required fixes, 4 advisory items (highest severity low), no measurement gaps beyond the absent Quality Self-Check locator, which this pass swept by hand. Reproduced R-01, R-02, R-03 and the V-06 merge gate; confirmed block `d5fa07f4` was correctly routed `pre-existing-quality-failure` — `hooks:selftest` is green on `main` and green on two consecutive worktree reruns, so the recorded failure is an intermittent pre-existing flake in `test-declared-output-window`, not a regression from this diff.
- 2026-08-24: tiebreak inputs — grill-locked defaults (`smallest_safe_change_bias`, `decline_new_stores`, `park_on_doubt`) applied at D2 and D4; `issues/precedents.md` absent, fail-closed default applied; no precedent entries written, since every ruling here is specific to this skill's routing.
