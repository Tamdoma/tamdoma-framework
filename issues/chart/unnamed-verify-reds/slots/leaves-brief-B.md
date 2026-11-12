# Brief: leaf review, chart unnamed-verify-reds

You are slot B. The repairs fork is taken (forks/repairs.md `## Taken`, with your F1 adopted). A drafted three leaves. Review each draft as the implementer who must plan and build it. Return only disagreements, each with evidence: a done-criterion that cannot be met inside the leaf's owned surfaces, a criterion that names a test file, assertion or count, a claim the code or a recorded probe contradicts, a binding decision that is missing or changed, a consumer of changed state that the design misses, an `Open for the plan:` that hides a decision the chart had to make, or a proof in readiness.yaml that does not reach the part it is named for. One line saying you found nothing is a valid return. Do not restate agreement and do not rewrite the drafts.

Drafts, in A's scratchpad:

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/32cdad95-aff8-4977-9673-a2eb35e9f697/scratchpad/handoff/verify-flake-repairs/ISSUE.md`
- the same folder, `font-check-private-browser/` with `brief.md`, `design.md`, `readiness.yaml`
- the same folder, `capture-observation-order/` with the same three files
- the same folder, `kit-fixture-dispose/` with the same three files

In each design the section `## Binding decisions, verbatim` is copied by script from the fork files. Check it only for a missing or wrong decision, not for wording. Put your attention on the briefs, `## Leaf architecture` and the readiness proofs.

New evidence since your last exchange, in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/forks/repairs.md` `## Findings`: probes P4 (helper isolation), P5 (stopping a private browser's network process reproduces the late-request order, and a marker request kept its order), P6 (owning cases green at the base), and the two "Later finding" paragraphs.

Rules the drafts must meet: a done-criterion is an observable result in the leaf's ownership. Its proof is an own test, never the merge check `framework:verify` and never a test count. No leaf builds a runner, pool or fixture factory. No existing blocking case is loosened or deleted. No leaf touches a path under `issues/`.

Limits and the reading rule are the same as in your earlier briefs: read-only apart from the return file, no subagents, no network, no paid call, no verify lane, no git write. Read process text by named section for the step you are answering, locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. Reads name sections and never line ranges.

Write the review to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/leaves-B.md`, then run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/leaves-B.md"
```
