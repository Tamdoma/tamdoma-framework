# Implementation Brief

## Inherited Intent Snapshot

Requested change: Execute the approved zero-writers skill plan for the PR blueprint.

Execution outcome sought: The one approved new framework skill (the press-release PDF renderer) is settled as an accepted *contract* (name + shape + inputs/outputs + engine prerequisite), and the reuse decisions for intake, prompt-flow, research-QA, extraction, and the humanizer pass are recorded so phase-02 leaves can hard-pin handoff names. No writing skills. No skill folder is created in this contract leaf.

Why this implementation matters now: This leaf's accepted skill contract is what every phase-02 prompt-flow leaf hard-pins (series dependency barrier). The framework authors no copy — ChatGPT does, via `browser-core` — so implementation wires reuse and records contracts, it does not author skills.

Constraints and exclusions: Do not model the framework as the author of PR copy. Do not create writing skills. Do not broaden existing skills beyond documented scope. Do not modify `browser-core` or `_shared/subroutines/connectors/browser-automation.md` in this leaf. Do not edit `.claude/docs/naming-convention.md` in this leaf. Any new skill needs `kit/quickref.md`, a Validation Checklist, and declared inputs (enforced at the creating leaf).

Complexity posture: Prefer the lowest net complexity change. Reuse existing primitives; add only the press-release PDF renderer, and only at the leaf that first consumes it.

Execution trigger: Implementation synthesis approved by operator, 2026-05-28; execution-ready.

## Implementation Scope

- Record (do not create) the `dev-build-press-release-document` contract to the framework skill shape: name, inputs/outputs, single deliverable class, one reason to change, Validation Checklist requirements, design-system gate, and the PDF-engine prerequisite.
- Record the reuse wiring (no new skills) for intake, prompt-flow, research-QA, extraction, humanizer, recording.
- Hand the resolved, compliant skill name to phase-02 before it hard-pins handoff identifiers.

## Resolved Execution Decisions

All four open decisions are resolved against the live surfaces. Both consultants converged; no fork remains.

**1. Scope of this leaf — record the contract, defer creation to `08p`.**
This is the contract leaf of `01-blueprint-contract`; its acceptance surface is an accepted skill contract, not a working skill. The series barrier needs only a stable name + shape to hard-pin (`issues/pr-blueprint-phasing/SERIES.md`). Defer skill-folder creation to `08p-pr-press-release` — the first and only consumer of the rendered PDF, and the leaf where the PDF-engine prerequisite and the `02p`/phase-02 input shapes resolve. Verify the resolved reference at `13s-pr-blueprint-integration`. (Codex's independent "create now" was revised in its rebuttal to defer unless this leaf also builds the missing `browser-core` PDF primitive; the complexity posture forbids that engine build here, so both positions converge on defer-to-`08p`. `13s` is the wrong creation site for both consultants — it verifies, it does not build.)

**2. Research-bundle QA gate — no new skill here; owned by `07s`.**
The research-QA judgment is a ChatGPT-UI prompt; the framework-side gate is a small set of deterministic checks (QA-verdict presence, source-ledger presence, placeholder absence, calculated-finding status), owned by `07s-pr-research-qa`. `test-audit-deliverable` is not a clean reuse target: it requires a `target_skill` resolving to a real `.claude/skills/[target_skill]/SKILL.md` and HALTs when no category can be derived from a skill prefix; its rule packs are category(=skill-prefix)-keyed (nine packs map 1:1 to the nine prefixes); it audits a deliverable against *that target skill's* Quality Criteria (`.claude/skills/test-audit-deliverable/SKILL.md`). A ChatGPT-authored research bundle has no framework skill, so no `target_skill` and no category — the harness cannot audit it without a fake target or a synthetic category. `07s` decides any audit-harness fit; this leaf records only that no new skill is created for the research-QA gate.

**3. Extraction wiring — reuse the existing shared connector; no new skill, no new connector capability.**
`_shared/subroutines/connectors/browser-automation.md` already exposes `eval` (read structured page data) and `html` (element outerHTML). Pulling ChatGPT's returned markdown blocks is an `eval`/`html` call against the live tab — already covered. Whether a consuming leaf wires it through the shared connector or a thin skill-local connector subroutine (pattern `connectors/browser-core-verify.md`) is an `11p` detail. This leaf records that extraction is covered with no new framework surface.

**4. Naming — hard-pin `dev-build-press-release-document` now.**
The name is compliant on arrival: controlled verb `build` (precedent `dev-build-astro`), no banned abbreviation, within the 2-4-token post-prefix limit (`.claude/docs/naming-convention.md`). Choosing a compliant name now means phase-02 hard-pins a stable identifier with no dependency on a not-yet-approved shared-doc edit, so the barrier never eats a cascade rename. Adding `pdf` to the allowlist remains available as independent, decoupled, non-blocking downstream hygiene (it would unblock any future `*-pdf` skill) but is NOT a contract dependency and NOT a rename trigger for this campaign.

## Recorded Skill Contract — `dev-build-press-release-document`

(Recorded here; folder created at `08p`.)

- **Purpose / deliverable class:** render approved press-release markdown into a styled press-release PDF. One deliverable class; one reason to change (render engine + design-system gate).
- **Required inputs:** approved press-release markdown path; output PDF path under `seo/deliverables/pr/` (`{client}-press-release-mm-dd-yyyy.pdf`); client/display name and publish date (filename/title metadata); design-system evidence path OR a recorded operator decision authorizing agent-derived styling; optional logo/color assets when present.
- **Behavior:** render only. Must not draft, rewrite, humanize, research, or choose PR angles.
- **HALT condition:** HALT when no design-system evidence and no operator styling decision exists (visual authority must be explicit, never silently invented).
- **Engine prerequisite (resolve at `08p` before scaffolding):** the live render primitive emits PNG/JPEG only (`browser-core` / `connectors/browser-automation` Render path, `--format png|jpeg`); there is no PDF output anywhere in the framework. Add a `print_pdf` op to `browser-core` (Chrome CDP `Page.printToPDF`), reusing the existing rendering primitive rather than adding a parallel PDF library. Verify with a round-trip test rendering known HTML to a PDF on disk.
- **Shape:** `context: fork`, `disable-model-invocation: true`, `allowed-tools` without `Agent`/`Task`, `argument-hint`, `output-type: artifact`, declared `inputs.required[]`; required `kit/quickref.md`; Validation Checklist with output-existence, non-empty-size, no-placeholder, no-markdown-leakage, and styling-source-proof checks (`.claude/workflow/skill-shape-contract.md`).

## Reuse Map (no new skills)

| Capability (leaf) | Owner |
|---|---|
| Intake / fill master prompt (04) | orchestrator + browser-core + `_shared/business-data-discovery.md` |
| Angle pick (05), research build (06) | orchestrator + browser-core + blueprint-phase prompts + operator checkpoints |
| Research QA (07) | ChatGPT-UI QA prompt + deterministic framework-side checks owned by `07s` |
| Humanizer / anti-AI pass | ChatGPT authors it; framework backstops with `_shared/libraries/humanizer-validator` + `test-content-quality` |
| Deliverable extraction + save (08/09/10) | shared `connectors/browser-automation` (`eval`/`html`) + blueprint-phase prompts; final QA via `test-content-quality` / `test-audit-deliverable` |
| PDF render (within 08) | `dev-build-press-release-document` (created at `08p`) |
| Browser recording (11), pack promotion (12) | browser-core + the dry-run -> recipe -> candidate -> verified pack ladder |

## Ordered Execution Structure

1. Record the `dev-build-press-release-document` contract (name, inputs/outputs, deliverable class, reason-to-change, shape, Validation Checklist, design-system gate + HALT) in this brief.
2. Record the PDF-engine gap (`browser-core` = PNG/JPEG only) and the `print_pdf` / `Page.printToPDF` resolution as an `08p` prerequisite.
3. Record Decision 1 (creation deferred to `08p`; verification at `13s`).
4. Record Decision 2 (research-bundle QA: no new skill; ChatGPT-UI prompt + deterministic checks owned by `07s`; `test-audit-deliverable` reuse is doubtful on its target-skill contract and is `07s`'s call).
5. Record Decision 3 (extraction reuses existing `connectors/browser-automation` `eval`/`html`; no new skill/connector).
6. Record Decision 4 (hard-pin `dev-build-press-release-document`; `pdf` allowlist edit is decoupled optional hygiene).
7. Hand the resolved name to phase-02 before it hard-pins handoff identifiers.
8. Flag reference-index registration of the new skill as an `08p`/merge obligation.

## Deferred to the creating leaf (`08p`)

- [ ] Resolve the PDF engine (`print_pdf` / CDP `Page.printToPDF` on `browser-core`) and verify a round-trip HTML->PDF before scaffolding.
- [ ] Scaffold `dev-build-press-release-document` to skill-shape (frontmatter, `kit/quickref.md`, `inputs.required[]`, Validation Checklist, design-system gate + operator HALT, logo/color evidence on agent-derived branding).
- [ ] Reconcile `inputs.required[]` and the output path with the accepted `02p-pr-artifact-contracts` markdown shape and `seo/deliverables/pr/` path.
- [ ] Run `bun run skills:scan` / `bun run framework:verify`.
- [ ] Register in `.claude/docs/reference-index.md`.
- [ ] (Optional, decoupled) add `pdf` to the allowlist in `.claude/docs/naming-convention.md` only if a future `*-pdf` skill needs it; not required for this campaign.

## Regression Checklist

- [x] No writing skill is created.
- [x] No new top-level skill or connector is created in this contract leaf.
- [x] `test-content-quality` / `test-audit-deliverable` not broadened beyond documented scope.
- [x] `browser-core` and `_shared/subroutines/connectors/browser-automation.md` unmodified by this leaf.
- [x] Existing `dev-build-*` skills unchanged.
- [x] The recorded skill name is compliant without any `.claude/docs/naming-convention.md` edit.

## Rollout Notes

Mark phase-02/03 phases that consume `dev-build-press-release-document` as advisory/missing until the skill lands at `08p` and verification passes. The framework's role stays orchestration + extraction + rendering; ChatGPT remains the author.

## Done Means

- The accepted skill contract (one new skill, deferred to `08p`) + the reuse map are recorded so phase-02 can hard-pin a stable, compliant name.
- All four execution decisions are resolved with rationale and grounded in the live surfaces.
- The PDF-engine prerequisite is recorded as an `08p` blocker.

## Framework Anchors

### Skills

- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/test-audit-deliverable/` (incl. `SKILL.md`, `subroutines/checks/category-rules.md`)
- `.claude/skills/test-content-quality/`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/skills/_shared/libraries/humanizer-contract/`, `.claude/skills/_shared/libraries/humanizer-validator/`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/guides/creating-skills.md`
- `.claude/browser-core/scripts/browser-core.mjs`
- `issues/pr-blueprint-phasing/SERIES.md`

## Doc/Code Tensions

- **PDF-engine gap (live, load-bearing).** The skill contract names a styled-PDF deliverable, but the live render primitive emits PNG/JPEG only (`browser-core` / `connectors/browser-automation` Render `--format png|jpeg`); no PDF output exists anywhere in the framework. Resolution: add `print_pdf` (CDP `Page.printToPDF`) at `08p` before scaffolding; verify a round-trip HTML->PDF. This is the decisive reason creation defers out of the contract leaf.
- **`test-audit-deliverable` reuse mismatch.** The planning brief floated reusing `test-audit-deliverable` for research-bundle QA, but its live contract is target-skill/category-keyed (`inputs.required` = `target_skill` + `deliverable_paths`; HALTs without a resolvable `.claude/skills/[target_skill]/SKILL.md`; rule packs keyed to the nine skill-prefix categories). A ChatGPT-authored research bundle has no framework skill, so the harness cannot audit it. Resolution: no reuse promise here; `07s` decides the research-QA gate.
- **Naming token resolved.** `dev-build-styled-pdf` would have needed the `pdf` token (absent from the allowlist), making the barrier depend on a shared-doc edit. Resolved by hard-pinning the compliant `dev-build-press-release-document`; the `pdf` allowlist edit is now decoupled optional hygiene, not a contract dependency.
- **Authorship correction (inherited).** The framework does not author PR copy; ChatGPT does, via `browser-core`. Deliverable phases are prompt + extract + render. Carried from `planning/plan.md`.

## Review Addendum

- Last review date: 2026-05-28
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: D-merge-03p-pr-skill-contracts
- Summary: Independent contract review found no implementation defects. The record-only contract leaf satisfies the approved zero-writers scope, preserves framework files, and correctly defers skill creation/reference-index registration to `08p`.

### Fix Checklist

- [x] No required fixes; implementation contract satisfied.
  - [x] Verified changed surface is issue artifacts only; `.claude/` framework files are untouched.
  - [x] Re-checked the PDF-engine gap, `eval`/`html` extraction coverage, `test-audit-deliverable` target-skill mismatch, and `dev-build-press-release-document` naming compliance against live framework surfaces.
  - [x] Confirmed reference-index registration is correctly deferred because this leaf creates no new framework skill or file.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-05-28: Rewrote inherited intent to the approved zero-writers model. Leaf advanced `P-synth -> I-draft`.
- 2026-05-28: Implementation synthesis. Both consultant positions + rebuttals judged on the live surfaces; all four decisions resolved with no remaining fork. Defer skill creation to `08p` (engine gap + unsettled `02p` inputs decisive; Codex's create-now revised to defer in its rebuttal); research-bundle QA owned by `07s` with no new skill (`test-audit-deliverable` is target-skill-keyed and cannot audit a skill-less bundle); extraction reuses the existing shared `connectors/browser-automation` (`eval`/`html`); naming hard-pins the compliant `dev-build-press-release-document` with the `pdf` allowlist edit decoupled as optional hygiene. Recorded the renderer contract and the `print_pdf`/`Page.printToPDF` engine prerequisite. Leaf advanced `I-draft -> I-synth`; awaiting approval.
- 2026-05-28: Operator approved the implementation synthesis. Leaf advanced `I-synth -> I-ready`; execution is next.
- 2026-05-28: Implementation pass (record-only contract leaf). Re-verified the four load-bearing claims against live surfaces: (1) PDF-engine gap — `connectors/browser-automation` Render path (`render_html`/`capture_creative`) is `--format png|jpeg` only, no PDF output anywhere; (2) extraction — `eval` (structured page read) + `html` (outerHTML) already present in the shared connector; (3) naming — allowlist is `ia, qa, e2e, seo, ui, ux, api, db, ci, ga4, gtm` (no `pdf`), `build` is a controlled verb with precedent `dev-build-astro`, so `dev-build-press-release-document` is compliant on arrival (4 tokens after prefix, at the 2-4 ceiling); (4) `test-audit-deliverable` requires a `target_skill` resolving to a real `.claude/skills/[target_skill]/SKILL.md` and HALTs otherwise, so it cannot audit a skill-less research bundle. No framework file created or modified (skill-folder creation + reference-index registration deferred to `08p`); working tree carries only the issue-root renames. QA reviewer pass next; leaf to advance `I-ready -> C-ready` on clean QA.
- 2026-05-28: QA reviewer pass — PASS. Independently re-confirmed all four load-bearing claims against the live surfaces (engine gap PNG/JPEG-only; `eval`/`html` extraction present; `dev-build-press-release-document` compliant with `pdf` absent from the allowlist; `test-audit-deliverable` `target_skill`/HALT contract), verified the `.claude/` tree is untouched and no reference-index row was added (registration correctly deferred to `08p`), and checked off the six Regression Checklist items. No overreach, no missed-for-this-leaf items. Leaf advanced `I-ready -> C-ready` in both the worktree and main checkouts; single canonical root verified per checkout (filesystem + index). Ready for independent review.
- 2026-05-28: Review cycle by Codex using GPT-5. Contract review found no required fixes: issue artifacts only changed, framework anchors and Doc/Code Tensions are current, no framework-language drift blocks merge, no reference-index row is needed before `08p`, and deferred verification obligations are explicitly recorded. Leaf advanced `C-ready -> D-merge`.
