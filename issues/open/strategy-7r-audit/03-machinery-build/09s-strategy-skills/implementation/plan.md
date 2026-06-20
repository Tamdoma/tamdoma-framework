# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `03-machinery-build`
Issue root: `issues/open/strategy-7r-audit/03-machinery-build/09s-strategy-skills/`

## Inherited Intent Snapshot

Requested change: Build the one producer skill the `seven-r-audit` blueprint binds for every producing phase — `.claude/skills/test-audit-7r/` — as a single `scope`-keyed dispatcher over rich leaf subroutines, each reading the landed `_shared/libraries` 7R method and producing one audit part.
Execution outcome sought: `test-audit-7r` exists and passes the `framework:verify` skill-shape scan on a clean run; every blueprint `scope:` token resolves to exactly one advertised subroutine; the skill reads the libraries (no re-extraction) to emit the R0–R7 audit parts plus the report; promotion rides the existing infrastructure path.
Why this implementation matters now: The merged 08s blueprint references `test-audit-7r` by name for all 18 producer phases; without it the blueprint cannot run and the 10s reference audit cannot be produced.
Constraints and exclusions: Build only what the blueprint binds. Reuse `test-verify` untouched. Obey the skill-shape contract and the naming convention. No methodology re-extraction. No new enforcement surface. No bespoke promotion pipeline.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: lean frontmatter (canon-only `default_load`), per-scope method libs named inside subroutines, the shared spine as a read-doc not a subroutine, thin infrastructure-path promotion, and the optional repair wrapper omitted unless a repair lane is explicitly requested.
Execution trigger: Approve this brief, then run `implement-issue` against `.claude/skills/test-audit-7r/`.

## Implementation Scope

Build exactly one new skill, `.claude/skills/test-audit-7r/`, plus its 18 producer subroutines and a skill-local shared read-doc. The skill is a scope-dispatch `test-` skill modeled structurally (not copied) on `test-audit-backlink-portfolio` (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`).

Named-surface inventory (all created under `.claude/skills/test-audit-7r/`):
- `SKILL.md` — frontmatter + dispatch + `## Subroutines` catalog.
- `kit/quickref.md` — operator quick reference.
- `scripts/.gitkeep` — inert placeholder (scanner skips non-`.md`).
- `libraries/run-spine.md` — the shared producer spine read-doc (leaf-static-legal; not a catalogued subroutine).
- `subroutines/r0/*.md` — the 6 R0 producers.
- `subroutines/phases/build-*.md` — the 10 R1–R7 producers.
- `subroutines/report/build-report.md` — the fan-in report producer.
- `subroutines/finalize/promote-deliverable.md` — the thin promotion declarer.

Reused, not built: `test-verify` resolves the two `*-coverage` verify phases at execution time; `report-review` is `manual`/user.

## Non-Goals

- Building any `arch-*`, `write-*`, `dev-*`, `intel-*`, or `strategy-*` skill — the blueprint binds none for the 7R producers.
- Re-extracting methodology — producers read the `_shared/libraries` docs as their method.
- Authoring the blueprint (08s) or the reference audit deliverable (10s).
- Building or modifying `test-verify`; declaring fabricated `substrate-coverage`/`report-coverage` verifier subroutines.
- Building hooks or any new standing enforcement surface — reuse `skills:scan` inside `framework:verify` and the existing `shared-promotion.ts` path.
- A bespoke transactional curated-pack promotion pipeline (per-client curation is deferred to a later issue).
- Building `targeted/apply-change` by default — include it only if a concrete repair lane is explicitly requested.

## Deliverables

- `.claude/skills/test-audit-7r/` — `framework:verify`-valid (skill-shape scan clean).
- 18 producer subroutines (one advertised route per blueprint scope), each a leaf executor (no `Task(`/`Agent(`, no own `subroutines:` array, Step-1 input validation), each reading its mapped `_shared/libraries` 7R doc.
- `libraries/run-spine.md` — the shared "read brief → validate inputs → load mapped method lib → produce the scoped deliverable under the run path → write the canon-order handoff" spine every producer reads.
- `finalize/promote-deliverable.md` — declares `outputs_written[].ownership: shared` pointing at the `audit/7r-audit/<client-slug>` deliverable, asserts the path, rides `shared-promotion.ts`; no bespoke copier.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Decision Record (locked by synthesis)

These were the live forks across the two consultant positions and two rebuttal rounds; all are resolved on host-codebase fit, not authorship.

- **One skill.** Build only `test-audit-7r`; the stale multi-skill-reuse framing from the pre-08s brief is dead and removed.
- **`workspace: test`** (not `testing`) — the live scope-dispatch reference uses `test` (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`).
- **Subroutine naming = verb-object slugs under semantic partitions.** This was the only contested point. Both consultants' independent and rebuttal positions *crossed*: Claude originally proposed bare-noun `phases/<scope>` for mechanical filename dispatch; Codex proposed verb-object slugs. In rebuttals each adopted the other's original, then a deeper round resolved it on the convention rather than the volley. A slug equal to the bare scope token (`phases/intake`) has no verb and violates the hard "Verb comes first" rule; verb-object slugs (`record-intake`, `build-reach`, `build-report`) comply (`.claude/docs/naming-convention.md`). **Resolution: verb-object.** The scanner's id regex would accept bare nouns, so this is a convention break the scanner does not catch — the dispatch table below is the enforced contract.
- **Mechanical scope-resolution survives the verb-object decision** — it moves from `ls subroutines/` to the `## Subroutines` catalog/dispatch table. The catalog is now the only resolution surface and is therefore load-bearing.
- **Shared spine is a read-doc** (`libraries/run-spine.md`), not a callable subroutine — leaf subroutines cannot dispatch to siblings.
- **Lean frontmatter.** Bind only canon (`7r-methodology.md`, `7r-journey-canon.md`) as `default_load: true`; name per-scope method libs inside each subroutine to protect the 500-line cap.
- **Promotion is thin** — `ownership: shared` declarer riding `shared-promotion.ts`; no bespoke transactional copier.
- **Blueprint-scope verification is authoring-time**, not a standing script — diff the 18 verbatim blueprint tokens against the catalog (planning non-goal excludes new enforcement).
- **`targeted/apply-change` omitted** unless a repair lane is explicitly requested.

## Scope → Subroutine Dispatch Map (the enforced contract)

| scope | subroutine | method libraries read inside the subroutine |
|---|---|---|
| `intake` | `r0/record-intake` | `r0-intel-method/brief-intake.md` |
| `harvest` | `r0/harvest-surfaces` | `r0-intel-method/harvest-to-saturation.md` + `r0-intel-method/voc-mining.md` |
| `recon` | `r0/recon-category` | `r0-intel-method/recon.md` + `r0-intel-method/intel-sources.md` |
| `sweep` | `r0/sweep-signals` | `r0-intel-method/intel-sources.md` (mined from old intel-sweep) + harvest/saturation only as justified upstream evidence — resolve at authoring against `r0-intel-method/INDEX.md`; do not fabricate a scope-dedicated lib |
| `keywords` | `r0/extract-keywords` | `r0-intel-method/keyword-opportunity.md` |
| `substrate` | `r0/synthesize-substrate` | `r0-intel-method/input-distillation.md` + `audience-concept-substrate/audience-concept-substrate.md` |
| `reach` | `phases/build-reach` | `r1-r7-execution-method.md` + `seo-conversion-manual.md` |
| `relevance` | `phases/build-relevance` | `r1-r7-execution-method.md` + `usability-readability.md` |
| `relatability` | `phases/build-relatability` | `r1-r7-execution-method.md` + `persuasion-doctrine/relatability-model.md` |
| `manifesto` | `phases/build-manifesto` | `r1-r7-execution-method.md` + `persuasion-doctrine/resonance-model.md` + `copywriting/joanna-wiebe-methodology.md` |
| `identity` | `phases/build-identity` | `r1-r7-execution-method.md` + `persuasion-doctrine/resonance-model.md` + `ocean/ocean.md` + `persuasion-doctrine/three-brain-blueprint.md` |
| `nurture` | `phases/build-nurture` | `r1-r7-execution-method.md` + `conversion-copy.md` |
| `crm` | `phases/build-crm` | `r1-r7-execution-method.md` + `conversion-copy.md` |
| `reliance` | `phases/build-reliance` | `r1-r7-execution-method.md` + `persuasion-doctrine/three-brain-blueprint.md` |
| `reality-pr` | `phases/build-reality-pr` | `r1-r7-execution-method.md` + `digital-pr-angles/digital-pr-angle-library.md` + `digital-pr-angles/pr-angle-agent-checklist.md` |
| `reality-audit` | `phases/build-reality-audit` | `r1-r7-execution-method.md` + `digital-pr-angles/digital-pr-proof-ledger.md` |
| `report` | `report/build-report` | `report-build-method.md` + `report-structure.md` |
| `promote` | `finalize/promote-deliverable` | (thin declarer; no method lib) |

Canon: `7r-methodology.md` is `default_load: true` for all; R1–R7 producers also read `7r-journey-canon.md`. Confirm each lib path against its pack `INDEX.md` at authoring.

## Risks

Carried as the union of both consultant risk lists.

- **500-line `SKILL.md` cap pressure.** A fat `libraries.required` block plus per-scope dispatch prose could approach the cap. Mitigation: canon-only `default_load`, per-scope libs inside subroutines, one mechanical dispatch sentence. Severity: medium. Verify: `skills:scan` reports `lines` (`.claude/hooks/scripts/scan-skill-shape.ts`).
- **Whole-tree singular residue.** The scanner flags `handoff.subroutine` (no `s`) and bare `subroutine:` keys in *every* `.md` in the tree — including `libraries/run-spine.md` and `kit/quickref.md`, not just `SKILL.md`. Mitigation: always plural `handoff.subroutines`; never a singular `subroutine:` key. Severity: medium (silent until scanned) (`.claude/hooks/scripts/scan-skill-shape.ts`).
- **Exact bijection brittle to stray files.** Any extra catalogued `.md` (a `README.md`, a leftover note) under a partition breaks disk→catalog surjection. Mitigation: keep partitions clean — only the dispatch-table files. Severity: medium (`.claude/hooks/scripts/scan-skill-shape.ts`).
- **Scope-enum token drift.** A paraphrased or misspelled enum value is a silent dispatch miss. Mitigation: copy the 18 tokens verbatim from the blueprint frontmatter and diff them. Severity: high (silent) (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- **Dispatch drift (catalog vs blueprint).** The scanner proves catalog↔disk, not catalog↔blueprint, so a future blueprint scope rename could leave a hidden dispatch gap. Mitigation: authoring-time diff of the 18 blueprint tokens against the dispatch table. Severity: high if it happens (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- **Accidental `test-verify` edit.** The two `*-coverage` scopes and `report-review` are out of scope. Mitigation: `git --no-pager diff` guard confirming no path under `.claude/skills/test-verify/` changed. Severity: high if it happens, low likelihood.
- **Executing from stale scaffolding.** If `implementation/plan.md` were advanced unchanged, `implement-issue` would have no execution-grade target list. Mitigation: this rewrite. Severity: high — now retired by this synthesis.
- **Overbuilding promotion.** Copying the backlink bespoke transactional pack would add a second promotion model. Mitigation: thin `ownership: shared` declarer only (`.claude/hooks/infrastructure/shared-promotion.ts`).
- **Method drift.** Inlining large 7R prose makes leaves drift from the `_shared/libraries` pack. Mitigation: producers read the libraries; do not embed.
- **`sweep` weakest mapping.** No scope-dedicated lib. Mitigation: read `r0-intel-method/intel-sources.md`, resolve at authoring against the R0 `INDEX.md`; do not fabricate. Severity: low-medium.

## Ordered Execution Structure

### Stage 0 — Pre-flight (grounding confirmations)
- [x] Re-confirm the 18 verbatim scope tokens against `.claude/workspaces/strategy/blueprints/seven-r-audit.md` frontmatter.
- [x] Read `_shared/common-boilerplate.md#dispatch-contract` and one reference subroutine (e.g. `test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`) for exact shape.
- [x] Confirm each mapped method-lib path exists against its pack `INDEX.md`; resolve the `sweep` binding against `r0-intel-method/INDEX.md`.

### Stage 1 — Scaffold
- [x] Create `.claude/skills/test-audit-7r/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `libraries/`, `subroutines/r0/`, `subroutines/phases/`, `subroutines/report/`, `subroutines/finalize/`.

### Stage 2 — SKILL.md
- [x] Frontmatter: `name/version/_schema_version/description/model/tools/output-type`, `workspace: test`, CC2.x block (`context: fork`, `allowed-tools` excluding `Agent`/`Task`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`), `kit.quickref`, lean `libraries.required` (canon `7r-methodology.md` + `7r-journey-canon.md` as `default_load: true`; no per-scope libs in frontmatter), required `scope` enum = 18 verbatim tokens, optional `subroutines` array input, client-slug/run-path inputs keyed to `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`.
- [x] Body: Purpose, When Used, Dispatch (ref `_shared/common-boilerplate.md#dispatch-contract`), `## Subroutines` catalog, Input (handoff Step 0 BLOCKING), Process (mechanical `scope → dispatch-table route` + execute explicit `handoff.subroutines` verbatim + HALT `NEEDS_CLARIFICATION` on missing objective/inputs), Output, Validation Checklist.
- [x] Catalog: one row per on-disk subroutine (18 rows; +`targeted/apply-change` only if built); ids two-segment kebab verb-object per the dispatch table; mention plural `handoff.subroutines`; no singular `handoff.subroutine` residue.
- [x] Confirm line count well under 500.

### Stage 3 — Shared spine
- [x] `libraries/run-spine.md`: read brief → validate required handoff fields → load mapped method lib → produce the scoped deliverable under the run path → write the canon-order handoff/log. No singular `subroutine:` key; plural-only.

### Stage 4 — Producers (rich, leaf-static)
- [x] Author the 18 subroutines exactly per the dispatch table: 6 `r0/*`, 10 `phases/build-*`, `report/build-report`, `finalize/promote-deliverable`. Each producer: Step-1 input validation + HALT on missing inputs; read `libraries/run-spine.md` + its mapped method lib(s); produce the scoped deliverable under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`; write the canon-order handoff.
- [x] `finalize/promote-deliverable.md`: assert the deliverable path; declare `outputs_written[].ownership: shared`; ride `shared-promotion.ts`; no bespoke copier.
- [x] Confirm no subroutine contains `Task(` / `Agent(` / its own `subroutines:` array.

### Stage 5 — Optional repair (only if explicitly requested)
- [ ] `targeted/apply-change.md`: thin wrapper over `_shared/subroutines/targeted/apply-change.md`, repair-only, reachable only via explicit `handoff.subroutines`; add a matching catalog row. Omit by default.

### Stage 6 — Verification
- [x] `bun run skills:scan` clean for `test-audit-7r`: size ok, catalog ok, surjection ok, plural_field ok, singular_residue ok, leaf_static ok.
- [x] `bun run framework:verify` green.
- [x] Authoring-time scope-resolution diff: every blueprint `scope:` token maps to exactly one catalog row; no dangling scope, no internal switch.
- [x] `git --no-pager diff` shows no change under `.claude/skills/test-verify/`; no fabricated `*-coverage` verifier subroutines.
- [x] Deliverable name stays `audit/7r-audit`; implementation cites the live `seven-r-audit.md`.
- [x] No `arch-*`/`write-*`/`dev-*`/`intel-*`/`strategy-*` skill created.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-20
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready
- Summary: Implement-issue QA reviewer pass found no contract findings. Formal merge readiness remains gated on the issue entering the checking phase.

#### Fix Checklist
- [x] No Codex QA required fixes.

## Regression Checklist

- [x] `test-verify` untouched — no path under `.claude/skills/test-verify/` changed.
- [x] No `substrate-coverage`/`report-coverage` verifier subroutines fabricated; `report-review` stays `manual`.
- [x] `framework:verify` (which runs `skills:scan`) stays green across the whole skill tree, not only `test-audit-7r`.
- [x] No singular `handoff.subroutine` / `subroutine:` residue introduced in any `.md` in the new skill tree.
- [x] No new standing enforcement script added; existing enforcement (`skills:scan` in `framework:verify`) is the only gate.
- [x] Promotion still fires once per deliverable name (`audit/7r-audit`) via `shared-promotion.ts`; no second promotion model.

## Rollout Notes

Additive only — one new skill directory and its subroutines. No existing skill, hook, or blueprint is modified. The skill is dormant until the `seven-r-audit` blueprint dispatches it (10s reference audit). Risk surface is the skill-shape scan and the authoring-time scope diff; both run before completion.

## Done Means

`.claude/skills/test-audit-7r/` exists, passes the `framework:verify` skill-shape scan, and dispatches every one of the 18 blueprint `scope:` tokens to exactly one advertised verb-object leaf subroutine. Each producer reads its mapped `_shared/libraries` 7R method (no re-extraction) and writes its audit part under `audit/7r-audit/<client-slug>/`; the shared spine is a read-doc; `finalize/promote-deliverable` rides the infrastructure promotion path; `test-verify` is reused untouched — ready for the 10s reference audit.

## Grounding Anchors

- `.claude/workspaces/strategy/blueprints/seven-r-audit.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` and `.claude/skills/test-audit-backlink-portfolio/subroutines/`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.claude/docs/naming-convention.md`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/_principles/principles-meta.md`
- `.claude/skills/_shared/libraries/` (the 7R methodology pack the skill reads), incl. `r0-intel-method/INDEX.md`
- `_shared/common-boilerplate.md#dispatch-contract`
- `package.json` (`skills:scan`, `framework:verify`)

## Doc/Code Tensions

- **Subroutine slug naming (resolved this pass):** the scanner id regex `^[a-z0-9-]+/[a-z0-9_-]+$` accepts bare-noun slugs equal to the scope token, but `.claude/docs/naming-convention.md` mandates `<partition>/<verb>-<object>` with "Verb comes first." Resolution: verb-object slugs per the dispatch table; the catalog is the enforced resolution surface. The scanner does not catch this, so it is a synthesis-locked convention contract (diverged → locked).
- **Reference skill is not uniformly verb-first:** the live reference tree carries legacy noun-led slugs (`analysis/anchor-classification`, `prep/target-resolution`, `data/csv-normalise`, `analysis/findings-consolidate`) alongside verb-object ones (`.claude/skills/test-audit-backlink-portfolio/subroutines/`). The convention still governs; the new skill follows verb-first and does not copy the legacy noun-led pattern (diverged → noted, convention applied).
- **`workspace` token:** the canonical scope-dispatch skill uses `workspace: test`, not `testing` (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`). Locked to `test`. Resolved.
- **Blueprint filename:** the live file is `seven-r-audit.md`; the deliverable name `audit/7r-audit` is distinct and unchanged. Resolved.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning decision and live framework surfaces.
- Claude independent implementation position added (scanner-first mechanical layout).
- Both rebuttal addendums added (round 1), then a deeper round 2 at operator request resolving the subroutine-naming crossover.
- Implementation synthesis (I-synth): rewrote this stale pending scaffold into the execution brief. Merged both independent positions and both rebuttal rounds. Locked one `test-audit-7r` skill, `workspace: test`, the verbatim 18-scope enum, **verb-object subroutine slugs under semantic partitions** per the explicit dispatch table (resolving the crossover on the verb-first convention, not the volley), lean canon-only frontmatter, `libraries/run-spine.md` shared read-doc, thin `shared-promotion.ts` promotion, authoring-time scope-resolution diff (no standing script), optional `targeted/apply-change` omitted by default, `test-verify` untouched. Carried the union of both risk lists. No residual fork; awaiting execution-readiness approval.
- 2026-06-20 - Review - Codex (GPT-5 Codex): implement-issue QA reviewer pass found no contract findings. Confirmed exact 18-scope blueprint/enum/catalog mapping, `test-audit-7r` skill-shape compliance, no `test-verify` diff, no leaf-static violations, thin shared-promotion declaration, and regenerated context-loading coverage including both `admin-factory-update` and `test-audit-7r` rows.
