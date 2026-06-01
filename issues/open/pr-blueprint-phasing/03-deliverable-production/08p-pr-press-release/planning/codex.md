# Position

The press release phase should be split internally between writing and rendering, even if it appears as one operator-facing deliverable phase. Markdown and PDF have different failure modes: markdown can be unsupported or placeholder-filled, while PDF can be badly styled or unopenable.

# Recommended Direction

Draft the press release from QA-approved research only, save markdown source, then render the PDF through `dev-build-pr-pdf` or equivalent. The styling gate should be blocking: use a global shared design system when present; otherwise halt for operator choice. This respects the framework split between runtime evidence and root deliverables (`.claude/docs/architecture.md`).

The press release should include a methodology note and source note. That keeps data-led PR claims defensible when journalists or distribution platforms inspect the basis.

# Risks

- If markdown is not saved, the PDF is hard to regenerate or edit.
- If no design-system branch exists, the renderer will improvise styling run by run.
- If final copy can bypass research QA approval, unsupported claims can reach the PDF.

# Simpler Alternative

Save only a markdown press release and skip PDF rendering. I reject this because the operator explicitly asked for a distribution-ready PDF.

# Checklist

- [ ] Consume QA-approved findings only.
- [ ] Save raw markdown source.
- [ ] Render PDF with design-system gate.
- [ ] Use requested PDF filename convention.
- [ ] Check placeholder absence and PDF openability.
- [ ] Require operator approval.

## Detailed Planning Notes

The press release phase should be treated as two linked deliverables: a raw markdown source and a PDF distribution artifact. The markdown source is necessary because ChatGPT output must be copy-pasteable, inspectable, and regenerable. The PDF is necessary because the operator explicitly wants a press release distribution deliverable. The blueprint should never render a PDF from hidden conversation text without first saving the markdown source.

The input boundary should be strict. This phase consumes the selected angle, research bundle, and approved research QA report. It should not run new calculations, discover new sources, or shift the story angle because those behaviors belong upstream. If the writer sees a gap, it should return a revision request against the research bundle rather than filling the gap with prose.

The press release structure should be predictable enough to validate. I would require headline, subheadline, dateline, lead, body, client quote or quote placeholder policy, methodology note, source note, boilerplate, and media contact treatment. If media contact data is not known, the output should either omit it according to the contract or use an explicit operator-supplied placeholder category that is allowed by the artifact contract. It should never leak `[insert contact]` into final deliverables.

The PDF style branch is a real gate. If a global shared design system exists, the renderer uses it. If not, the phase halts and asks the operator whether to run the design-system mini-blueprint or let the agent derive styling from the client's website logo/colors. That choice must be recorded. "Just make a nice PDF" is not a stable framework behavior.

Verification should inspect both content and binary output. Content checks should cover placeholder text, unsupported claims, missing methodology/source notes, and mismatch with QA-approved findings. PDF checks should cover file existence, file size, openability, text extraction, and whether the expected title/client name appears. If visual rendering tooling exists, this issue should require at least one rendered-page/screenshot inspection for obvious layout problems.

The operator checkpoint belongs after the PDF exists, not after markdown only. The operator needs to approve the thing that will be distributed. If the operator asks for edits, the workflow should regenerate markdown first and then regenerate the PDF from that markdown, keeping the source of truth clear.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
