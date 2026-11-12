# Brief: leaf review, chart review-metadata-suffix

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The fork of this chart is settled (1a 2a). A drafted one work order ("leaf") for it. Another agent will plan and build that leaf later with only these files in hand.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `c4c0a819c9`).

## Task

Review each draft as the implementer who receives it. Return disagreements only, each with evidence (file and function, or a command you ran and its result). Say "no disagreement" for a file you accept.

Drafts, read all five:

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892/scratchpad/leaf/review-metadata-suffix/ISSUE.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892/scratchpad/leaf/review-metadata-suffix/review-suffix-promise/brief.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892/scratchpad/leaf/review-metadata-suffix/review-suffix-promise/design.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892/scratchpad/leaf/review-metadata-suffix/review-suffix-promise/readiness.yaml`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892/scratchpad/leaf/review-metadata-suffix/review-suffix-promise/state.yaml`

Check at least:

1. Each done-criterion can be met inside the owned surfaces, and each states a result, never a test file, an assertion or a test count.
2. Each part a criterion rests on that exists before the leaf builds (the context builder for each route, the check's present behavior, the test file) is reached by a `proofs` entry and not only by a `limits` line.
3. The proof forms the design names are the cheapest that prove each criterion, and each deliberate break really turns its case red.
4. Every binding decision of the fork's `## Taken` has a home in the design, and the copy is verbatim.
5. Nothing in the leaf changes what the check refuses, and nothing needs a paid call, a grant or an input.
6. The leaf touches no path under `issues/`.
7. Any surface the change reaches that the design does not name (another reader of `lanes/website.md`, another route, a test or manifest that pins the lane text).
8. Your held disagreement D1 is stated the way you hold it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below. Do not edit the drafts.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Context you receive

- The settled fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/forks/suffix-promise.md`, sections `## Findings` and `## Taken`.
- The chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/CHART.md`, sections `## Destination` and `## Off route`.
- The leaf shapes the drafts must follow: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, sections `## Leaf files` and `## Preflight and validation`.
- The standing design the drafts interpret: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- A leaf of the same form already handed off: `/home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/chrome-label-owner/`.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/subroutines/lanes/website.md`, section `## Process`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/SKILL.md`, front matter `routes`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/scripts/check-review-edit.ts`: `websitePage`, `comparePage`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/review-copy-edit.test.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/inject-context.ts` and `context-build.ts` `buildContext`.
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: `hooks:selftest`, `framework:verify:cheap`, `framework:verify:core`.

## Return

Write your review to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/leaf-review-B.md`. Plain words, short lines, one numbered disagreement per point with its evidence and the change you want.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/slots/leaf-review-B.md"
```
