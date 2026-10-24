# Leaf review brief, slot B

You are consultant slot B for chart emdash-admin-login. Review two draft leaf contracts as the implementer who will receive them. Return disagreements only, each with evidence (file path and what you read there, or a doc URL and date). Say "none" for a leaf with no disagreement.

Reading rule: read process text by named section for the step you are answering; locate a section before reading it, batch independent reads in one call with output bounded to those sections, read content you already hold at most once per session. Sections you have not read, changed content and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Drafts (read in full)

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/drafts/emdash-admin-login/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/drafts/emdash-admin-login/cms-sender-name/brief.md, design.md, readiness.yaml, state.yaml
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/drafts/emdash-admin-login/go-live-email-gate/brief.md, design.md, readiness.yaml, state.yaml

## Context

- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/CHART.md (sections Destination, Forks taken, Off route, Autopilot)
- Taken forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/forks/cms-sender.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/forks/admin-continuity.md (section Taken)
- Rules the contracts must meet: /home/ivan/.claude/skills/chart-issues/assets/shapes.md (sections "Leaf files", "Preflight and validation") and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Repo: /home/ivan/Work/infra/tamdoma/framework (main). Surfaces: .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs, .claude/skills/dev-build-emdash/scripts/write-profile.ts, verify-go-live.ts, launch-core.ts, verify-client-acceptance.ts, subroutines/launch/go-live-ready.md, test/write-profile.test.ts, test/go-live-checks.test.ts

## Check for each leaf

1. Each done-criterion is an observable result inside the leaf's ownership, fulfillable with the named surfaces, and not a test file, assertion or test count.
2. Each binding decision has a home or an explicit exclusion; nothing contradicts the Taken text.
3. Literal interfaces (paths, flags, error codes, headers, response fields) match the live code you inspect.
4. Anything the implementer would have to guess.

Do not edit any file except your return file.

## Return

Write your return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/slots/leaves-review-B.md
