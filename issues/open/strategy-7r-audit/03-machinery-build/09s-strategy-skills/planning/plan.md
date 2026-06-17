# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `03-machinery-build`
Issue root: `issues/open/strategy-7r-audit/03-machinery-build/09s-strategy-skills/`

## User Intent Snapshot

Build the small set of skills (with rich subroutines) that the `7r-audit` blueprint's phases run, reading the extracted `_shared/libraries` method.

- **Requested change:** Implement the skills named by the 08s blueprint's `## Skill Gap Analysis` — fewer skills, more subroutines (operator preference) — each reading the 7R methodology libraries as its method and producing the audit parts.
- **Outcome sought:** Every blueprint phase resolves to a real, `framework:verify`-valid skill; the subroutine catalog is a bijection with on-disk files; SKILL.md stays under the 500-line cap; the skills produce the R0–R7 audit parts from the libraries.
- **Why this matters now:** The blueprint (08s) references these skills by name; without them the blueprint cannot run and the reference audit (10s) cannot be produced.
- **Constraints and exclusions:** Build only the skills the gap analysis names; reuse existing skills where they fit; obey the skill-shape contract; no methodology re-extraction (read the libraries).
- **Decision trigger:** Complete when each blueprint phase's skill exists and passes `framework:verify` (skill-shape scan), and the skills read the libraries to emit audit parts.

## Observed Symptom

This repo has NO `intel-*` skills and lacks `dev-build-report`, `arch-crm-model`, `write-nurturing-flows`, `write-pr-backlink-plan` (it has `arch-create-ia`, `write-content`, `test-audit-technical-seo`, `test-audit-backlink-portfolio`). The 7R blueprint's R0–R7 phases therefore have no producing skills until they are built. The operator wants few skills + rich subroutines, not a 1:1 port of the source's 17 journey skills.

## Expected Behavior

A small set of skills (e.g. a primary `test-audit-7r`/`arch-create-7r-audit` plus reuse of existing skills, plus at most one more for an independently-requestable artifact) each: carry a valid `SKILL.md` (frontmatter incl. the CC2.x `context: fork` block, `## Subroutines` dispatch table, dispatch boilerplate), `kit/quickref.md`, `scripts/.gitkeep`, and rich `subroutines/<partition>/<name>.md` files; read the `_shared/libraries` 7R method; and emit the R0–R7 audit parts. The deliverable-producing subroutine declares `ownership: shared` (or its SKILL.md `output_scope: shared`).

## Scope Of The Leaf

Skill + subroutine build per the 08s gap analysis (sequential; runs after 08s). 

Named-surface inventory (final set fixed by the 08s `## Skill Gap Analysis`; expected shape):
- A **primary 7R-audit skill** (family/prefix per 08s; bias `test-audit-7r` or `arch-create-7r-audit`) decomposed into subroutines spanning R0 intel (intake/harvest/VOC/distillation/recon/sources/keywords), R1–R7 producers, and report-build synthesis — each subroutine reading the relevant `_shared/libraries` doc.
- **Reuse** of existing skills where they fit (`arch-create-ia` for R2 IA, `write-content` for R3/R4 copy under the seo-conversion-blueprint obligation, `test-audit-technical-seo` for R1 technical checks, `test-audit-backlink-portfolio` for R7 backlinks) — bound in the blueprint, not rebuilt.
- At most **one additional skill** if a phase produces an independently-requestable artifact (per `_principles/principles-meta.md` skill gates).
- Each skill folder: `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `subroutines/<partition>/*.md`; optional `libraries/` only if a skill needs skill-local reference beyond the shared libs.

## Non-Goals

- Re-porting all 17 source journey skills (operator chose fewer skills + richer subroutines).
- Re-extracting methodology (read the `_shared/libraries` docs as the method).
- Authoring the blueprint (08s) or the reference audit deliverable (10s).
- Building hooks; reuse the framework's existing enforcement.

## Deliverables

- The skill folders named by the 08s gap analysis, each `framework:verify`-valid (skill-shape scan clean).
- Rich subroutine sets per skill (prep/phases/validation/finalize partitions as needed), each a leaf-executor obeying the subroutine contract (no `Task(`/`Agent(`, no own `subroutines:` array).
- The deliverable-producing path declares shared ownership (`ownership: shared` in `outputs_written` or `output_scope: shared`).

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md`.
- The 08s blueprint + its `## Skill Gap Analysis` (the authoritative skill list this leaf implements) — inherited decision context.
- The 07s-cohered `_shared/libraries` methodology pack (the method the skills read).
- Skill grounding: `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/phase-decomposition-rules.md`, `.claude/skills/meta-create-skill/`, `meta-update-skill-subroutines/`, `_principles/principles-meta.md` (scope-fit gates), `.claude/docs/naming-convention.md`, example skills `test-audit-technical-seo/`, `write-content/`.

## Findings

- The skill-shape scanner (wired into `framework:verify`) enforces: `SKILL.md` ≤ 500 lines; partitioned skills need a `## Subroutines` catalog; subroutine ids are two-segment kebab `^[a-z0-9-]+/[a-z0-9_-]+$`; catalog↔disk bijection; `handoff.subroutines` (plural) mentioned; no singular `handoff.subroutine`; leaf subroutines contain no `Task(`/`Agent(`/own `subroutines:` array.
- The new-skill-vs-subroutine gate (`_principles/principles-meta.md`): a new skill needs (1) direct-ask, (2) single outcome, (3) single reason to change; otherwise it's a subroutine. This is exactly the operator's "fewer skills + more subroutines" preference codified.
- Naming: allowed prefixes are admin/arch/cast/design/dev/improve/meta/test/write; verb-first; no intel/strategy prefix. The 08s gap analysis fixes the chosen names.
- `write-content` is the ceiling reference for a richly-partitioned, unit-execution skill; most new skills will be far simpler.

## Recommended Direction

Implement exactly the skills the 08s gap analysis names, decomposed into rich subroutines per the partitioning rules. Each subroutine reads the relevant `_shared/libraries` doc as its method (no re-extraction). Keep `SKILL.md` under the cap by pushing procedure into subroutines. Reuse existing skills via blueprint binding rather than rebuilding. Declare shared ownership on the deliverable-producing path so promotion is automatic.

## Decision Framing

- **Final skill count + names:** inherited from the 08s `## Skill Gap Analysis` (not re-opened here). This leaf implements that contract.
- **Subroutine partitioning:** per `phase-decomposition-rules.md` (prep/phases/validation/finalize). Recommended: one partition per lifecycle stage of the audit; resolve exact partitions against the blueprint phases.
- **Shared ownership mechanism:** `ownership: shared` in the finalize subroutine's `outputs_written` (preferred) vs `output_scope: shared` in SKILL.md. Recommended: subroutine `outputs_written` ownership.
- Inherited operator-locked decisions: fewer skills + richer subroutines; read libraries (no re-extraction).

## Detailed Checklist

### Workstream A — Skill scaffolds
- [ ] For each skill named by 08s: create `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `subroutines/`.
- [ ] SKILL.md frontmatter incl. CC2.x block (`context: fork`, `allowed-tools`, `disable-model-invocation: true`, `argument-hint`), `inputs`, `kit`, libraries binding to the shared 7R libs.
- [ ] `## Subroutines` catalog table + dispatch boilerplate; mention `handoff.subroutines`.

### Workstream B — Subroutines (rich)
- [ ] Author subroutine files per partition (prep/phases/validation/finalize) covering R0 intake/harvest/VOC/distillation/recon/sources/keywords, R1–R7 producers, report-build synthesis.
- [ ] Each subroutine reads the relevant `_shared/libraries` doc as its method.
- [ ] Each subroutine is a leaf executor: no `Task(`/`Agent(`, no own `subroutines:` array, Step-1-validate-inputs present.
- [ ] The finalize/deliverable subroutine declares `ownership: shared` on its `outputs_written`.

### Workstream C — Reuse bindings
- [ ] Confirm which blueprint phases bind existing skills (arch-create-ia, write-content, test-audit-technical-seo, test-audit-backlink-portfolio); ensure no duplication.

### Workstream D — Verification
- [ ] `bun run framework:verify` (skill-shape scan) clean: ≤500 lines, catalog bijection, id shape, plural field, no singular residue, leaf-static.
- [ ] Every 08s blueprint phase resolves to a real skill (no dangling skill names).
- [ ] Skills read the libraries and can emit the R0–R7 audit parts.

## Acceptance Criteria

- Each skill named by the 08s gap analysis exists and passes the `framework:verify` skill-shape scan (≤500 lines, catalog↔disk bijection, two-segment ids, plural-field, no singular residue, leaf-static).
- Subroutines are rich and read the `_shared/libraries` 7R method (no re-extraction); the deliverable-producing path declares shared ownership.
- Every blueprint phase resolves to a real skill (existing-reused or newly-built); no dangling skill references.

## Constraints And Exclusions

- Build only the skills the 08s gap analysis names; reuse existing skills where they fit.
- Obey the skill-shape contract and naming convention exactly.
- No methodology re-extraction; read the libraries.
- No new hooks.

## Done Means

The blueprint's phases all resolve to real, `framework:verify`-valid skills with rich subroutines that read the 7R libraries and produce the audit parts — ready for the reference audit (10s).

## Grounding Anchors

- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/skills/meta-create-skill/`, `.claude/skills/meta-update-skill-subroutines/`
- `.claude/skills/_principles/principles-meta.md` (scope-fit gates)
- `.claude/docs/naming-convention.md`
- `.claude/skills/test-audit-technical-seo/` and `.claude/skills/write-content/` (partitioned-skill references)
- The 08s blueprint `## Skill Gap Analysis` (the skill list to implement)
- The 07s-cohered `_shared/libraries/` 7R methodology (the method the skills read)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Skill prefix gap:** resolved upstream in 08s gap analysis; this leaf consumes the chosen names. Resolved.
- **Reuse vs build:** existing skills (arch-create-ia, write-content, the two audits) are reused via blueprint binding; only true gaps are built. Resolved.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill chose "fewer skills + richer subroutines" and deferred the final skill set to the 08s gap analysis, which this leaf implements.
