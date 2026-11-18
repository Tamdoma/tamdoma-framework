# Rebuttal brief: installed-site-recovery

You are a consultant on a chart door (chart-issues skill). Your slot letter is in the prompt that sent you here (B, C, D or E). Work read-only: edit no repo file except your own return file.

## Task

Read only the merged notes at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/slots/map-merged.md`. Return one disagreement-only rebuttal: each point where the merge misstates your map or the code, each option you still reject with the evidence, and anything the merge dropped that changes a leaf. Cite head file:line. Skip points you agree with. About 300 to 700 words.

Settle these where you hold evidence, with a pick and a reason:

1. Q1: a foreign `_redirects` rule with the same source as a region rule. Identical target: allowed or refused? Different target: refused, or recorded for map review?
2. Q3: after the rebuild route (Q2), which callers still run a gated `build-verify` on a site set up before build-origin? Name them by file. Then: recovery command, migrate-to-baseline step, or build-time install?
3. Q4 #680: which close path runs the route's skipped verification gates, promotion and step commit for an accepted residue: `recheck-completion.ts` after a completion change, or the existing bare `advance-phase.ts --from`? Cite the lines.
4. Q6: if the manual `review-and-plan` plan is written to `.spec/workspaces/<ws>/user/`, what breaks for `apply-approved-fixes` and `verify-applied-fixes`, which read `execution_plan_path`? And does any code or doc read `consumers:` from `promotion.yaml`?

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges, for process text.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/slots/rebuttal-<your slot letter>.md`.
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
