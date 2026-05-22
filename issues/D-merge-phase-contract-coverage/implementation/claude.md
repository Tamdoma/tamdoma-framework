# Position

The smallest implementation that satisfies the planning brief is a single additive lane inside the existing `.claude/workflow/scripts/contracts-verify.ts` script (`.claude/workflow/scripts/contracts-verify.ts`) that discovers blueprint files, parses one new `## Contract Coverage` markdown section per blueprint into two flat-scalar tables (blocking and advisory), cross-checks each row's `enforced_by` against a typed evidence matrix, and reuses the existing `framework:verify` invocation path through the `contracts:verify` package script (`package.json`) without adding a new script. Authorship lives in the same `.md` file where the handoff prose lives, matching the host-codebase pattern of placing static contracts as flat-scalar markdown tables read by deterministic Bun TypeScript walkers (`.claude/hooks/scripts/scan-skill-shape.ts`).

The placement contract is concrete. In every blueprint `.md` file under `.claude/workspaces/*/blueprints/`, a `## Contract Coverage` section is inserted immediately after `## Handoffs`. The section contains exactly two sub-headings: `### Blocking` and `### Advisory`. Each sub-heading is followed by one markdown table with a fixed column header row. Blueprints with no blocking phase-boundary contract still carry the section with one explicit row in the advisory table classifying the blueprint as `no-blocking-cross-phase-contract`, so absence is recorded, not inferred. This is the same encoding shape the planning synthesis locked in (Decision Fork 3 row shape).

Workspace-runtime surfaces outside blueprint markdown (`seo/satellite-network` runbook, phase-input-map.json, schemas, scripts; `pitch` config and schemas) do not host their own coverage tables. The owning blueprint's coverage row uses the conditional `source_artifact` / `consumer_artifact` cells to point into them with a repo-relative path, and the verifier resolves those paths against the filesystem. This keeps coverage authorship inside the blueprint that owns the phase transition and avoids creating a second control plane next to `manifest.yaml`.

The verifier extension fits in roughly 250-350 added lines inside `contracts-verify.ts`, mirroring the intra-file modular structure already established by `scan-skill-shape.ts` - typed interfaces, discrete check functions, a single `collectBlueprintCoverageReports()` walker, and a single failure-classification step inside `main()`. The same `console.error` + `process.exit(1)` shape stays. No new abstraction types, no new files outside of the new fixtures folder and the backfilled blueprint sections themselves.

Sibling issue retirement guidance (synthesized planning Fork 5) is enforced not by deletion but by the verifier requiring every advisory row whose `reason_blocking_not_owned` mentions sibling-owned work to carry `owner created by issue <slug>` plus a written promotion criterion, so the verifier surfaces unowned advisory rows that masquerade as covered state.

# Recommended Direction

## Step 1 - Lock the local declaration shape

Inside the global blueprint template (`.claude/workspaces/global/blueprints/_template.md`) and inside `.claude/docs/concepts.md`, document the exact section shape. The `## Contract Coverage` section authoritative wording lives in both: the template carries the empty scaffold for new blueprints to fill in, the concepts doc carries the human-readable explanation of each column and the `enforced_by` enum.

The blocking table header row is fixed at exactly:

```markdown
| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
```

The advisory table header row is fixed at exactly:

```markdown
| id | produced_by | consumed_by | reason_blocking_not_owned |
```

Column-cell rules:

- `id`: format `<blueprint-name>.<short-slug>`, slug is kebab-case, must be unique within the blueprint.
- `produced_by`, `consumed_by`: must match a `name:` value in the blueprint's frontmatter `phases:` list exactly (`.claude/workspaces/website/blueprints/national-brand-website.md`).
- `source_artifact`, `consumer_artifact`: optional; when populated, must be a repo-relative path that resolves on disk. Paired - both present or both absent.
- `enforced_by`: enum, one of `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify`. (Advisory has no `enforced_by`; it lives in the advisory table.)
- `blocks_at_kind`: enum, one of `hook`, `phase`, `verification-phase`, `skill-gate-script`, `framework-verify-script`. Cross-checked against `enforced_by`.
- `blocks_at_target`: path or in-blueprint phase name matching `blocks_at_kind` shape.
- `failure_code`: UPPER_SNAKE_CASE token. Must be unique across the framework (the verifier maintains a global set as it walks).
- `evidence`: repo-relative path that resolves on disk and matches a per-`enforced_by` predicate.
- `reason_blocking_not_owned`: free text; when the row classifies sibling-owned work, must contain the literal `owner created by issue <slug>` plus at least one sentence describing the promotion criterion.

For blueprints with zero blocking contracts, the advisory table carries exactly one row: `id` = `<blueprint-name>.no-blocking-cross-phase-contract`, `produced_by` and `consumed_by` set to the literal `none`, `reason_blocking_not_owned` = `Blueprint has no cross-phase promise that another phase relies on for blocking correctness.` This single-row classification makes absence explicit.

## Step 2 - Lock the cross-check matrix

A typed constant `CROSS_CHECK_MATRIX` in `contracts-verify.ts` encodes the synthesized Fork 4 matrix:

```typescript
const CROSS_CHECK_MATRIX: Record<EnforcedBy, { blocks_at_kind: BlocksAtKind; evidence_predicate: (path: string) => boolean }> = {
  'handoff-schema': {
    blocks_at_kind: 'hook',
    evidence_predicate: (p) => p === '.claude/hooks/validation/validate-handoff-schema.ts'
  },
  'hook': {
    blocks_at_kind: 'hook',
    evidence_predicate: (p) => p.startsWith('.claude/hooks/validation/') && p.endsWith('.ts')
  },
  'deterministic-deliverable-verification': {
    blocks_at_kind: 'phase',
    evidence_predicate: (p) => p === '.claude/workflow/orchestrator/verification.md'
  },
  'test-verify': {
    blocks_at_kind: 'verification-phase',
    evidence_predicate: (p) => p.startsWith('.claude/skills/test-verify/subroutines/verify/') && p.endsWith('.md')
  },
  'skill-gate-script': {
    blocks_at_kind: 'skill-gate-script',
    evidence_predicate: (p) => /^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\//.test(p)
  },
  'framework-verify': {
    blocks_at_kind: 'framework-verify-script',
    evidence_predicate: (p) => /* path must appear in the framework:verify package.json script string */ matchesFrameworkVerifyChain(p)
  }
};
```

The `framework-verify` predicate is implemented by parsing the `scripts.framework:verify` value out of `package.json` once at verifier startup and extracting referenced `.ts` paths.

## Step 3 - Extend contracts-verify.ts with the coverage lane

Add these new pieces inside `contracts-verify.ts`, in the same intra-file modular style as `scan-skill-shape.ts`:

Typed interfaces:

```typescript
interface BlockingRow { id: string; produced_by: string; consumed_by: string; source_artifact: string | null; consumer_artifact: string | null; enforced_by: EnforcedBy; blocks_at_kind: BlocksAtKind; blocks_at_target: string; failure_code: string; evidence: string; sourceLine: number; }
interface AdvisoryRow { id: string; produced_by: string; consumed_by: string; reason_blocking_not_owned: string; sourceLine: number; }
interface BlueprintCoverageReport { blueprintPath: string; phaseNames: Set<string>; blocking: BlockingRow[]; advisory: AdvisoryRow[]; }
interface CoverageFinding { blueprintPath: string; kind: 'missing-section' | 'malformed-row' | 'unknown-phase' | 'enforced-by-mismatch' | 'evidence-not-on-disk' | 'evidence-predicate-fail' | 'duplicate-failure-code' | 'unresolved-source-artifact' | 'unresolved-consumer-artifact' | 'paired-artifact-mismatch' | 'sibling-advisory-missing-issue-slug' | 'sibling-advisory-missing-promotion-criterion'; message: string; line: number | null; }
```

Discrete check functions (one per finding kind), each taking a `BlueprintCoverageReport` and returning `CoverageFinding[]`. Pure functions, no side effects.

Walker functions:

- `discoverBlueprints(): string[]` - returns sorted list of every blueprint .md path under `.claude/workspaces/*/blueprints/*.md`. Skips files starting with `_` other than `_template.md`.
- `parseBlueprintCoverage(blueprintPath: string): BlueprintCoverageReport | null` - reads frontmatter for phase names, locates `## Contract Coverage`, parses `### Blocking` and `### Advisory` tables using the existing `splitMarkdownRow`, `isSeparatorRow`, `stripCellMarkup` patterns mirrored from `scan-skill-shape.ts:245-258`.

Integration into `main()`:

```typescript
function main(): void {
  // ... existing skill-dependencies freshness check unchanged ...
  // ... existing singular-subroutine-reference check unchanged ...

  const blueprintCoverageFindings = runBlueprintCoverageChecks();
  if (blueprintCoverageFindings.length > 0) {
    console.error('contracts: verify failed - phase-boundary contract coverage findings');
    for (const finding of blueprintCoverageFindings) {
      console.error(` - ${finding.blueprintPath}${finding.line ? `:${finding.line}` : ''} ${finding.kind}: ${finding.message}`);
    }
    process.exit(1);
  }

  // ... existing warnings + 'contracts: ok' ...
}
```

## Step 4 - Fixture organization

Create `.claude/workflow/scripts/fixtures/contract-coverage/` with sub-folders matching `CoverageFinding.kind`:

- `valid-blocking/blueprint.md` plus `expected.json` (zero findings)
- `valid-advisory-only/blueprint.md` plus `expected.json`
- `valid-no-blocking-classification/blueprint.md` plus `expected.json`
- `valid-mixed-blocking-and-advisory/blueprint.md`
- `data-shape-mismatch/blueprint.md` (representative failure class from planning Deliverable 5)
- `canonical-source-split/blueprint.md` (representative failure class)
- `rendered-output-omission/blueprint.md` (representative failure class)
- `missing-section/blueprint.md`
- `malformed-row/blueprint.md`
- `unknown-phase/blueprint.md`
- `enforced-by-mismatch/blueprint.md`
- `evidence-not-on-disk/blueprint.md`
- `evidence-predicate-fail/blueprint.md`
- `duplicate-failure-code/blueprint-a.md` + `blueprint-b.md`
- `unresolved-source-artifact/blueprint.md`
- `paired-artifact-mismatch/blueprint.md`
- `sibling-advisory-missing-issue-slug/blueprint.md`
- `sibling-advisory-missing-promotion-criterion/blueprint.md`

Each fixture is a minimal synthetic blueprint with just enough frontmatter and prose to exercise the check. The fixture runner is a new function `runFixturesIfFlagSet()` inside `contracts-verify.ts` triggered by a `--fixtures` argv flag; when the flag is absent (the normal `bun run contracts:verify` path) the runner is skipped. This keeps the fixture lane behind one explicit operator-supplied flag and avoids growing `framework:verify` total runtime.

The fixture lane is invoked once during CI verification via a small extension to the existing `framework:verify` chain: `&& bun .claude/workflow/scripts/contracts-verify.ts --fixtures`. This single additional invocation runs in well under a second since fixtures are file reads only, and it keeps fixture coverage on the same script and not behind a new package script (`package.json:28`).

## Step 5 - Documentation updates in lock-step

The same PR edits:

- `.claude/docs/concepts.md` - add `Phase-Boundary Contract Coverage` term with one paragraph defining the section, the two-table shape, and the `enforced_by` enum.
- `.claude/docs/llm-context.md` - one sentence: "When a blueprint phase produces something another phase relies on for correctness, declare it under `## Contract Coverage` with `enforced_by` pointing at an existing validation layer."
- `.claude/docs/reference-index.md` - update the `contracts-verify.ts` row's purpose to include phase-boundary contract coverage, and add the fixtures folder to the appropriate section. No new top-level section; this lives under existing Workflow.
- `.claude/workflow/scripts/contracts-verify.ts` - add a top-of-file comment block describing the contract coverage lane and pointing readers to `.claude/docs/concepts.md`.
- `.claude/workspaces/global/blueprints/_template.md` - add the empty `## Contract Coverage` scaffold with both `### Blocking` and `### Advisory` table headers and the `no-blocking-cross-phase-contract` example advisory row commented out as a hint.

## Step 6 - Backfill order

The backfill happens in this fixed order, one blueprint per commit so any verifier regression is bisectable:

1. `.claude/workspaces/global/blueprints/_template.md` (template first; verifier accepts the template scaffold as long as it parses).
2. `.claude/workspaces/website/blueprints/local-business-website.md` (shortest blueprint; proves the pattern on a real surface).
3. `.claude/workspaces/website/blueprints/technical-seo-fix.md`.
4. `.claude/workspaces/website/blueprints/national-brand-website.md` (largest handoff section, 11 handoff sub-blocks).
5. `.claude/workspaces/website/blueprints/ecommerce-website.md`.
6. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
7. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
8. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
9. `.claude/workspaces/seo/blueprints/satellite-network.md` (last; widest workspace-runtime surface set, exercises `source_artifact` pointing into `seo/satellite-network/{runbook.md, phase-input-map.json, schemas/, scripts/}`).
10. `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` (exercises `source_artifact` pointing into `pitch/blueprints/client-pitch-presentation-config.json` and `pitch/schemas/`).

The verifier is wired live only after step 10. Until then, the new coverage lane runs in report-only mode (warnings printed, exit 0) controlled by an `if (skillNames.size === expectedBackfillCount)` style sentinel - or alternatively the verifier is implemented as a hard-fail from the start and the backfill commits land in the same PR. I lean on the second: hard-fail from step 1, backfill all 10 blueprints in the same PR. The sentinel approach creates a hidden gate that future authors will not understand.

## Step 7 - Verification gate

Final implementation must show:

- `bun run contracts:verify` succeeds against the fully backfilled framework.
- `bun .claude/workflow/scripts/contracts-verify.ts --fixtures` succeeds (all positive fixtures pass, all negative fixtures fail with the expected `CoverageFinding.kind`).
- `bun run skills:scan` still passes (no skill-shape regression from the changes).
- `bun run hooks:typecheck` passes (`contracts-verify.ts` is typechecked because it lives under the hooks tsconfig globs, verify this is true before assuming it - if not, ensure the verifier's typed interfaces still compile under the workflow tsconfig).
- `bun run framework:verify` passes end-to-end with the fixture lane appended.
- Runtime validation does not read from `issues/` (the verifier reads only `.claude/workspaces/`, `.claude/docs/`, `.claude/hooks/`, `.claude/skills/`, `.claude/workflow/`, and `package.json`).

## Step 8 - Sibling issue retirement matrix

Write the retirement matrix at `.claude/workflow/scripts/contract-coverage-sibling-matrix.md` (a sibling doc to `contracts-verify.ts`, not under `issues/`). The matrix has one row per current `issues/P-draft-*` and `issues/I-draft-*` folder, with columns: `slug | classification (delete | keep | defer) | justification | covered_by_row_id_or_owner_path`. The matrix is written AFTER the backfill proves which sibling concerns are now redundant. No sibling folder is deleted in this issue; the matrix is the contract that downstream operator-driven deletion can act on later (`.claude/docs/reference-index.md`).

# Risks

1. **`contracts-verify.ts` grows past the host-pattern line budget without splitting.** The current file is 225 lines; adding the coverage lane plus the cross-check matrix plus the fixture runner pushes it past 500. The host pattern in `scan-skill-shape.ts` is 736 lines and self-contained, so 600-700 is acceptable, but the file becomes mixed-concern (skill-dependencies freshness + subroutine conformance + singular-subroutine-residue + phase-boundary contract coverage + fixture runner). Mitigation: keep coverage logic in a single named function block with a clear section comment header and resist any further additions.

2. **The cross-check matrix becomes brittle to file moves.** If `validate-handoff-schema.ts` is ever renamed, every blueprint row with `enforced_by: handoff-schema` fails. Mitigation: the cross-check predicate is a single typed constant in one file, so a rename is one Edit. Document this in the matrix's source-comment block. Do not abstract this with an indirection layer; the brittleness is the point - it forces the rename to update the verifier.

3. **Advisory rows become a dumping ground.** Authors will be tempted to mark contracts advisory rather than wire up an enforcement owner. Mitigation: the verifier requires every advisory row whose `reason_blocking_not_owned` mentions sibling-owned work to carry the literal `owner created by issue <slug>` plus a promotion criterion. Authors that try to skip this with vague text get a `sibling-advisory-missing-promotion-criterion` finding. The 10 backfilled blueprints set the bar by example.

4. **Workspace-runtime surfaces (satellite-network schemas, pitch config) drift faster than the blueprint coverage rows.** A schema rename in `seo/satellite-network/schemas/*` breaks any blueprint coverage row whose `source_artifact` references it. Mitigation: the verifier resolves all `source_artifact` and `consumer_artifact` paths against the filesystem and fails on unresolved paths. So a schema rename hard-fails `framework:verify` immediately, which forces the author to update the coverage row in the same PR. This is the right failure shape.

5. **Backfilling 10 blueprints in one PR is large.** ~150-300 added lines across blueprints plus ~300-400 lines in `contracts-verify.ts` plus fixtures. Mitigation: each blueprint backfill is a separable commit inside the same PR, and the verifier is correct enough that incorrect coverage rows fail loudly with the exact `CoverageFinding.kind` and line number, so review is mechanical.

6. **`framework-verify` evidence predicate parses `package.json` at runtime.** If the `framework:verify` chain string is malformed, the verifier silently accepts any `.ts` path. Mitigation: the evidence predicate enforces that `package.json.scripts['framework:verify']` exists as a non-empty string and that the extracted path set is non-empty; otherwise the verifier exits with a scanner-error finding.

7. **The `## Contract Coverage` heading position is currently informal.** Authors might place it before `## Handoffs` or under `## User Checkpoints`. Mitigation: the verifier accepts the section at any depth-2 (`##`) position within the blueprint body; it does not enforce position relative to other sections. Position is a documentation convention in the template, not a verifier-enforced rule.

# Simpler Alternative

If the full proposal proves too ambitious, the smallest defensible version is:

- Implement only the **blocking table** with required fields `id`, `produced_by`, `consumed_by`, `enforced_by`, `failure_code`. Skip `source_artifact`, `consumer_artifact`, `blocks_at_kind`, `blocks_at_target`, `evidence`, and the cross-check matrix.
- Implement only the **`unknown-phase`** and **`duplicate-failure-code`** checks. Skip `enforced-by-mismatch`, `evidence-not-on-disk`, `evidence-predicate-fail`, sibling-advisory promotion criterion checks.
- Skip the advisory table entirely; blueprints with no blocking contract simply have no `## Contract Coverage` section.
- Skip workspace-runtime surface coverage; the satellite-network schemas and pitch config are out of scope.
- Backfill only `_template.md` plus 3 blueprints (one per workspace where they exist): `national-brand-website.md`, `satellite-network.md`, `client-pitch-presentation.md`.
- Skip the sibling-retirement matrix; defer to the next issue.

This simpler version satisfies "the rule exists and is verified for representative cases" but does not satisfy planning Deliverable 7 (full current-surface backfill) or planning Deliverable 8 (verifier-recognized inventory result proving every current contract is covered or classified). It would force the issue to remain open, with the all-case backfill carried into a follow-up issue. The planning brief's User Intent Snapshot explicitly says "the solution must cover every current phase-boundary case," so the simpler alternative undershoots the operator's stated outcome.

I do not recommend the simpler alternative. The full proposal's incremental cost over the simpler version is concentrated in the cross-check matrix (one typed constant) plus the advisory table (one extra parse pass) plus the backfill commits (one per blueprint, mechanical). The full proposal is what the planning brief actually asks for.

# Checklist

## Workstream A - Vocabulary And Section Shape

- [ ] Add `Phase-Boundary Contract Coverage` term + section-shape paragraph to `.claude/docs/concepts.md`.
- [ ] Add the one-sentence authoring rule to `.claude/docs/llm-context.md`.
- [ ] Do not touch `.claude/docs/framework-overview.md` (planning Workstream A marked this as "only if important enough for the end-to-end overview"; phase-boundary coverage is an authoring discipline, not an end-to-end overview concept).
- [ ] Add a top-of-file comment block to `.claude/workflow/scripts/contracts-verify.ts` describing the coverage lane and pointing at concepts.md.

## Workstream B - Declaration Shape (Locked)

- [ ] Encode the blocking table header row exactly as specified in Step 1 above.
- [ ] Encode the advisory table header row exactly as specified in Step 1 above.
- [ ] Encode the `no-blocking-cross-phase-contract` single-row classification rule.
- [ ] Encode the `enforced_by` enum and the `blocks_at_kind` enum as typed constants in `contracts-verify.ts`.
- [ ] Encode the failure-code uniqueness rule (verifier maintains a global Set across all blueprints).
- [ ] Encode the `source_artifact` / `consumer_artifact` pairing rule (both present or both absent).

## Workstream C - Static Verification

- [ ] Add `discoverBlueprints()` to `contracts-verify.ts`.
- [ ] Add `parseBlueprintCoverage()` reusing the `splitMarkdownRow`/`isSeparatorRow`/`stripCellMarkup` helpers (port them or duplicate them with the same shape from `.claude/hooks/scripts/scan-skill-shape.ts`).
- [ ] Add discrete check functions per `CoverageFinding.kind`.
- [ ] Add the `CROSS_CHECK_MATRIX` constant with the six `enforced_by` entries.
- [ ] Add the `framework:verify` script chain parser for the `framework-verify` evidence predicate.
- [ ] Add `runBlueprintCoverageChecks()` aggregator.
- [ ] Wire findings into `main()` via the existing `console.error` + `process.exit(1)` shape.
- [ ] Add the `--fixtures` flag and `runFixturesIfFlagSet()` to the same file.
- [ ] Add fixture files under `.claude/workflow/scripts/fixtures/contract-coverage/` for every `CoverageFinding.kind`.
- [ ] Add positive fixtures for `data-shape-mismatch`, `canonical-source-split`, and `rendered-output-omission` representative failure classes (planning Deliverable 5).
- [ ] Append `&& bun .claude/workflow/scripts/contracts-verify.ts --fixtures` to the `framework:verify` chain in `package.json`.
- [ ] Confirm `contracts-verify.ts` typechecks under whatever tsconfig currently covers `.claude/workflow/scripts/*.ts`. If not currently covered, add the path to the appropriate tsconfig include list.

## Workstream D - Existing Layer Integration

- [ ] Do not modify `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] Do not modify `.claude/skills/test-verify/SKILL.md` or its subroutines.
- [ ] Do not modify `.claude/workflow/orchestrator/verification.md` semantics.
- [ ] Do not modify any skill-specific gate scripts.
- [ ] Confirm in code review that no runtime check is duplicated inside the static coverage verifier (the verifier only checks authoring shape and evidence path resolution; it does not re-run handoff schema validation, deliverable verification, or test-verify subroutines).

## Workstream E - Examples And Sibling Mapping

- [ ] The three representative-failure-class fixtures from Workstream C (data-shape-mismatch, canonical-source-split, rendered-output-omission) satisfy planning Deliverable 5.
- [ ] For each backfilled blueprint, every blocking row points to an existing enforcement owner under one of the six `enforced_by` enum values, OR the row is moved into the advisory table with `reason_blocking_not_owned` filled correctly.
- [ ] Write `.claude/workflow/scripts/contract-coverage-sibling-matrix.md` after the full backfill, with one row per current `issues/P-draft-*` and `issues/I-draft-*` folder.
- [ ] Do not delete any sibling issue folder as part of this implementation.

## Workstream F - Current Framework Surface Backfill

Backfill in this order (one commit each), running `bun run contracts:verify` after each:

- [ ] `.claude/workspaces/global/blueprints/_template.md` (template scaffold).
- [ ] `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] `.claude/workspaces/website/blueprints/technical-seo-fix.md`.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md` (every Phase N → Phase M handoff sub-block under `## Handoffs` gets a corresponding blocking or advisory row).
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- [ ] `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
- [ ] `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` - blocking rows for `per-site-build` consumes `per-site-content-weave` outputs, `per-site-audit` consumes `per-site-dom-anonymize` outputs, `per-site-deploy` consumes audit gate, plus `source_artifact` rows pointing into `.claude/workspaces/seo/satellite-network/schemas/*` and `phase-input-map.json` where blueprint phases consume them.
- [ ] `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` - rows with `source_artifact` pointing into `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` and `.claude/workspaces/pitch/schemas/*`.
- [ ] For each blueprint, confirm `produced_by` and `consumed_by` cells match an entry in the blueprint's frontmatter `phases:` list exactly (`.claude/workspaces/website/blueprints/national-brand-website.md`).
- [ ] For every parallel-execution declaration (`parallelizable`, `parallel-with`) where downstream phase ordering depends on barrier semantics (e.g., `development-page-assembly` barrier on `development-data-extraction` + `development-component-build`), add a blocking row with `enforced_by: deterministic-deliverable-verification` and `evidence: .claude/workflow/orchestrator/verification.md`.

## Workstream G - Verification

- [ ] Run `bun run contracts:verify` against the fully backfilled framework; assert exit 0.
- [ ] Run `bun .claude/workflow/scripts/contracts-verify.ts --fixtures`; assert exit 0 with all positive fixtures producing zero findings and all negative fixtures producing exactly the expected `CoverageFinding.kind`.
- [ ] Run `bun run skills:scan`; assert exit 0 (no regression).
- [ ] Run `bun run hooks:typecheck`; assert exit 0.
- [ ] Run `bun run framework:verify`; assert exit 0 end-to-end.
- [ ] Grep the verifier source for any `issues/` path read; assert none exist (`.claude/docs/architecture.md`).
- [ ] Confirm via a diff that `validate-handoff-schema.ts`, `test-verify/SKILL.md`, `orchestrator/verification.md`, and every skill-specific gate script under `.claude/skills/*/scripts/` are unchanged.

## Workstream H - Reference Index And Cleanup

- [ ] Update the `contracts-verify.ts` row in `.claude/docs/reference-index.md` to mention phase-boundary contract coverage.
- [ ] Add `.claude/workflow/scripts/fixtures/contract-coverage/` to the appropriate row in `.claude/docs/reference-index.md`.
- [ ] Add the new `.claude/workflow/scripts/contract-coverage-sibling-matrix.md` doc to the reference index.
- [ ] Do not introduce a new top-level reference-index section; everything fits under the existing Workflow and Documentation groupings.

## Rebuttal Addendum

Codex and I converge on the central implementation lane: extend `.claude/workflow/scripts/contracts-verify.ts`, keep `contracts:verify` / `framework:verify` as the entrypoint, leave runtime checks in their existing owners (handoff schema hook, `test-verify` subroutines, deterministic deliverable verification, skill-gate scripts), and land block-mode verification together with the full all-surfaces backfill in the same PR. The mechanism debate is closed. The real implementation forks are five, and I concede Codex on four of them because my initial position drifted from the synthesized `planning/plan.md` that I had to re-read in the active worktree.

### 1. Section heading and sub-table shape — concede

Codex's independent position uses `## Phase Contracts` with three sub-tables (`### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`). My initial position used `## Contract Coverage` with two sub-tables and encoded "no blocking contract" as one fake advisory row with `produced_by`/`consumed_by: none`. Codex is right and I was wrong. The synthesized `planning/plan.md` Fork 1 locked the name as `## Phase Contracts` and Fork 1 + Deliverable 2 locked the three-sub-table shape. Beyond the planning lock, Codex's `phase | reason_no_blocking_contract` table for the third sub-table delivers a property my two-table shape cannot: the verifier can prove every blueprint phase in frontmatter `phases:` is classified by checking that each phase name appears either in `### Blocking`, `### Advisory`, or the no-blocking table's `phase` column. My single-fake-advisory-row approach lets a 10-phase blueprint hide an unclassified boundary behind one placeholder row. The implementation should adopt Codex's three-table shape and the verifier should enforce per-phase classification surjection across the three tables.

### 2. `blocks_at_kind` enum, `skill-gate-script` evidence predicate, and `framework-overview.md` — concede

Three more concrete drifts from the synthesized planning brief that Codex's independent position has right and mine does not:

- **`blocks_at_kind` enum**: synthesized planning Fork 4 locked `phase | checkpoint | hook | verification-phase | skill-gate-script | framework-verify-script`. My `CROSS_CHECK_MATRIX` constant in Step 2 dropped `checkpoint`. Restore it. The implementation also needs a `deterministic-deliverable-verification` → `phase` row that covers blueprint phases whose deliverables verification fires after, and the `checkpoint` kind has to exist for any future row that wants to block at the checkpoint boundary.
- **`skill-gate-script` evidence predicate**: synthesized planning Fork 4 explicitly listed both `.claude/skills/<skill>/scripts/` and `.claude/workspaces/<workspace>/<package>/scripts/` as legal owner paths. My `evidence_predicate` regex `^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\/` covers only the first. The satellite-network workspace ships `scripts/orchestrator-wrapper.ts` under `.claude/workspaces/seo/satellite-network/scripts/` and the planning brief Deliverable 7 explicitly requires evidence rows pointing at it. Widen the predicate to accept both prefixes.
- **`.claude/docs/framework-overview.md` update**: synthesized planning Workstream A line 222 requires "a one-paragraph mention to `.claude/docs/framework-overview.md` near the verification description." My Workstream A explicitly excluded that file with prose justifying it ("phase-boundary coverage is an authoring discipline, not an end-to-end overview concept"). That was a planning regression. Restore the one-paragraph framework-overview.md update to the docs trio.

### 3. Import-safe report API + dedicated hook test placement — concede

Codex's Step 1 calls for refactoring `contracts-verify.ts` into an exported typed report function plus a thin CLI wrapper before adding the new rule, mirroring how `.claude/hooks/scripts/scan-skill-shape.ts` exports `scanRepo()` and how `.claude/hooks/tests/test-scan-skill-shape.ts` consumes it without triggering the CLI path. Codex is right and my `--fixtures` argv flag is wrong. Two reasons:

- Host-codebase parity: the import-safe `scanRepo()` + `test-scan-skill-shape.ts` split is the established pattern for static framework scanners; `contracts-verify.ts` is the outlier because it currently calls `main()` at import time. The implementation should make `contracts-verify.ts` match the scanner pattern in the same PR, both because it's idiomatic and because the test path becomes self-evident.
- Invocation-shape parsimony: appending `&& bun .claude/workflow/scripts/contracts-verify.ts --fixtures` to the `framework:verify` chain in `package.json` creates a parallel invocation of the same script with different argv semantics. Codex's pattern uses one runtime entrypoint (`bun run contracts:verify`) and one test entrypoint (`bun run hooks:selftest` or whichever target wraps `.claude/hooks/tests/test-*.ts`). Fewer entrypoints, easier to remember, no `package.json` script-chain edit.

So: drop the `--fixtures` flag, drop the framework:verify chain extension, and put fixture coverage in a new `.claude/hooks/tests/test-contracts-verify.ts` that imports the refactored report API. The fixture sub-folder organization I proposed under `.claude/workflow/scripts/fixtures/contract-coverage/` is fine — it's purely the runner shape and entrypoint that need to change.

### 4. The `-` sentinel for not-applicable artifact cells — concede

Codex's Step 4 uses `-` as the explicit "not applicable" sentinel for artifact cells when the promise is purely phase-to-phase. I left those cells empty (an empty cell between two pipes). Codex's sentinel is parser-friendlier: an empty cell is ambiguous between "missing column" and "intentional absence." Adopt `-` and require it in every artifact column when the promise is pure phase-to-phase, with the verifier rejecting truly empty cells. The pairing rule stays: `source_artifact` and `consumer_artifact` are either both real repo-relative paths or both `-`.

### 5. Stale `implementation/plan.md` — concede with action

Codex's Risk #5 flags that `implementation/plan.md` in the worktree still carries "Pending planning synthesis" placeholders in its Scope, Deliverables, Ordered Execution Structure, Regression Checklist, Rollout Notes, and Done Means sections. I missed this. The planning brief is fully synthesized in the worktree (all five forks resolved at `planning/plan.md:128-214`), so the implementation brief should be rewritten in lock-step before either consultant pass is taken as the final word. The implementation-synthesis pass owns that rewrite — it has to reconcile both consultant positions, the synthesized planning decisions, and the stale-placeholder cleanup in one canonical brief. My initial position should not have been authored against a brief that still said "Provisional pending planning synthesis."

### 6. Where Codex's independent position needs adjustment

Two narrower points where my position holds:

- **`failure_code` global uniqueness rule.** I required `failure_code` to be unique across the framework (the verifier maintains a global Set as it walks all blueprints and rejects duplicates). Codex's independent position requires only `UPPER_SNAKE_CODE` formatting, not uniqueness. The synthesized planning brief is silent on cross-blueprint uniqueness. Recommend keeping the uniqueness rule because failure codes are the operator-facing identifier for "what broke and where" — duplicates across blueprints would defeat the point. Easy to encode (one `Set<string>` in the report function). Easy to remove later if it proves over-strict.
- **Backfill ordering.** Codex's Step 8 batches blueprints by workspace (global → website+landing-pages → seo → pitch → satellite-network+pitch specials). My Step 6 sequences one blueprint per commit, smallest blueprint first, satellite-network and client-pitch last. Both honor the single-PR block-mode landing. The per-blueprint-commit approach makes regression bisection trivial when the verifier fires on an existing row mid-PR review. The workspace-batch approach makes review chunks larger and friendlier to grep when comparing blueprints inside the same workspace. This is a stylistic call for the synthesis pass; neither is wrong.

### 7. Net synthesis input

Lock the following for the implementation execution brief:

- Section heading is `## Phase Contracts`. Sub-tables are `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract`, with the third sub-table shaped as `phase | reason_no_blocking_contract`.
- Verifier proves every blueprint phase in frontmatter `phases:` appears in exactly one of the three sub-tables (per-phase classification surjection).
- `blocks_at_kind` enum is `phase | checkpoint | hook | verification-phase | skill-gate-script | framework-verify-script` per the synthesized planning Fork 4 matrix; `CROSS_CHECK_MATRIX` mirrors that matrix exactly.
- `skill-gate-script` evidence predicate accepts both `.claude/skills/<skill>/scripts/` and `.claude/workspaces/<workspace>/<package>/scripts/`.
- Artifact cells use `-` as the explicit "not applicable" sentinel; truly empty cells are rejected; `source_artifact` and `consumer_artifact` are paired (both real paths or both `-`).
- Refactor `contracts-verify.ts` into exported report API + thin CLI wrapper as the first commit, then add the new rule.
- Fixture coverage lives in `.claude/hooks/tests/test-contracts-verify.ts` (or the directory the host uses for `test-scan-skill-shape.ts` analogues), not behind a `--fixtures` argv flag. No `package.json` script-chain edit for the fixture lane.
- Docs trio update is `concepts.md` + `llm-context.md` + `framework-overview.md` (one paragraph each); the global blueprint template gets the `## Phase Contracts` scaffold with all three sub-tables.
- `failure_code` uniqueness is global across the framework; the verifier maintains a `Set<string>` while walking.
- The implementation synthesis pass rewrites `implementation/plan.md` from its current "Pending planning synthesis" placeholders into a canonical execution brief that mirrors the synthesized planning decisions before any execution work begins.

Decide at synthesis:

- **Backfill sequencing** — per-blueprint commit (Claude) vs per-workspace batch (Codex). Both honor single-PR block-mode landing; this is a stylistic choice.
- **Sibling-retirement matrix location** — `.claude/workflow/scripts/contract-coverage-sibling-matrix.md` (Claude, durable framework doc) vs issue-local merge-readiness notes (implicit in Codex's "after the live backfill proves which rows are…"). Both honor the no-`issues/`-runtime-reads rule because the matrix is human evidence, not verifier input.

## Addendum Log

- 2026-05-22: Placeholder created during portable seed import.
- 2026-05-22: Initial independent implementation position written. Anchors grounded: planning/plan.md (decision leans + open implementation forks), `.claude/docs/reference-index.md` (file map), `.claude/workflow/scripts/contracts-verify.ts` (extension target), `.claude/hooks/scripts/scan-skill-shape.ts` (host-codebase markdown-walker pattern), `package.json` (framework:verify chain), `.claude/workspaces/global/blueprints/_template.md` (template scaffold target), `.claude/workspaces/website/blueprints/national-brand-website.md` (representative blueprint shape), `.claude/workspaces/seo/blueprints/satellite-network.md` (workspace-runtime surface case), `.claude/workflow/orchestrator/handoff-schema.md` (handoff contract boundary), `.claude/workflow/orchestrator/verification.md` (deterministic verification layer), `.claude/workflow/skill-shape-contract.md` (registration patterns), `.claude/docs/validation.md` (enforcement layer inventory), `.claude/skills/test-verify/SKILL.md` (verification-phase shape), `.claude/hooks/validation/validate-handoff-schema.ts` (validator pattern reference).
- 2026-05-22: Wrote Claude implementation rebuttal addendum against Codex's independent implementation position in the active worktree. Conceded section heading (`## Phase Contracts`), three-sub-table shape with `phase | reason_no_blocking_contract` no-blocking table, `blocks_at_kind` enum restoration of `checkpoint`, broader `skill-gate-script` evidence predicate for workspace-package scripts, framework-overview.md update restoration, import-safe report API + dedicated hook test placement, `-` sentinel for not-applicable artifact cells, and `implementation/plan.md` synthesis-staleness flag. Held on `failure_code` global uniqueness; deferred backfill sequencing and sibling-matrix location to synthesis.
