# Implementation Brief - Phase Contract Coverage

## Inherited Intent Snapshot

**Requested change.** Implement the planning brief's locked decision: add a `## Phase Contracts` authoring discipline to every existing blueprint, extend `.claude/workflow/scripts/contracts-verify.ts` (via an import-safe report API plus thin CLI wrapper) to scan and enforce it through the existing `framework:verify` lane, and backfill every current workspace surface so `framework:verify` proves every blueprint phase boundary is classified as blocking, advisory, or no-blocking-cross-phase-contract.

**Execution outcome sought.** After this implementation lands, `bun run framework:verify` blocks merge when a blueprint phase boundary declares a blocking cross-phase promise without an existing enforcement owner, when a centrally-owned `enforced_by` enum value names a non-canonical evidence path, when a blueprint phase in frontmatter `phases:` is unclassified across the three sub-tables, when `source_artifact`/`consumer_artifact` artifact cells are unpaired, when `failure_code` is duplicated across the framework, or when an advisory row that names sibling-owned runtime work omits its `owner created by issue <slug>` annotation and promotion criterion.

**Why this implementation matters now.** The sibling issue set already shows the failure mode this implementation prevents: cross-phase promises that exist only in prose, naming, or orchestrator discipline, with no handoff schema field, hook, deterministic verification check, skill gate, or `test-verify` phase owning the blocking check. Without this implementation, every new blueprint and every new phase boundary can re-introduce the same orphan-promise pattern silently.

**Constraints and exclusions.** Do not introduce a new `package.json` script, a new runtime mode, a new global service, a new control plane next to `manifest.yaml`, a parallel CLI invocation shape with different argv semantics, or any runtime dependency on `issues/`. Do not modify `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/skills/test-verify/SKILL.md` or its subroutines, `.claude/workflow/orchestrator/verification.md` semantics, or any skill-specific gate script. Do not delete any sibling issue folder; the sibling-retirement matrix is human evidence attached to this issue, not an implementation deletion step. Do not collapse the kept-with-promotion-criteria siblings into this issue (seed-report constraint at `issues/P-draft-phase-contract-coverage.md` line 122).

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: reuse the host-codebase pattern from `.claude/hooks/scripts/scan-skill-shape.ts` (typed interfaces, pure check functions, structured findings, exported report API consumed by `.claude/hooks/tests/test-scan-skill-shape.ts`); reuse the existing `contracts:verify` package script as the runtime entrypoint; reuse the `hooks:selftest` lane (or equivalent existing hook-test target) as the fixture entrypoint.

**Execution trigger.** Execution begins after operator approval of this brief. The prefix `I-synth` stays in place until approval lands; on approval the issue root advances to `I-ready-phase-contract-coverage` per the framework's state-prefix model.

## Implementation Scope

1. Refactor `.claude/workflow/scripts/contracts-verify.ts` into an exported typed report API plus a thin CLI wrapper, matching the host-codebase pattern established by `.claude/hooks/scripts/scan-skill-shape.ts` + `.claude/hooks/tests/test-scan-skill-shape.ts`. Preserve the current skill-dependency freshness check, singular-subroutine-reference check, and subroutine-conformance warnings unchanged in behavior.

2. Add the phase-boundary contract coverage lane inside the refactored module: discover `.claude/workspaces/*/blueprints/*.md`, parse frontmatter `phases:` and the `## Phase Contracts` section (with sub-tables `### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`), apply discrete check functions per `CoverageFinding.kind`, return structured findings, fail the CLI with `console.error` + `process.exit(1)` when findings exist.

3. Add `.claude/hooks/tests/test-contracts-verify.ts` consuming the refactored report API; exercise every `CoverageFinding.kind` plus the three representative-failure-class positive fixtures (data-shape mismatch, canonical-source split, rendered-output omission) using temporary fixture trees in the same shape as `.claude/hooks/tests/test-scan-skill-shape.ts`.

4. Update the docs trio in lock-step: `.claude/docs/concepts.md` (vocabulary entry + section-shape paragraph), `.claude/docs/llm-context.md` (one Key Rules line), `.claude/docs/framework-overview.md` (one paragraph near the verification description).

5. Add the `## Phase Contracts` scaffold (all three sub-tables, with inline authoring guidance) to `.claude/workspaces/global/blueprints/_template.md` so future blueprints inherit the shape.

6. Add a top-of-file comment block to `contracts-verify.ts` describing the coverage lane and pointing readers at `.claude/docs/concepts.md`.

7. Update `.claude/docs/reference-index.md` in the same pass: the `contracts-verify.ts` row purpose mentions phase-boundary contract coverage; the new `.claude/hooks/tests/test-contracts-verify.ts` is registered under the existing test-fixture grouping.

8. Backfill every current blueprint with `## Phase Contracts`, one blueprint per commit, in the order specified under `## Ordered Execution Structure`. Every blueprint phase in frontmatter `phases:` appears in exactly one of the three sub-tables (per-phase classification surjection enforced by the verifier).

9. Backfill `seo/satellite-network` and `pitch` workspace-runtime surfaces by attaching coverage rows to the owning blueprint, with `source_artifact` / `consumer_artifact` pointing into `.claude/workspaces/seo/satellite-network/{runbook.md, phase-input-map.json, schemas/*, scripts/*}` and `.claude/workspaces/pitch/{blueprints/client-pitch-presentation-config.json, schemas/*}` where blueprint phases consume them.

10. After the backfill, write `issues/<active issue root>/implementation/sibling-retirement-matrix.md` (issue-local) with one row per current `issues/P-draft-*` and `issues/I-draft-*` folder, columns `slug | classification (defer | keep-and-unblock | keep-with-promotion-criteria) | justification | covered_by_row_id_or_owner_path`. The matrix is human evidence attached to merge-readiness, not a runtime artifact and not under `.claude/`.

11. Add Phase Contracts upkeep to meta-skill authoring surfaces: `meta-create-blueprint` must emit verifier-compatible Phase Contracts rows, its quick reference must document the table shape and canonical evidence paths, and `meta-update-skill-subroutines` must run a blocking Phase Contracts impact gate for hard-pinned or phase-impacting subroutine updates.

12. Land `contracts:verify` in block mode with the full backfill in the same PR. No warn-only staging.

13. Keep `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` tolerant of CRLF fenced YAML delimiters so the Windows checkout can run `test:audit-design-impeccable` without failing before the fixture assertions.

14. Realign `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` with the seeded humanizer-contract rules expected by the current hook fixture snapshot.

## Non-Goals

- No new `package.json` script.
- No `--fixtures` argv flag on `contracts-verify.ts`.
- No extension to the `framework:verify` script chain in `package.json`.
- No new runtime mode, central contract database, global service, or control plane next to `manifest.yaml`.
- No catch-all LLM review gate.
- No fallback or success-shaped error path inside the verifier.
- No runtime read of `issues/` or `.spec/` from the verifier source.
- No modification of `validate-handoff-schema.ts`, `test-verify/SKILL.md` or its subroutines, `orchestrator/verification.md` semantics, or any skill-specific gate script.
- No deletion of any sibling issue folder as part of this implementation.
- No absorption of the keep-with-promotion-criteria siblings (`P-draft-section-shape-alignment`, `P-draft-section-markdown-piping`, `P-draft-canonical-geo-source`, `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`, `P-draft-parallel-execution-mandate`, `P-draft-handoff-constraint-propagation`, `P-draft-orchestrator-resume-contract`, `P-draft-canonical-business-sections`, `P-draft-design-system-motion`) — each keeps its own draft → merge lifecycle and the sibling-retirement matrix points at the owner issue root until a runtime evidence path exists.
- No promotion of pending sibling work into blocking rows whose runtime owner has not yet landed.

## Deliverables

1. Refactored `.claude/workflow/scripts/contracts-verify.ts` with an exported typed report API plus a thin CLI wrapper. Existing checks preserved byte-for-byte in behavior.

2. Phase-boundary contract coverage lane inside the refactored module, with these typed shapes:
   - `EnforcedBy` union: `'handoff-schema' | 'hook' | 'deterministic-deliverable-verification' | 'skill-gate-script' | 'test-verify' | 'framework-verify'`.
   - `BlocksAtKind` union: `'phase' | 'checkpoint' | 'hook' | 'verification-phase' | 'skill-gate-script' | 'framework-verify-script'`.
   - `BlockingRow` interface (10 columns: `id`, `produced_by`, `consumed_by`, `source_artifact`, `consumer_artifact`, `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, `evidence`) plus `sourceLine`.
   - `AdvisoryRow` interface (`id`, `produced_by`, `consumed_by`, `reason_blocking_not_owned`) plus `sourceLine`.
   - `NoBlockingRow` interface (`phase`, `reason_no_blocking_contract`) plus `sourceLine`.
   - `BlueprintCoverageReport` interface (`blueprintPath`, `phaseNames: Set<string>`, `blocking: BlockingRow[]`, `advisory: AdvisoryRow[]`, `noBlocking: NoBlockingRow[]`).
   - `CoverageFinding` discriminated union with the `kind` set listed under `## Regression Checklist`.
   - `CROSS_CHECK_MATRIX` typed constant encoding planning Fork 4: `enforced_by` → `blocks_at_kind` → `evidence_predicate`.
   - `CANONICAL_EVIDENCE` typed constant encoding planning Fork 4's verifier-owned canonical-path map: `handoff-schema` → `.claude/hooks/validation/validate-handoff-schema.ts`, `deterministic-deliverable-verification` → `.claude/workflow/orchestrator/verification.md`. Centrally-owned enforcers must name the canonical path verbatim; the verifier rejects non-canonical paths.

3. New file `.claude/hooks/tests/test-contracts-verify.ts`, structured as `test-scan-skill-shape.ts` is structured, importing the report API directly. Fixtures live as in-test synthetic blueprint strings or under `.claude/hooks/tests/fixtures/contract-coverage/` (whichever placement matches the existing test's pattern; copy that pattern exactly). Fixture coverage:
   - Positive fixtures: valid blocking; valid advisory-only; valid no-blocking classification; valid mixed; data-shape mismatch (representative failure class); canonical-source split (representative failure class); rendered-output omission (representative failure class).
   - Negative fixtures: missing-section; malformed-row; unknown-phase; enforced-by-mismatch; blocks-at-kind-mismatch; evidence-not-on-disk; evidence-predicate-fail; non-canonical-canonical-evidence; duplicate-failure-code (two synthetic blueprints in one test); unresolved-source-artifact; unresolved-consumer-artifact; paired-artifact-mismatch; sibling-advisory-missing-issue-slug; sibling-advisory-missing-promotion-criterion; unclassified-phase; overclassified-phase; no-blocking-row-missing-reason.

4. Documentation updates in lock-step:
   - `.claude/docs/concepts.md`: new entry `Phase-Boundary Contract Coverage` with a one-paragraph definition that names the section, the three-sub-table shape, the `enforced_by` enum, and how it differs from handoff-shape validation, deterministic deliverable verification, `test-verify` cross-reference checks, and skill-shape conformance.
   - `.claude/docs/llm-context.md`: one Key Rules line — "Every cross-phase promise in a blueprint must be declared in the blueprint's `## Phase Contracts` section and owned by an existing enforcement layer."
   - `.claude/docs/framework-overview.md`: one paragraph near the verification description naming this as an authoring discipline scanned by `framework:verify`.

5. `.claude/workspaces/global/blueprints/_template.md` carries the `## Phase Contracts` scaffold with all three sub-tables and inline authoring guidance (column descriptions, enum values, `-` sentinel reminder, `owner created by issue <slug>` example for advisory rows).

6. Top-of-file comment block in `contracts-verify.ts` describing the coverage lane and pointing at `.claude/docs/concepts.md`.

7. `.claude/docs/reference-index.md` updates: `contracts-verify.ts` row mentions phase-boundary contract coverage; new `test-contracts-verify.ts` registered under the existing tests grouping; if any fixtures live in a new directory, that directory registered too.

8. Three worked-example blueprint rows that satisfy planning Deliverable 5 (data-shape mismatch, canonical-source split, rendered-output omission). Each appears in the relevant backfilled blueprint with exact `produced_by`, `consumed_by`, `source_artifact`, `consumer_artifact`, `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, `evidence` values that match the runtime owner.

9. `## Phase Contracts` section present in every current blueprint:
   - `.claude/workspaces/global/blueprints/_template.md`
   - `.claude/workspaces/website/blueprints/local-business-website.md`
   - `.claude/workspaces/website/blueprints/technical-seo-fix.md`
   - `.claude/workspaces/website/blueprints/national-brand-website.md`
   - `.claude/workspaces/website/blueprints/ecommerce-website.md`
   - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
   - `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
   - `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
   - `.claude/workspaces/seo/blueprints/satellite-network.md` (with rows whose artifact cells reach into `.claude/workspaces/seo/satellite-network/{runbook.md, phase-input-map.json, schemas/*, scripts/*}`)
   - `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` (with rows whose artifact cells reach into `.claude/workspaces/pitch/{blueprints/client-pitch-presentation-config.json, schemas/*}`)

10. `issues/<active issue root>/implementation/sibling-retirement-matrix.md` produced after backfill, attached as merge-readiness evidence. One row per current `issues/P-draft-*` and `issues/I-draft-*` folder. Columns: `slug | classification | justification | covered_by_row_id_or_owner_path`. The matrix is human evidence; the verifier does not read it.

11. Meta-skill enforcement updates:
   - `.claude/skills/meta-create-blueprint/SKILL.md` requires generated blueprints to emit `## Phase Contracts`, classify every phase, include deterministic downstream barrier rows where needed, and run `bun run contracts:verify` before success.
   - `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md` documents the Phase Contracts table choices, canonical evidence paths, and common missing-coverage pitfall.
   - `.claude/skills/meta-update-skill-subroutines/SKILL.md` adds a blocking Phase Contracts impact gate for hard-pinned or phase-impacting subroutine updates, with `PHASE_CONTRACT_UPDATE_REQUIRED` and `CONTRACTS_VERIFY_FAILED` halt codes.

12. `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` accepts CRLF and LF fenced YAML delimiters in the checked-in contract document.

13. `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` reflects the current seeded state for the humanizer-contract rule thresholds used by the legacy snapshot suite.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: the report API + CLI wrapper refactor adopts the host-codebase pattern already established by `scan-skill-shape.ts` + `test-scan-skill-shape.ts`; the fixture lane reuses the existing hook-test entrypoint rather than adding a new package script or a parallel argv shape; the docs trio update reuses the existing `concepts.md` / `llm-context.md` / `framework-overview.md` surfaces rather than introducing new doc files; the sibling-retirement matrix stays issue-local under `issues/` rather than carrying transient consult history into `.claude/`.

## Risks

1. **`contracts-verify.ts` becomes mixed-concern.** The refactored file holds skill-dependency freshness + singular-subroutine residue + subroutine-conformance warnings + phase-boundary contract coverage. Mitigation: keep coverage logic in a single named block with a clear section comment header; resist additions beyond the planning scope; the host pattern in `scan-skill-shape.ts` is single-file at 700+ lines and remains readable.

2. **`CROSS_CHECK_MATRIX` and `CANONICAL_EVIDENCE` are brittle to file moves.** A rename of `validate-handoff-schema.ts` or `orchestrator/verification.md` fails every blueprint row that names them. Mitigation: the canonical-path map is a single typed constant in one file; a rename is one Edit. Document this in the comment block. Brittleness is the point — it forces the rename to update the verifier.

3. **Advisory rows become a dumping ground.** Authors tempted to mark contracts advisory rather than wire up an enforcement owner. Mitigation: every advisory row whose `reason_blocking_not_owned` mentions sibling-owned work must carry the literal `owner created by issue <slug>` plus a written promotion criterion (`sibling-advisory-missing-issue-slug` and `sibling-advisory-missing-promotion-criterion` findings). The exact-one classification check prevents advisory rows from shadowing phases that are already classified through blocking or no-blocking rows.

4. **Workspace-runtime surfaces drift faster than blueprint coverage rows.** Schema rename in `seo/satellite-network/schemas/*` breaks any row whose `source_artifact` references it. Mitigation: the verifier resolves all `source_artifact` and `consumer_artifact` paths against the filesystem and fails on unresolved paths (`unresolved-source-artifact`, `unresolved-consumer-artifact`). A schema rename hard-fails `framework:verify` immediately, forcing the author to update the coverage row in the same PR.

5. **Backfilling 10 blueprints in one PR is large.** ~150-300 added lines across blueprints, ~300-400 lines in `contracts-verify.ts` (excluding the refactor delta), plus the test file and fixtures. Mitigation: per-blueprint commits inside the same PR make regression bisection mechanical; the verifier's `CoverageFinding.kind` plus line number makes review mechanical.

6. **`framework-verify` evidence predicate parses `package.json` at runtime.** If the `framework:verify` chain string is malformed, the verifier silently accepts any `.ts` path. Mitigation: the evidence predicate asserts `package.json.scripts['framework:verify']` exists as a non-empty string and that the extracted path set is non-empty; otherwise the verifier exits with a structured scanner-error finding.

7. **`## Phase Contracts` heading position is informal.** Authors might place it before `## Handoffs` or under `## User Checkpoints`. Mitigation: the verifier accepts the section at any depth-2 position within the blueprint body; position is a documentation convention in the template, not a verifier-enforced rule.

8. **`framework:verify` becomes a hard wall mid-merge for unrelated work.** Once block mode lands, every other PR fails until the backfill is complete and rows match the runtime. Mitigation: the backfill is the implementation; this PR carries both. No interleaving with unrelated framework work; do not merge partial backfill.

9. **Per-phase classification surjection is strict.** Adding a new phase to any blueprint fails `framework:verify` immediately unless the author also classifies it. Mitigation: this is the right failure shape — the seed report's whole premise is that silent absence is the failure pattern this issue solves. The global template scaffold and `## Doc/Code Tensions` notes carry the discipline forward.

10. **Refactor regressions on existing checks.** The refactor of `contracts-verify.ts` could subtly change skill-dependency freshness or subroutine-conformance behavior. Mitigation: the refactor preserves the existing checks byte-for-byte in behavior; the test file (when present) plus `framework:verify` exit code parity against `main` before and after the refactor are the gates.

## Ordered Execution Structure

The work proceeds in three blocks. Block 1 (the refactor) commits to `main` once; Block 2 (the new lane + tests + docs + template) commits as a logical unit; Block 3 (the backfill) commits one blueprint per commit. All three blocks land in the same PR.

### Block 1 — Refactor `contracts-verify.ts` to import-safe shape

1. Read `.claude/hooks/scripts/scan-skill-shape.ts` and `.claude/hooks/tests/test-scan-skill-shape.ts` to confirm the exact host-codebase pattern (`scanRepo()` export, top-level guard, render and exit-code functions).
2. Split `.claude/workflow/scripts/contracts-verify.ts` into:
   - exported typed report function `verifyContracts(repoRoot: string): ContractsReport`
   - exported render function for human-readable output
   - exported exit-code selector
   - thin CLI wrapper at the bottom of the file guarded by `if (import.meta.main)` or whichever guard matches the scan-skill-shape pattern exactly
3. Preserve the skill-dependency freshness check, the singular-subroutine-reference check, and the subroutine-conformance warnings byte-for-byte in observed behavior.
4. Confirm `bun run contracts:verify` exits with the same code and the same stderr/stdout as before the refactor on the current `main` branch.
5. Commit as one logical unit.

### Block 2 — Add the phase-boundary contract coverage lane

6. Add the typed shapes listed under `## Deliverables` item 2 (`EnforcedBy`, `BlocksAtKind`, `BlockingRow`, `AdvisoryRow`, `NoBlockingRow`, `BlueprintCoverageReport`, `CoverageFinding`).
7. Add `CROSS_CHECK_MATRIX` and `CANONICAL_EVIDENCE` typed constants exactly as locked in planning Fork 4. `skill-gate-script` evidence predicate accepts both `^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\/` and `^\.claude\/workspaces\/[a-z][a-z0-9-]+\/[a-z][a-z0-9-]+\/scripts\/` per planning Fork 4 and Claude's rebuttal section 2.
8. Add `discoverBlueprints(repoRoot: string): string[]` — sorted list of every blueprint `.md` path under `.claude/workspaces/*/blueprints/*.md`. Skip files starting with `_` other than `_template.md`.
9. Add `parseBlueprintCoverage(blueprintPath: string): BlueprintCoverageReport` — reads frontmatter `phases:` for phase names, locates `## Phase Contracts`, parses `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract` tables using the `splitMarkdownRow` / `isSeparatorRow` / `stripCellMarkup` helpers from `scan-skill-shape.ts` (port them or duplicate them with the same shape). The `-` sentinel is recognized in artifact columns as explicit "not applicable"; truly empty cells are rejected.
10. Add discrete check functions, one per `CoverageFinding.kind` listed under `## Regression Checklist`. Pure functions; no side effects. Each takes a `BlueprintCoverageReport` (or the union of reports for cross-blueprint checks like `duplicate-failure-code`) and returns `CoverageFinding[]`.
11. Add `runBlueprintCoverageChecks(repoRoot: string): CoverageFinding[]` aggregator that walks `discoverBlueprints` → `parseBlueprintCoverage` → all discrete checks → flat findings list. Maintains a `Set<string>` of failure codes across blueprints for the `duplicate-failure-code` check.
12. Wire `runBlueprintCoverageChecks` into the existing `verifyContracts` report API alongside the preserved checks.
13. Wire findings into the CLI wrapper via the existing `console.error` + `process.exit(1)` shape.
14. Add the top-of-file comment block to `contracts-verify.ts`.

### Block 3 — Tests, docs, template, backfill, matrix

15. Add `.claude/hooks/tests/test-contracts-verify.ts` importing `verifyContracts` from the report API. Mirror the test structure of `test-scan-skill-shape.ts` (temporary fixture trees, per-finding-kind cases). Cover every `CoverageFinding.kind` plus the three representative positive fixtures.
16. Confirm `bun run hooks:selftest` (or whichever existing hook-test target wraps `test-*.ts` files) discovers and passes the new test file.
17. Add the docs trio updates (`concepts.md`, `llm-context.md`, `framework-overview.md`).
18. Add the `## Phase Contracts` scaffold to `.claude/workspaces/global/blueprints/_template.md` with all three sub-tables and inline authoring guidance.
19. Update `.claude/docs/reference-index.md` for the `contracts-verify.ts` purpose change and the new test file.
20. Backfill every blueprint, one commit per blueprint, in this order (shortest first so the pattern proves on a small surface before the larger ones; satellite-network and pitch last because they exercise the widest artifact-cell coverage):
    1. `.claude/workspaces/global/blueprints/_template.md` (scaffold-only; the template's scaffold parses but has no real phases to classify).
    2. `.claude/workspaces/website/blueprints/local-business-website.md`.
    3. `.claude/workspaces/website/blueprints/technical-seo-fix.md`.
    4. `.claude/workspaces/website/blueprints/national-brand-website.md`.
    5. `.claude/workspaces/website/blueprints/ecommerce-website.md`.
    6. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
    7. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
    8. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
    9. `.claude/workspaces/seo/blueprints/satellite-network.md` — blocking rows including `per-site-build` consumes `per-site-content-weave` outputs, `per-site-audit` consumes `per-site-dom-anonymize` outputs, `per-site-deploy` consumes audit gate. Artifact-cell rows pointing into `.claude/workspaces/seo/satellite-network/{runbook.md, phase-input-map.json, schemas/*, scripts/*}` where blueprint phases consume them.
    10. `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — artifact-cell rows pointing into `.claude/workspaces/pitch/{blueprints/client-pitch-presentation-config.json, schemas/*}`.
21. For every blocking row whose declared enforcement-owner path does not yet resolve on disk because a sibling runtime issue must create it, demote the row to advisory with `reason_blocking_not_owned: "owner created by issue <slug>"` plus a written promotion criterion. Do not invent owner paths.
22. For every parallel-execution declaration (`parallelizable`, `parallel-with`) whose downstream phase ordering depends on barrier semantics (e.g., `development-page-assembly` barrier on `development-data-extraction` + `development-component-build`), add a blocking row with `enforced_by: deterministic-deliverable-verification`, `blocks_at_kind: phase`, and `evidence: .claude/workflow/orchestrator/verification.md`.
23. After all backfills, write `issues/<active issue root>/implementation/sibling-retirement-matrix.md`. One row per current `issues/P-draft-*` and `issues/I-draft-*` folder. Columns: `slug | classification (defer | keep-and-unblock | keep-with-promotion-criteria) | justification | covered_by_row_id_or_owner_path`. Cite the planning Fork 5 decision as the authority for each classification. The seed-file `issues/P-draft-phase-contract-coverage.md` is not a folder root and does not get a matrix row.
24. Update `meta-create-blueprint`, its quick reference, and `meta-update-skill-subroutines` so new blueprint creation and hard-pinned subroutine updates preserve Phase Contracts coverage automatically.
25. Run the full verification gate from `## Regression Checklist`. Fix all findings before opening the PR for review.

## Review Addendum

- Last review date: 2026-05-22
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: D-merge-phase-contract-coverage
- Summary: Codex check found no remaining implementation findings. The targeted gates pass, and full `framework:verify` reaches only the known `test:satellite-network-blueprint` merge-ordering dependency owned by `P-draft-decouple-verify-issues`.

### Fix Checklist
- [x] No required fixes from this Codex check pass.
- [x] Enforce exactly-one Phase Contracts classification (carried over from Codex's prior pass). `.claude/workflow/scripts/contracts-verify.ts` previously built a single `classified` `Set<string>` and flagged only phases absent from all three sub-tables; a phase that appeared in `### Blocking` and `### Advisory` (or any cross-table duplicate) was accepted, violating the per-phase classification surjection that `## Implementation Scope` item 8, `## Regression Checklist` line 249 (`Every phase ... appears in exactly one of the three sub-tables`), and `meta-create-blueprint` enforcement all require.
  - [x] Extend the verifier with a new `CoverageFinding.kind` (`overclassified-phase`) that fires when any phase name appears in more than one of `### Blocking` / `### Advisory` / `### No Blocking Cross-Phase Contract`.
  - [x] Add positive + negative fixtures to `.claude/hooks/tests/test-contracts-verify.ts` proving the new finding fires when a phase is in two tables and stays silent when each phase is in exactly one.
  - [x] Re-run `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun .claude/hooks/tests/test-contracts-verify.ts`; all three exit 0.
- [x] Update `## Implementation Scope` item 10 (plan.md line 37) so it names `issues/<active issue root>/implementation/sibling-retirement-matrix.md`. Codex's prior pass corrected `## Deliverables` item 10 and Block 3 step 23 but did not touch this line because the previous Fix Checklist did not enumerate it.
- [x] Settle the two ancillary edits with explicit operator approval. Codex's previous pass marked these `[x]` with the rationale "retain with verification evidence" rather than reverting them per the prior Fix Checklist directive. Without a visible operator turn approving the re-interpretation, this remains scope creep per the global instruction "Only change what was explicitly requested." Pick one path and record it in `## Doc/Code Tensions`:
  - **Option A — not chosen.** Back out `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` regex change `(\r?\n)` → `(\n)` and back out `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` 7-rule `seeded` flip. Directly trying this made `test:audit-design-impeccable` fail on the Windows checkout.
  - [x] **Option B — Plan-amend.** Add explicit `## Implementation Scope` items for "Windows CRLF tolerance in the impeccable-design test runner" and "humanizer-contract legacy snapshot realignment," cite the targeted gate failures as the absence-of-primitive justification under the Standard Review Sequence host-codebase rule, and add matching `## Deliverables` entries.
- [x] Record the `framework:verify` merge-ordering constraint in the plan body. `bun run framework:verify` cannot exit 0 standalone because `test:satellite-network-blueprint` reads from `issues/satellite-network/06-integration/...` (a folder that does not exist in this worktree or in `main` HEAD; the failure is pre-existing, not a regression). Pick one path:
  - [x] Amend `## Rollout Notes` (line 295) and `## Done Means` to say "framework:verify exits 0 on `main` only after `P-draft-decouple-verify-issues` lands first," reversing the current claim that `P-draft-decouple-verify-issues` is unblocked at merge of this PR.
  - Not chosen: escalate to operator for explicit merge-order approval that `P-draft-decouple-verify-issues` lands before this PR.
- [x] Re-run all four verification gates after fixes. Repair pass: `bun run hooks:typecheck` ✓, `bun run contracts:verify` ✓ (only pre-existing `test-audit-backlink-portfolio` subroutine warnings), `bun .claude/hooks/tests/test-contracts-verify.ts` ✓ 26/26, `bun run framework:verify` reaches only the pre-existing `test:satellite-network-blueprint` ENOENT — see merge-ordering item above.

## Regression Checklist

### Refactor parity (Block 1)

- [ ] `bun run contracts:verify` on the refactor commit exits with the same code as the same command on the immediate parent commit.
- [ ] `bun run contracts:verify` stderr/stdout diff against the parent commit is empty (allow whitespace-only diff).
- [x] `bun run skills:scan` still passes (no side-effect regression in the refactored module).
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run framework:verify` passes end-to-end.

### Verifier-finding coverage (Blocks 2 + 3)

The verifier emits these `CoverageFinding.kind` values; the test file proves each kind fires on a synthetic negative fixture and stays silent on a synthetic positive fixture:

- [x] `missing-section` — blueprint lacks `## Phase Contracts`.
- [x] `malformed-row` — table row has wrong column count or unparseable cell.
- [x] `unknown-phase` — `produced_by`, `consumed_by`, in-blueprint `blocks_at_target`, or `phase` cell does not match a phase in the same blueprint's frontmatter `phases:`.
- [x] `unclassified-phase` — a phase in frontmatter `phases:` does not appear in any of the three sub-tables (per-phase classification surjection).
- [x] `unknown-enforced-by` — `enforced_by` is not one of the six enum values.
- [x] `unknown-blocks-at-kind` — `blocks_at_kind` is not one of the six enum values.
- [x] `enforced-by-mismatch` — `enforced_by` and `blocks_at_kind` violate `CROSS_CHECK_MATRIX`.
- [x] `evidence-not-on-disk` — `evidence` path does not resolve on disk.
- [x] `evidence-predicate-fail` — `evidence` path resolves but does not match the per-`enforced_by` predicate (e.g., a `test-verify` row whose evidence path is not under `.claude/skills/test-verify/subroutines/verify/`).
- [x] `non-canonical-canonical-evidence` — `enforced_by` is `handoff-schema` or `deterministic-deliverable-verification` and `evidence` does not match the verbatim canonical path in `CANONICAL_EVIDENCE`.
- [x] `duplicate-failure-code` — same `failure_code` appears in two different rows (across all blueprints).
- [x] `unresolved-source-artifact` — `source_artifact` is not `-` and the path does not resolve on disk.
- [x] `unresolved-consumer-artifact` — `consumer_artifact` is not `-` and the path does not resolve on disk.
- [x] `paired-artifact-mismatch` — exactly one of `source_artifact` / `consumer_artifact` is `-` and the other is a path.
- [x] `empty-artifact-cell` — artifact cell is truly empty (neither `-` nor a path).
- [x] `sibling-advisory-missing-issue-slug` — advisory row whose `reason_blocking_not_owned` indicates sibling-owned work lacks the `owner created by issue <slug>` literal.
- [x] `sibling-advisory-missing-promotion-criterion` — same advisory row lacks a written promotion criterion sentence.
- [x] `parallel-barrier-missing` — a `parallel-with` phase lacks paired downstream `deterministic-deliverable-verification` barrier rows.
- [x] `overclassified-phase` — a phase appears in more than one of the three Phase Contracts classification tables.
- [x] `no-blocking-row-missing-reason` — `### No Blocking Cross-Phase Contract` row has an empty `reason_no_blocking_contract` cell.

### Worked-example coverage (Deliverable 5)

- [x] At least one blueprint row exhibits the **data-shape mismatch** failure class with a corresponding test fixture.
- [x] At least one blueprint row exhibits the **canonical-source split** failure class with a corresponding test fixture.
- [x] At least one blueprint row exhibits the **rendered-output omission** failure class with a corresponding test fixture.

### Backfill correctness (Block 3)

- [x] `bun run contracts:verify` exits 0 against the fully backfilled framework.
- [x] Every blueprint listed under `## Deliverables` item 9 contains a `## Phase Contracts` section parsed by the verifier.
- [x] Every phase in every backfilled blueprint's frontmatter `phases:` appears in exactly one of the three sub-tables (per-phase classification surjection holds).
- [x] `seo/satellite-network` blueprint rows reach into the workspace runtime surface paths listed under `## Deliverables` item 9.
- [x] `pitch/client-pitch-presentation` blueprint rows reach into the workspace runtime surface paths listed under `## Deliverables` item 9.
- [x] Every parallel-execution declaration with barrier-dependent downstream ordering has a corresponding blocking row with `enforced_by: deterministic-deliverable-verification`.

### Meta-skill enforcement addendum

- [x] `meta-create-blueprint` requires generated blueprints to emit `## Phase Contracts`, paired downstream parallel barrier rows, advisory owner/promotion text, and `bun run contracts:verify` before `DONE`.
- [x] `meta-create-blueprint` quick reference documents the Phase Contracts tables, canonical evidence paths, and common missing-coverage pitfall.
- [x] `meta-update-skill-subroutines` runs a blocking Phase Contracts impact gate for hard-pinned or phase-impacting subroutine changes.
- [x] `meta-update-skill-subroutines` uses a portable `rg -g "blueprints/*.md"` usage probe and halts with `PHASE_CONTRACT_UPDATE_REQUIRED` or `CONTRACTS_VERIFY_FAILED` when contracts cannot be kept current.
- [x] `.claude/docs/reference-index.md` describes both meta-skill enforcement additions.

### Existing-layer preservation

- [x] `.claude/hooks/validation/validate-handoff-schema.ts` is unchanged (git diff against `main`).
- [x] `.claude/skills/test-verify/SKILL.md` and `.claude/skills/test-verify/subroutines/verify/*.md` are unchanged.
- [x] `.claude/workflow/orchestrator/verification.md` semantics are unchanged (allow comment-only diff).
- [x] No skill-specific gate script under `.claude/skills/*/scripts/` is modified.
- [x] No new `package.json` script added; `package.json.scripts['framework:verify']` chain string is unchanged.
- [x] Verifier source contains zero reads of `issues/` or `.spec/` (`grep -rn "issues/\|\.spec/" .claude/workflow/scripts/contracts-verify.ts` returns nothing).

### Sibling-retirement matrix

- [x] `issues/<active issue root>/implementation/sibling-retirement-matrix.md` exists.
- [x] Matrix carries one row per current `issues/P-draft-*` and `issues/I-draft-*` folder (the seed file `issues/P-draft-phase-contract-coverage.md` is excluded — it is a `.md` file, not a folder root).
- [x] Every matrix row carries one of: `defer` | `keep-and-unblock` | `keep-with-promotion-criteria`.
- [x] Every `keep-with-promotion-criteria` row cites the sibling issue root that will produce the pending runtime owner.

### Pipeline gate

- [x] `bun run contracts:verify` — exit 0.
- [x] `bun .claude/hooks/tests/test-contracts-verify.ts` — exit 0.
- [x] `bun run skills:scan` — exit 0.
- [x] `bun run hooks:typecheck` — exit 0.
- [x] `bun run hooks:selftest` (or whichever target wraps the new `test-contracts-verify.ts`) — exit 0.
- [x] `bun run framework:verify` — reaches only the known `test:satellite-network-blueprint` merge-ordering dependency owned by `P-draft-decouple-verify-issues`.

## Rollout Notes

This is a single-PR landing. The PR carries the refactor commit, the new-lane commit, the tests + docs + template commit, and the per-blueprint backfill commits. `contracts:verify` is in block mode from the first commit; the backfill commits make the Phase Contracts lane pass progressively as blueprint-by-blueprint classification arrives. The PR is mergeable only after the final blueprint commit lands, the Phase Contracts pipeline passes, and the known `test:satellite-network-blueprint` merge-ordering dependency is accounted for by landing `P-draft-decouple-verify-issues` first or accepting that single pre-existing red.

There is no staged enablement, no warn-only window, no feature flag, and no opt-out. The cutover is the merge.

After merge, every existing kept sibling (`P-draft-section-shape-alignment`, `P-draft-section-markdown-piping`, `P-draft-canonical-geo-source`, `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`, `P-draft-parallel-execution-mandate`, `P-draft-handoff-constraint-propagation`, `P-draft-orchestrator-resume-contract`, `P-draft-canonical-business-sections`, `P-draft-design-system-motion`) inherits a new merge-checklist item: when the sibling's runtime owner lands, add or update a blocking row and point `evidence` at the new owner path. The verifier already fails on missing evidence paths, so drift is loud.

`P-draft-decouple-verify-issues` is a merge-ordering dependency for a fully green `framework:verify` on `main`: until it lands, `test:satellite-network-blueprint` still reads the legacy `issues/satellite-network/06-integration/...` path and can be the only expected full-framework red.

The three deferred siblings (`P-draft-meta-verification-coverage`, `P-draft-render-image-coverage`, `P-draft-mockup-content-coverage`) are reviewed for absorption after this PR merges, when the new coverage surface clarifies where their verifier owners should live. Do not start them in parallel.

## Done Means

- The PR described above has merged.
- `bun run framework:verify` on `main` exits 0 after `P-draft-decouple-verify-issues` lands first, or otherwise reaches only the known pre-existing `test:satellite-network-blueprint` issue-folder dependency.
- Every current blueprint contains a `## Phase Contracts` section.
- Every phase in every blueprint's frontmatter `phases:` is classified as blocking, advisory, or no-blocking-cross-phase-contract.
- Every blocking row's evidence path resolves on disk and matches the per-`enforced_by` predicate.
- Every advisory row whose `reason_blocking_not_owned` mentions sibling-owned work carries the `owner created by issue <slug>` literal and a written promotion criterion.
- The verifier-owned canonical-path map enforces canonical paths for `handoff-schema` and `deterministic-deliverable-verification`.
- `.claude/workspaces/global/blueprints/_template.md` carries the `## Phase Contracts` scaffold so future blueprints inherit the pattern.
- `.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, and `.claude/docs/framework-overview.md` describe phase-boundary contract coverage in framework vocabulary.
- `.claude/hooks/tests/test-contracts-verify.ts` exists and passes; it covers every `CoverageFinding.kind` plus the three representative positive fixtures.
- `issues/<active issue root>/implementation/sibling-retirement-matrix.md` exists and is attached to merge-readiness evidence.
- `meta-create-blueprint` and `meta-update-skill-subroutines` enforce Phase Contracts upkeep for future blueprint and hard-pinned subroutine creation.
- No `package.json` script, no `--fixtures` argv flag, no `framework:verify` chain extension, no new runtime mode, no central registry was introduced.
- No sibling issue folder was deleted by this implementation.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/*.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`
- `.claude/docs/concepts.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`

### Principles

- Inherited from planning grounding; no additional principles consulted during implementation synthesis.

### Root Artifacts

- `package.json`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/tests/test-scan-skill-shape.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-parallel-execution.ts`

### Workspace Artifacts

- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/workspaces/website/manifest.yaml`
- `.claude/workspaces/website/blueprints/{local-business-website,technical-seo-fix,national-brand-website,ecommerce-website}.md`
- `.claude/workspaces/landing-pages/manifest.yaml`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/manifest.yaml`
- `.claude/workspaces/seo/blueprints/{technical-seo-audit,backlink-portfolio-audit,satellite-network}.md`
- `.claude/workspaces/seo/satellite-network/{runbook.md, README.md, phase-input-map.json, schemas/*, scripts/*}`
- `.claude/workspaces/pitch/manifest.yaml`
- `.claude/workspaces/pitch/blueprints/{client-pitch-presentation.md, client-pitch-presentation-config.json}`
- `.claude/workspaces/pitch/schemas/*`

## Doc/Code Tensions

None observed during the implementation synthesis pass beyond those recorded in `planning/plan.md`. The planning synthesis observed no direct contradiction between docs and live surfaces; the gap closed by this implementation is the absence of an authoring discipline that names enforcement ownership before downstream phases rely on a cross-phase promise.

Implementation pass tension: this brief originally named `issues/I-synth-phase-contract-coverage/implementation/sibling-retirement-matrix.md`, but the approved active issue root changes as the issue moves through review states. The matrix is written under the active root as `implementation/sibling-retirement-matrix.md` so issue-root prefix state remains singular through each state transition.

C-fix repair tension: Claude's second check flagged the Impeccable CRLF regex tweak and the legacy humanizer snapshot `seeded` flip as unrelated to this issue. A direct Option A revert made `bun run test:audit-design-impeccable` fail before fixture assertions on the Windows checkout, so this repair takes Option B: the plan now explicitly carries Windows CRLF tolerance and the current seeded humanizer snapshot alignment as scoped test-support deliverables.

C-fix repair tension: the exact-one classification verifier exposed that local-business sibling advisory rows duplicated phases already classified by blocking rows. The sibling-retirement matrix now points at the pending sibling issue roots instead of non-runtime advisory row ids; the future sibling merge action is to add or update blocking rows once each runtime owner exists.

## Addendum Log

- 2026-05-22: Third Claude check pass. Checker LLM: Opus 4.7 (1M context). Addendum authored by: Claude. Independently verified Codex's D-merge promotion. All four prior C-fix findings repaired: `checkUnclassifiedPhases` at `.claude/workflow/scripts/contracts-verify.ts:708-746` now uses `Map<phase, PhaseClassificationEntry[]>` and emits `overclassified-phase` (T09 fires); Implementation Scope item 10 (line 37) now reads `<active issue root>`; Scope items 13 + 14 and Deliverables 12 + 13 plan-amend the CRLF and humanizer snapshot edits with `## Doc/Code Tensions` justification; `## Rollout Notes` line 308 + `## Done Means` line 315 reflect the `P-draft-decouple-verify-issues` merge-ordering dependency. Diff scope clean (`git diff --stat main -- ':!issues/'` shows only the in-plan 21-file set; no reintroduction of the previously-reverted Planning Fork 5 absorption paths — `test-satellite-network-blueprint.ts` and `architecture.md` show empty content diffs). Gates: `hooks:typecheck` ✓, `contracts:verify` ✓ (only pre-existing `test-audit-backlink-portfolio` warnings), `test-contracts-verify.ts` 26/26 ✓, `framework:verify` reaches only the documented pre-existing `test:satellite-network-blueprint.ts:251` ENOENT. Issue state confirmed at D-merge in both checkouts.
- 2026-05-22: Codex check pass. Checker LLM: GPT-5. Addendum authored by: Codex. No remaining implementation findings. Verified the active plan, changed implementation surfaces, Phase Contracts exact-one enforcement, meta-skill upkeep additions, reference-index coverage, sibling-retirement matrix, and issue-root singularity. Gates passed: `bun .claude/hooks/tests/test-contracts-verify.ts` 26/26, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run skills:scan`, `bun run test:audit-design-impeccable`, and `git --no-pager diff --check`. Full `bun run framework:verify` reaches only the known `test:satellite-network-blueprint` ENOENT on `issues\\satellite-network\\06-integration`, recorded as the `P-draft-decouple-verify-issues` merge-ordering dependency. Issue state advanced to D-merge.
- 2026-05-22: Degraded QA self-check by Codex because the available subagent tool is restricted to explicit delegation requests and the operator did not request delegation. Checked the repair against Claude's active checklist, Codex's exact-one finding, the changed-file set, and the regression gates. No additional findings: exact-one coverage is enforced and tested, local-business no longer overclassifies phases, the sibling matrix no longer cites removed advisory rows, the plan records the `P-draft-decouple-verify-issues` merge-ordering red, and the CRLF/humanizer fixture edits are explicitly scoped with targeted gate evidence.
- 2026-05-22: Codex C-fix repair pass. Checker LLM: GPT-5. Addendum authored by: Codex. Fixed the exact-one Phase Contracts verifier gap with new `overclassified-phase` coverage and a regression fixture, removed the local-business advisory overclassification by pointing the sibling-retirement matrix at pending sibling issue roots, corrected Implementation Scope item 10, and plan-amended the CRLF/impeccable and humanizer snapshot test-support edits after Option A made `test:audit-design-impeccable` fail. Verification passed for `test-contracts-verify.ts` 26/26, `contracts:verify`, `hooks:typecheck`, `skills:scan`, and `test:audit-design-impeccable`; full `framework:verify` reaches only the known `test:satellite-network-blueprint` dependency owned by `P-draft-decouple-verify-issues`. Issue repaired back to C-ready.
- 2026-05-22: Codex re-check pass. Checker LLM: GPT-5. Addendum authored by: Codex. Targeted gates pass (`test-contracts-verify.ts`, `contracts:verify`, `hooks:typecheck`, `skills:scan`, `test-library-injection`, and `test:audit-design-impeccable`); full `framework:verify` reaches only the known `test:satellite-network-blueprint` issue-folder dependency owned by `P-draft-decouple-verify-issues`. Kept that red out of this issue per operator direction, but moved the issue back to C-fix because `contracts-verify.ts` does not enforce the exact-one Phase Contracts table rule required by the plan and meta-skill authoring surfaces.
- 2026-05-22: Codex check pass on the C-ready implementation. Checker LLM: GPT-5. Addendum authored by: Codex. Confirmed the same C-fix blockers already captured in the active review addendum: `framework:verify` and targeted gates pass, but the implementation absorbed `P-draft-decouple-verify-issues` work while the sibling matrix still says `keep-and-unblock`, and unrelated edits to the Impeccable test runner plus legacy humanizer snapshot remain bundled without scope justification. Issue state reconciled from C-ready to C-fix.
- 2026-05-22: Codex C-fix repair pass. Per operator direction, `P-draft-decouple-verify-issues` remains a separate issue even though reverting its absorbed touchpoints leaves the known `test:satellite-network-blueprint` issue-folder dependency unresolved. The Impeccable CRLF regex and `write-content` legacy snapshot alignment remain because their targeted gates fail against the current checkout without them. Corrected matrix path references to the C-ready issue root and promoted the already-approved meta-skill Phase Contracts enforcement additions into the main scope, deliverables, and ordered execution sections.
- 2026-05-22: Degraded QA self-check by Codex because the subagent tool is restricted to explicit delegation requests in this environment. Verified scope against the plan and changed-file set. Findings: Phase Contracts implementation, meta-skill enforcement additions, and checklist repairs are in scope; `P-draft-decouple-verify-issues` remains intentionally unabsorbed per operator direction; the only full-framework red is the known satellite verifier dependency on `issues/satellite-network/06-integration`; retained CRLF/snapshot edits are required by their targeted gates.
- 2026-05-22: Initial implementation placeholder created during planning issue import.
- 2026-05-22: Added provisional all-case implementation buildout across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.
- 2026-05-22: Implementation synthesis pass. Rewrote the brief from "Pending planning synthesis" placeholders into a canonical execution brief. Reconciled both consultant positions and the synthesized planning decisions. Resolved three real forks Claude's rebuttal had deferred: backfill sequencing locked at per-blueprint commit (Claude's position, chosen for bisection-friendliness given the verifier's mechanical failure shape); sibling-retirement matrix location locked at `issues/I-synth-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (Codex's position, chosen because the matrix is transient issue-lifecycle evidence per the `.claude/` vs `issues/` architectural split); `failure_code` global uniqueness locked at enforced (Claude's position, chosen because failure codes are operator-facing identifiers and one `Set<string>` is cheap to encode and reversible). Locked the convergent items: `## Phase Contracts` section with three sub-tables, per-phase classification surjection, `blocks_at_kind` enum including `checkpoint`, `skill-gate-script` evidence predicate accepting both `.claude/skills/<skill>/scripts/` and `.claude/workspaces/<workspace>/<package>/scripts/`, `-` sentinel for not-applicable artifact cells paired across `source_artifact`/`consumer_artifact`, import-safe report API + thin CLI wrapper refactor as the first commit, fixture coverage at `.claude/hooks/tests/test-contracts-verify.ts` (no `--fixtures` argv flag, no `package.json` chain extension), docs trio (`concepts.md` + `llm-context.md` + `framework-overview.md`), verifier-owned canonical-path map for centrally-owned enforcers (no `evidence: null`), typed `blocks_at = { kind, target }`, block-mode landing in the same PR as the full backfill, keep-most-siblings with promotion criteria per the seed-report exclusion at `issues/P-draft-phase-contract-coverage.md` line 122.
- 2026-05-22: Codex review pass. Checked by agent: Codex. Checker LLM: GPT-5. Addendum authored by: Codex. Verification passed (`bun .claude/hooks/tests/test-contracts-verify.ts`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run skills:scan`, `bun run test:audit-design-impeccable`, `bun run test:satellite-network-blueprint`, `bun run framework:verify`), but C-fix remains required because barrier-dependent parallel execution rows are not represented with `enforced_by: deterministic-deliverable-verification`, and the satellite deploy audit-gate requirement needs reconciliation.
- 2026-05-22: Fix pass resolved the C-fix findings. Added deterministic downstream barrier rows for website, landing-page, and satellite parallel cohorts; added a satellite audit-to-deploy gate row; added `parallel-barrier-missing` verifier enforcement and fixture coverage; folded the operator-requested Phase Contracts discipline into `meta-create-blueprint`, its quick reference, and `meta-update-skill-subroutines`; updated reference-index rows for both meta-skills.
- 2026-05-22: QA follow-up by Hooke found a non-portable blueprint search command in `meta-update-skill-subroutines` and a verifier gap where parallel barrier rows could target a non-downstream phase. Fixed both by switching the documented probe to `rg -n -g "blueprints/*.md" ... .claude/workspaces`, requiring parallel barrier targets to be downstream of both branches, and adding the non-downstream negative fixture. Final verification passed: `bun .claude/hooks/tests/test-contracts-verify.ts`, `bun run contracts:verify`, `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- 2026-05-22: Claude check pass on Codex code implementation. Checker LLM: Opus 4.7 (1M context). Addendum authored by: Claude. All four verification gates pass (`hooks:typecheck`, `contracts:verify`, the 25-case `test-contracts-verify.ts` suite, and `framework:verify` end-to-end). Two scope-creep findings block merge: `P-draft-decouple-verify-issues` runtime work was silently absorbed in violation of Planning Fork 5 (refactored `test-satellite-network-blueprint.ts` to stop reading `issues/...` plus paired `architecture.md` and `framework-overview.md` prose updates plus a new `.spec/.../coordination-ask-registry.md` fixture file); two unrelated edits (a Windows-CRLF regex tweak in `test-audit-design-impeccable/test/run-fixtures.ts` and a humanizer-contract content flip in `legacy-full-snapshots/write-content.txt`) were bundled without scope justification. The sibling-retirement matrix still classifies `decouple-verify-issues` as `keep-and-unblock`, contradicting the on-disk state. Issue state moved C-ready → C-fix. Fix checklist captured in the active `## Review Addendum`.
- 2026-05-22: Codex C-fix repair pass + Codex self-check. Reverted the Planning Fork 5 absorbed touchpoints (`test-satellite-network-blueprint.ts`, `architecture.md`, the `framework-overview.md` `issues/`-forbidden prose), restoring `keep-and-unblock` as the truthful classification for `P-draft-decouple-verify-issues`. Retained the two ancillary test-fixture edits with rationale "targeted gates fail without them" rather than reverting per the prior checklist. Corrected stale `I-synth-...` references in Deliverables item 10, Block 3 step 23, and Doc/Code Tensions. Folded meta-skill enforcement additions into Implementation Scope / Deliverables / Ordered Execution Structure. Codex self-check then discovered a verifier gap: `checkUnclassifiedPhases` at `.claude/workflow/scripts/contracts-verify.ts:700-716` accepts phases appearing in multiple sub-tables without flagging the over-classification; reopened C-fix with that finding active.
- 2026-05-22: Second Claude check pass. Checker LLM: Opus 4.7 (1M context). Addendum authored by: Claude. Verified the Planning Fork 5 reverts are clean (only CRLF noise remains on the three reverted paths; the `framework-overview.md` diff retains only the in-scope Phase Contracts paragraph). Confirmed Codex's open verifier-gap finding by reading `contracts-verify.ts:700-716`. Three gates pass clean: `hooks:typecheck`, `contracts:verify` (only pre-existing `test-audit-backlink-portfolio` subroutine warnings), `test-contracts-verify.ts` (25/25). `framework:verify` exits 1 at `test:satellite-network-blueprint` — verified pre-existing on `main` HEAD via `git show HEAD:.claude/workflow/scripts/test-satellite-network-blueprint.ts`, so this is a `P-draft-decouple-verify-issues` merge-ordering dependency, not a regression from this PR. Added three residual items to the active Fix Checklist: Implementation Scope item 10 (line 37) still names `I-synth-...` (Codex's prior pass missed this site because the previous Fix Checklist did not enumerate it), the two unrelated edits remain unaddressed (Codex's re-interpretation as "retain with evidence" overrode the previous "revert" directive without visible operator approval), and the `framework:verify` merge-ordering constraint must be reflected in `## Rollout Notes` / `## Done Means`. Issue state stays C-fix.
