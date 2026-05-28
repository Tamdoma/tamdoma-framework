# Position

This leaf should implement the framework-owned skill contract now, not defer the skill to the integration leaf. The series barrier says phase-02 leaves need stable handoff names before they proceed, and the implementation brief already moved this issue into the implementation phase. Deferring the renderer until `13s` would leave the prompt-flow and deliverable leaves hard-pinning an advisory name instead of a real framework surface.

I agree with the corrected zero-writers premise: the framework should not create `write-*` skills for the press release, article, or journalist pitch. The source prompt makes ChatGPT the author of those deliverables, while the framework is responsible for orchestration, extraction, QA gates, and rendering. That matches the framework's skill model: phases invoke skills for one class of framework deliverable, while subroutines and browser operations handle narrower techniques (`.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/skill-shape-contract.md`).

The one skill that should exist from this leaf is the press-release PDF renderer. The live repo has `browser-core` rendering operations for HTML/image capture, but no PDF-producing skill or operation surfaced by `browser-core`; the existing dev skills are `dev-build-astro`, `dev-create-pitch`, deployment/domain skills, and anonymization, none of which own "approved markdown to styled press-release PDF." A new dev skill is justified by absence of primitive and by the single-outcome gate: one input class, one output class, one reason to change (`.claude/docs/llm-context.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`).

The name should not be `dev-build-styled-pdf` unless this implementation also updates the allowed-abbreviation list before any handoff hard-pins it. `pdf` is not in the current allowlist, and the implementation brief excludes editing `.claude/docs/naming-convention.md` here except as a recorded downstream task. My recommendation is to create the skill as `dev-build-press-release-document`: it keeps the controlled `build` verb, avoids the banned abbreviation problem, stays within the 2-4 token post-prefix limit, and names the requestable deliverable in domain terms (`.claude/docs/naming-convention.md`).

# Recommended Direction

1. Create `.claude/skills/dev-build-press-release-document/` in this leaf.
2. Define `SKILL.md` with the standard framework shape: frontmatter, `context: fork`, `disable-model-invocation: true`, no `Agent`/`Task` in `allowed-tools`, `argument-hint`, `output-type: artifact`, required inputs, a `kit/quickref.md`, process steps, output path contract, validation checklist, and handoff requirements (`.claude/guides/creating-skills.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator.md`).
3. Required inputs should be explicit and small:
   - approved press-release markdown path
   - output PDF path under `seo/deliverables/pr/`
   - client/display name and publish date values used for filename/title metadata
   - design-system evidence path, or a recorded operator decision authorizing agent-derived styling
   - optional logo/color assets when present
4. The skill should render only the approved press-release markdown into the final PDF file. It must not draft, rewrite, humanize, research, or choose PR angles.
5. The skill should HALT when no design-system evidence or operator styling decision exists. This keeps visual authority explicit instead of silently inventing a brand system.
6. The output contract should be a concrete PDF file at the artifact path accepted by `02p-pr-artifact-contracts`, plus an execution log and handoff notes.
7. Verification should include output existence, non-empty file size, no unresolved placeholders in source markdown, no obvious markdown leakage in the rendered output path, and proof that the styling source was either shared design-system evidence or an explicit operator decision.

For the other open items:

- Research-bundle QA should not become a new top-level skill in this leaf. Use the ChatGPT-UI research QA prompt as the judgment step, then have the future `07s-pr-research-qa` leaf define deterministic framework-side checks for QA verdict presence, source-ledger presence, placeholder absence, and calculated-finding status. If that later leaf proves it needs a reusable QA skill, the absence-of-primitive case will be sharper there. `test-content-quality` is markdown-page-specific, while `test-audit-deliverable` is a broad skill-deliverable QA engine; neither should be broadened here just to force-fit a research bundle (`.claude/workflow/skill-shape-contract.md`).
- Extraction wiring should remain `browser-core` plus a connector/extraction subroutine pattern, not a new top-level skill. The live `browser-core` adapter already owns navigation, typing, eval/html extraction, screenshots, and render operations, and connector subroutines are the established way for framework skills to call that surface (`.claude/workflow/orchestrator.md`).
- If the user later prefers the exact `dev-build-styled-pdf` name, the implementation must first update `.claude/docs/naming-convention.md` to allow `pdf`; otherwise phase-02 leaves should hard-pin `dev-build-press-release-document`.

# Risks

- Renaming away from `dev-build-styled-pdf` may surprise downstream plans that already mention that provisional ID. The fix is to record the resolved handoff name in `implementation/plan.md` during synthesis before phase-02 work starts.
- A PDF renderer can accidentally become a mini writing or design skill. Keep its inputs approved and its responsibility limited to render/build.
- Reusing `test-audit-deliverable` for research-bundle QA may look convenient but its contract is skill-deliverable validation with target-skill semantics. Forcing it here would create a quiet contract mismatch.
- A browser-core extraction subroutine for ChatGPT output will need a precise selector/output contract later; this leaf should name the ownership pattern, not over-specify another leaf's browser pack work.

# Simpler Alternative

Do not create any skill in this leaf. Instead, record only the skill contract and defer creation to `13s-pr-blueprint-integration`.

I do not recommend that alternative because the series dependency barrier needs accepted, stable handoff names before later leaves hard-pin them. A named but nonexistent renderer would keep the most concrete framework-owned deliverable in an advisory state.

# Checklist

- [ ] Create `.claude/skills/dev-build-press-release-document/SKILL.md`.
- [ ] Create `.claude/skills/dev-build-press-release-document/kit/quickref.md`.
- [ ] Keep the skill's process limited to rendering approved markdown into a press-release PDF.
- [ ] Require design-system evidence or explicit operator styling authorization.
- [ ] Do not create writing skills.
- [ ] Do not create `test-audit-research-bundle` in this leaf.
- [ ] Record the final renderer skill name in `implementation/plan.md` during synthesis.
- [ ] Update `.claude/docs/reference-index.md` for the new skill.
- [ ] Run `bun run skills:scan` and `bun run framework:verify` after the skill is created.

## Rebuttal Addendum

Claude's strongest correction is the PDF engine gap. I accept that the live browser automation connector and `browser-core` render surface expose `render_html` / `capture_creative` as PNG/JPEG outputs, not PDF outputs. That means my initial "create the renderer now" recommendation is only safe if this leaf is also authorized to extend `browser-core` with a PDF operation. The implementation brief does not authorize that broader core-renderer change; it asks this leaf to settle the skill contract and reuse existing primitives. A nonfunctional skill folder would be worse than a forward contract, and a parallel PDF library would cut across the shared browser-rendering surface the framework already routes through (`.claude/workflow/orchestrator.md`, `.claude/workflow/skill-shape-contract.md`).

So I revise the create-now point: synthesis should not create the executable renderer skill in this leaf unless it also explicitly adds the missing browser-core PDF primitive and verifies it. The lower-risk implementation contract is to hard-pin the renderer name, required inputs, output path, design-system gate, and the `print_pdf` / `Page.printToPDF` prerequisite, then assign actual skill creation to the first consumer leaf that owns the press-release PDF deliverable. This keeps phase-02 leaves from guessing the contract without pretending the runtime surface exists already (`.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator.md`).

I still disagree with treating the exact `dev-build-styled-pdf` spelling as automatically settled inside this leaf. `pdf` is a reasonable abbreviation, but it is not currently allowlisted, and this brief explicitly excludes editing `.claude/docs/naming-convention.md` here except as a downstream obligation. If synthesis chooses Claude's defer-build path, the safe contract is: preferred future name `dev-build-styled-pdf`, blocked on adding `pdf` to the allowlist in the creating leaf; fallback name `dev-build-press-release-document` if that shared-doc edit is rejected. That preserves phase-02 handoff stability while keeping the naming contract honest (`.claude/docs/naming-convention.md`).

On research-bundle QA, I agree there should be no new `test-audit-research-bundle` in this leaf. I do not fully accept the stronger claim that `test-audit-deliverable` definitively covers the research bundle by adding a rule pack. Its current contract audits outputs for a `target_skill` and derives category/quality criteria from a target skill definition; the research bundle is a phase artifact whose producing surface still belongs to a later leaf. The better resolution is narrower: record `test-audit-deliverable` as the preferred reuse candidate, and make `07s-pr-research-qa` prove the target-skill/rule-pack fit before authoring a new audit surface. This avoids duplicating the audit harness while avoiding a contract promise this leaf cannot yet verify (`.claude/workflow/skill-shape-contract.md`).

On extraction, I accept Claude's simplification. The existing shared browser connector already exposes `eval` and `html`, so this leaf only needs to record that ChatGPT markdown-block extraction reuses the shared browser automation connector. A future leaf can define selectors, DOM reads, and output schemas without introducing a top-level extraction skill or a parallel connector (`.claude/workflow/skill-shape-contract.md`).

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-28: Initial independent Codex implementation position written.
- 2026-05-28: Rebuttal addendum written against Claude's independent implementation position.
