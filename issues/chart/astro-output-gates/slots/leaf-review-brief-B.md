# Brief for slot B: leaf review (chart astro-output-gates)

Reading rule: read process text by named section, bounded output, at most once per session; full source allowed when it is the subject (here the drafts and the code they name).

Review each draft leaf as its implementer would. Drafts:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/77367f00-faae-447b-b550-92fb714a1d34/scratchpad/drafts/raster-image-gate/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/77367f00-faae-447b-b550-92fb714a1d34/scratchpad/drafts/raster-image-gate/raster-image-gate/{brief.md,design.md,readiness.yaml,state-draft.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/77367f00-faae-447b-b550-92fb714a1d34/scratchpad/drafts/social-preview-card/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/77367f00-faae-447b-b550-92fb714a1d34/scratchpad/drafts/social-preview-card/social-card-static/{brief.md,design.md,readiness.yaml,state-draft.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/77367f00-faae-447b-b550-92fb714a1d34/scratchpad/drafts/social-preview-card/social-card-emdash/{brief.md,design.md,readiness.yaml,state-draft.yaml}

Rules they must meet: /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections "Leaf files" and "Preflight and validation" (second paragraph: the implementer audit), and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Note one cut made after the forks: social-card-static no longer changes the kit layout's base handling (D6), because no test on main renders .astro layouts; a non-root-base site whose tags miss the base fails the gate instead.

Return disagreements only, each with leaf, file, the line or criterion, the defect, evidence (path and what you read) and the fix: criteria that cannot be fulfilled within ownership, missing binding decisions, wrong file or function names, criteria naming a test file or count, missing machinery, cross-leaf promises without an owner, wrong blocked-by. "none" per leaf when clean.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/leaf-review-B.md

When the return file is written, run: hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/leaf-review-B.md"
