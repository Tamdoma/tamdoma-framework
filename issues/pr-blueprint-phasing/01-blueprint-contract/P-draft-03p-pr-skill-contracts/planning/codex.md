# Position

The blueprint needs at least two new skills and probably three: `write-draft-pr-campaign`, `test-audit-pr-research`, and `dev-build-pr-pdf`. Existing writing skills do not cleanly own data-led PR campaign production, and `write-draft-pitch-copy` is scoped to client pitch presentations rather than journalist outreach (`.claude/skills/write-draft-pitch-copy/SKILL.md`).

# Recommended Direction

Create `write-draft-pr-campaign` as the campaign content-pack owner, with subroutines for prompt filling, angle option generation, press release drafting, research article drafting, and journalist pitch drafting. This keeps the deliverable family together while still respecting subroutine ownership for phase-specific procedures (`.claude/workflow/skill-shape-contract.md`).

Create `test-audit-pr-research` as a separate QA/audit skill because the reason to change is different: QA standards change when source verification, calculation review, or publishability criteria change. The research QA phase must be independent enough to challenge the research rather than merely continue the same drafting flow.

Create `dev-build-pr-pdf` for PDF rendering because it has a development/rendering output and a design-system gate. It should not live inside the writing skill.

# Risks

- A single mega-skill would fail the framework's single-outcome pressure and become hard to verify.
- Splitting press release, article, and pitch into three separate writing skills may create too much orchestration overhead before the workflow has proven stable.
- PDF rendering inside a writing skill would blur content creation and document build responsibilities.

# Simpler Alternative

Use `write-content` for all markdown and manual PDF rendering. I reject this because `write-content` is website IA/wireframe copy, not PR campaign research and media outreach content.

# Checklist

- [ ] New skill names follow controlled naming.
- [ ] `write-draft-pr-campaign` owns campaign copy pack outputs only.
- [ ] `test-audit-pr-research` owns approve/revise/blocked research QA output.
- [ ] `dev-build-pr-pdf` owns PDF render output.
- [ ] Subroutines stay leaf procedures and do not spawn sibling skills.
- [ ] Skill creation uses `meta-create-skill` standards.

## Detailed Planning Notes

I would not use existing `write-content` for this blueprint. It is built around website IA and wireframe inputs. This PR workflow starts from a client business context, a campaign angle, a research bundle, and an research QA artifact. Those inputs are materially different, and forcing them into website-copy vocabulary would either weaken the PR workflow or mutate `write-content` into a broad writing catch-all.

I would also not use `write-draft-pitch-copy` for the journalist pitch. That skill is for client pitch presentation copy, with narration and presentation-section concerns. A journalist pitch is outreach copy: concise, beat-aware, data-led, and designed to get a reporter to ask for more. The word "pitch" overlaps, but the deliverable class does not.

The hardest call is whether `write-draft-pr-campaign` is too wide. I think it passes if we define the outcome as one campaign content pack. Press release markdown, research article markdown, and journalist pitch markdown are different artifacts, but they are not independent products in this workflow. They all consume the same selected angle and QA-approved research. They should share constraints around source use, no re-opened calculations, raw markdown blocks, and placeholder checks. Splitting them into three separate skills would be cleaner on paper but may create boilerplate-heavy coordination before the PR workflow has matured.

The research QA check should be separate. It has a different reason to change: source standards, calculation review, proxy acceptability, and publishability rules. Keeping it outside the drafting skill is important because the QA phase must be able to say "revise" or "blocked" without being emotionally committed to the copy. That maps better to a `test-audit-*` skill than a writing subroutine under the framework's controlled verb vocabulary.

The PDF renderer should also be separate. PDF generation is not copywriting. It has file conversion, typography, logo/color styling, design-system fallback, and render verification concerns. A `dev-build-pr-pdf` skill is more honest than asking a writing skill to create a binary document.

Subroutines inside `write-draft-pr-campaign` should be phase-specific procedures, not mini-skills. Good candidates are `planning/fill-master-prompt`, `planning/generate-angle-options`, `drafting/draft-press-release`, `drafting/draft-research-article`, and `drafting/draft-journalist-pitch`. They should not spawn other skills. The blueprint owns inter-skill sequencing; subroutines own local procedure.

If implementation wants a smaller first version, I would still keep the three-skill boundary in the plan and implement only the minimum viable subroutines needed for the blueprint. What I would not do is invent `write-do-pr` or `admin-run-chatgpt-pr`; both would become vague multi-mode skills quickly.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
