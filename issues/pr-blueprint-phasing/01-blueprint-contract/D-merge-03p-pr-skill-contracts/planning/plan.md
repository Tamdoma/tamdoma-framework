# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `01-blueprint-contract`
Issue root: `issues/pr-blueprint-phasing/01-blueprint-contract/P-synth-03p-pr-skill-contracts/`

Status: Synthesized, operator-corrected to a zero-writers model; awaiting approval. Leaf stays `P-synth`.

## User Intent Snapshot

Requested change: Decide whether the PR blueprint needs new framework skills and define their shape according to the framework skill creation standards.

Outcome sought: A skill plan that uses existing skills where they fit and proposes new skills only when the deliverable class is distinct enough to pass the skill gates.

Why this matters now: This leaf's accepted names/ownership are the contract every phase-02 prompt-flow leaf hard-pins into its handoff surfaces (series dependency barrier). The first-cut consultant debate (one vs three writing skills) rested on a false premise — that the framework authors the copy — which the source prompt disproves. Getting the ownership model right matters more than the writer count.

Constraints and exclusions: Follow skill naming conventions and skill-shape rules. Do not invent broad multi-mode skills. Do not create skills in this planning leaf. Do not model the framework as the author of PR copy.

Decision trigger: The plan is ready when it names which capabilities reuse existing skills/primitives and which (if any) must become new `write-*`, `test-*`, or `dev-*` skills.

## Corrected Premise (load-bearing)

The whole campaign — including the press release, the website research article, the journalist pitches, and the humanizer / anti-AI editorial pass — is authored **by ChatGPT inside the ChatGPT UI**, driven through `browser-core` against `chatgpt.com`. The master prompt (`issues/pr-blueprint-phasing/source-pr-prompt.md`) instructs ChatGPT to produce the finished, publishable artifacts itself (its Phases 16, 17, 20, 23, 24 F/G/H).

The framework therefore does **not** author copy. Its role in every deliverable phase is: fill/submit the prompt, gate on operator checkpoints and research-QA, **extract** the raw markdown blocks ChatGPT returns, **save** them as deliverable files, and **render** the press-release PDF. This is orchestration, extraction, and rendering — not writing. The series' own leaf scopes already say so: `08p` is "Raw markdown block extraction, PDF rendering, design-system gate"; `09p` produces extracted markdown a future website blueprint consumes; `10p` encodes pitch best-practice "into the phase prompt/subroutine."

Consequence: the three `write-draft-*` skills (and Codex's single `write-draft-pr-campaign`) are mismodeled at the root — the verb `draft` asserts authoring the framework does not do. The corrected answer is **zero writing skills.**

## Scope

- Apply the direct-ask, single-outcome, and single-reason-to-change gates from the framework skill guidance.
- Inspect existing `write-*`, `test-*`, `dev-*`, `meta-*` skills and shared primitives for fit.
- Propose new skills only where no existing primitive owns the outcome.
- Decide where prompt/extraction/QA/render responsibilities live (orchestrator + browser-core + blueprint-phase prompts + existing skills vs new skills).

## Non-Goals

- Do not create new skill folders.
- Do not model the framework as the author of PR copy.
- Do not edit `.claude/docs/naming-convention.md` in this planning leaf; record any allowlist edit as a downstream obligation.
- Do not decide final implementation details for every subroutine.

## Deliverables

- Skill sufficiency assessment under the corrected premise (reuse vs new, per capability).
- The one genuinely-new skill's contract (`dev-build-styled-pdf`).
- Explicit reuse map for intake, prompt-flow, research-QA, extraction, humanizer, and recording.
- Open items the implementation/next consult must confirm (research-bundle QA gate; extraction wiring; PDF naming).

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md` (the master prompt — proves ChatGPT authors all deliverables)
- `issues/P-draft-pr-blueprint-phasing.md` (parent seed — the framework's role is orchestration/extraction/rendering)
- `issues/pr-blueprint-phasing/SERIES.md`
- `.claude/workflow/orchestrator.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/naming-convention.md`, `.claude/docs/reference-index.md`
- `.claude/browser-core/scripts/browser-core.mjs`; `.claude/skills/write-network-link-plan/subroutines/connectors/browser-core-verify.md` (browser-core invocation pattern)
- `.claude/skills/test-content-quality/` (deterministic humanizer/placeholder gate for markdown deliverables)
- `.claude/skills/test-audit-deliverable/` (rule-pack deliverable validation, incl. `libraries/rules/writing.md`)
- `.claude/skills/_shared/business-data-discovery.md`; `.claude/skills/_shared/libraries/humanizer-contract/`, `.../humanizer-validator/`
- `planning/claude.md`, `planning/codex.md` (prior debate — now superseded; see Doc/Code Tensions)

## Findings

- ChatGPT authors every deliverable and runs the humanizer pass; the framework extracts and renders (see Corrected Premise).
- No markdown -> PDF renderer exists in the framework (`dev-create-pitch` builds Astro/HTML, not PDF; `dev-build-astro` builds websites). PDF rendering with a design-system gate is genuinely uncovered and framework-side — ChatGPT cannot emit a styled PDF file.
- Intake is covered by `_shared/business-data-discovery.md` + orchestrator + browser-core.
- Prompt submission and structured output extraction are `browser-core` script work, wired through a connector subroutine (pattern: `connectors/browser-core-verify.md`) and the browser-recording leaf (`11p`), not a writing skill.
- Final-copy QA (placeholder absence, anti-AI smell, field-leak) maps onto the existing deterministic gate `test-content-quality` (pass-1 humanizer-contract rules) and/or `test-audit-deliverable` rule packs.
- The research-bundle QA (`07`) judgment is performed by a separate ChatGPT-UI prompt; the framework side is a deterministic gate verifying the QA verdict + source-ledger presence + placeholder absence before final copy.
- Naming: in the corrected inventory only `dev-build-styled-pdf` carries an out-of-allowlist token (`pdf`); the allowed list is `ia, qa, e2e, seo, ui, ux, api, db, ci, ga4, gtm` (`.claude/docs/naming-convention.md`). `pr` appears in no skill name.

## Decision

Reuse existing primitives for the entire workflow except PDF rendering. **One new skill.** No skill is created in this planning leaf.

New skill (one):

1. **`dev-build-styled-pdf`** — renders approved press-release markdown into a styled PDF with the design-system gate; HALTs for operator choice / mini-blueprint when no design system exists; records logo/color evidence if agent-derived branding is approved. Input = approved press-release markdown; output = `{client}-press-release-mm-dd-yyyy.pdf`. Verb `build` is correct. Naming residual: add `pdf` to the allowlist (downstream edit) or use a precise non-abbreviated object keeping verb `build`.

Reuse — no new skill:

| Capability (leaf) | Owner |
|---|---|
| Intake / fill master prompt (04) | orchestrator + browser-core + `_shared/business-data-discovery.md` |
| Angle pick (05), research build (06) | orchestrator + browser-core + blueprint-phase prompts + operator checkpoints |
| Research QA prompt (07) | a ChatGPT-UI QA prompt (blueprint-phase artifact); framework-side gate reuses `test-audit-deliverable` / `test-content-quality` |
| Humanizer / anti-AI pass (in 16/17/20/23) | ChatGPT authors it; framework backstops with `_shared/libraries/humanizer-validator` + `test-content-quality` |
| Deliverable extraction + save (08/09/10) | blueprint-phase prompts + browser-core capture; final QA via `test-content-quality` / `test-audit-deliverable` |
| PDF render (within 08) | **`dev-build-styled-pdf`** (the one new skill) |
| Browser recording (11), pack promotion (12) | browser-core + the dry-run -> recipe -> candidate -> verified pack ladder |

Rejected: three `write-draft-*` writers and one `write-draft-pr-campaign` (both assume the framework authors copy — it does not); `test-audit-research-bundle` as a *new* skill pending the reuse check below.

## Open Items (confirm in implementation / next consult)

1. **Research-bundle QA gate (07):** confirm whether `test-audit-deliverable` (rule-pack-driven) or `test-content-quality` (markdown-page-specific) can validate the research-bundle artifact (source ledger + method + findings), or whether a thin new `test-audit-research-bundle` is justified because the research bundle is not a markdown page deliverable. Prefer reuse; add only if neither fits, with the absence-of-primitive justification recorded.
2. **Extraction wiring:** confirm a `browser-core` capture + connector subroutine (pattern: `connectors/browser-core-verify.md`) covers structured ChatGPT-output extraction, vs a thin extraction subroutine under the browser-recording leaf. No new top-level skill either way.
3. **`dev-build-styled-pdf` naming:** add `pdf` to the allowlist (recorded downstream edit) vs precise non-abbreviated rename keeping verb `build`. Must resolve before phase-02 hard-pins identifiers.

## Dependencies

- Final skill name(s) handed to phase-02 prompt-flow leaves before they hard-pin handoff names (series dependency barrier).
- Extraction output paths reconciled with leaf `02p-pr-artifact-contracts` (`seo/deliverables/pr/`).
- The `pdf` naming resolution settled before phase-02 hard-pins identifiers.

## Detailed Checklist

### Skill gate checks

- [ ] Confirm `dev-build-styled-pdf` is requestable by name, produces one deliverable class (styled PDF), and has one reason to change (render engine + design-system gate).
- [ ] Confirm intake, angle, research, deliverable extraction, recording, and promotion are NOT modeled as new `write/test/dev` skills.
- [ ] Confirm no proposed name uses a banned abbreviation, or that the allowlist edit is scoped to a downstream leaf.

### Reuse verification

- [ ] Confirm `_shared/business-data-discovery.md` covers prompt-variable intake.
- [ ] Confirm `browser-core` + a connector subroutine covers prompt submission and raw-markdown extraction.
- [ ] Confirm `test-content-quality` and/or `test-audit-deliverable` cover final-copy placeholder/anti-AI/field-leak QA.
- [ ] Confirm `_shared/libraries/humanizer-contract` + `humanizer-validator` back the editorial pass.
- [ ] Resolve Open Item 1 (research-bundle QA gate: reuse vs thin new audit).

### `dev-build-styled-pdf` contract

- [ ] Input = approved press-release markdown; output = `{client}-press-release-mm-dd-yyyy.pdf` under `seo/deliverables/pr/`.
- [ ] Uses global shared design system when present; HALTs for operator choice / mini-blueprint when absent; records logo/color evidence if agent-derived branding is approved.
- [ ] Frontmatter: `context: fork`, `disable-model-invocation: true`, `allowed-tools` without `Agent`/`Task`, `argument-hint`, `output-type: artifact`, declared `inputs.required[]`; required `kit/quickref.md`; Validation Checklist with output-existence + no-placeholder checks.
- [ ] Resolve Open Item 3 (naming).

### Cross-leaf coordination

- [ ] Skill name(s) handed to phase-02 leaves before they hard-pin handoff names.
- [ ] Extraction output paths reconciled with leaf `02p-pr-artifact-contracts`.
- [ ] Reference-index registration of `dev-build-styled-pdf` flagged as an implementation/merge obligation.

## Acceptance Criteria

- The plan follows framework naming and shape contracts.
- The plan names which capabilities reuse existing skills/primitives and which (if any) become new skills, grounded in the live surfaces and the source prompt.
- The plan models the framework as orchestrator/extractor/renderer, not author.
- The naming residual for `dev-build-styled-pdf` is decided, with the downstream edit (or fallback) recorded.
- Implementation can proceed through `meta-create-skill` without guessing names or ownership.

## Done Means

- Planning records the corrected zero-writers decision, the reuse map, the one new skill's contract, and the open items.
- Synthesis is complete (operator-corrected) and awaiting approval.

## Framework Anchors

### Skills

- `.claude/skills/test-content-quality/`
- `.claude/skills/test-audit-deliverable/`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/skills/_shared/libraries/humanizer-contract/`, `.claude/skills/_shared/libraries/humanizer-validator/`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- None consulted during the synthesis grounding pass.

### Root Artifacts

- `.claude/guides/creating-skills.md`
- `issues/pr-blueprint-phasing/SERIES.md`
- `.claude/browser-core/scripts/browser-core.mjs`

## Doc/Code Tensions

- **The brief and both consultant positions mismodeled authorship.** The original `plan.md`, `claude.md`, and `codex.md` debated one vs three `write-draft-*` skills on the assumption that the framework authors PR copy. The source prompt (`issues/pr-blueprint-phasing/source-pr-prompt.md`) shows ChatGPT authors all deliverables and the humanizer pass; the framework orchestrates, extracts, and renders. Resolved term: no framework writing skills; deliverable phases are prompt + extract + render. Both consultant files are reset/superseded against this corrected premise (operator decision, 2026-05-28).
- `dev-build-styled-pdf` requires the `pdf` token, absent from the allowed-abbreviation list in `.claude/docs/naming-convention.md`. Resolution: add `pdf` to the list as a one-line downstream implementation/merge-leaf edit; fallback is a precise non-abbreviated rename keeping verb `build`. Out of scope for this planning leaf.

## Addendum Log

- 2026-05-27: Materialized skill-contract leaf.
- 2026-05-28: Planning synthesis (first cut) merged both consultant positions into a five-skill decision (three writers + audit + PDF).
- 2026-05-28: Operator correction. The source prompt shows ChatGPT authors all copy; the framework-authors premise behind the writer-count debate is void. Rewrote the brief to a zero-writers model: one new skill (`dev-build-styled-pdf`), everything else reused (orchestrator + browser-core + `_shared/business-data-discovery` + `test-content-quality`/`test-audit-deliverable` + humanizer libraries + pack ladder). Recorded three open items (research-bundle QA gate reuse-vs-thin-audit; extraction wiring; PDF naming). Both consultant positions reset/superseded. Leaf stays `P-synth` pending approval.
