# Brief: leaf review, purchase-decline-stop

You are a consultant slot (your letter is in the prompt). Review the draft as the implementer who must build it. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Draft

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/leaf-drafts/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/leaf-drafts/decline-stop/brief.md, design.md, readiness.yaml, state.yaml

Context you may read: the live code and tests under /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-domain-purchase/, the fork files /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/forks/decline-stop.md and decline-report.md, and the leaf file rules in /home/ivan/.claude/skills/chart-issues/assets/shapes.md section `## Leaf files` and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

## Task

Return only disagreements, each with evidence (file and function, or section) and the exact fix: a criterion that cannot pass within the leaf's ownership, one that HEAD already passes where the brief says it fails, a binding decision misquoted or missing, a consumer of a changed state not named, a test-shape rule broken (a criterion naming a test file, assertion or count; a hand-copied list), wording an implementer would have to guess at. Number them F1, F2, and so on. If you find none, say so in one line.

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/leaf-review-<your letter>.md (for example leaf-review-B.md), then run `hc send t3k "done <your letter>: <return path>"`.
