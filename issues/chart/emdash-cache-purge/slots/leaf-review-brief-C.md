# Leaf review brief: emdash-cache-purge (slot C)

You are slot C, a consultant to the chart door (slot A, terminal t1xr). Review each draft leaf as the implementer who will plan and build it. The handoff tree: one issue `emdash-cache-purge` owning Tamdoma/tamdoma-framework#873 and #874, two parallel leaves, no blocked-by.

This exchange also carries the final-shape check for A's picks after the map rebuttals: read the three fork files' `## Taken` and `## Charting proofs` sections and say whether any pick conflicts with the evidence or with your rebuttal.

## Read

1. Drafts (the subject, whole files): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/cd9c7429-c35d-4796-9efa-23c2b7603ff3/scratchpad/leaves/scheduled-sweep-purge/{brief.md,design.md,readiness.yaml,state.yaml} and /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/cd9c7429-c35d-4796-9efa-23c2b7603ff3/scratchpad/leaves/purge-refusal-log/{brief.md,design.md,readiness.yaml,state.yaml}.
2. Forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/forks/sweep-route.md, refusal-log.md, proof-split.md (sections `## Findings`, `## Charting proofs`, `## Taken`).
3. Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/CHART.md sections `## Destination` and `## Off route`.
4. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (whole file, short).
5. Live surfaces as you need them: the kit files the drafts name, `.claude/skills/dev-build-astro/test/emdash-kit/` (worker-response and cache-response tests, fixture site), `.claude/skills/dev-build-emdash/scripts/write-profile.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` and its test.

## Return

Per leaf: each done-criterion you could not fulfil within the leaf's ownership, or whose proof would not catch the failure; each binding decision without a home; each claim about existing code that is wrong (with file and function); missing exclusions; anything the plan would have to guess. Tag each item Fix (a concrete defect, with evidence) or Note. Then the final-shape check result. Say "none" where you find nothing. At most 700 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. Do not run paid model launches, deploys or any Cloudflare write.

## Report step

Write your return file at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/slots/leaf-review-C.md`, then run `hc send t1xr "done C: <return path>"`.
