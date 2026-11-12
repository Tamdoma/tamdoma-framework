# Brief: leaf review, chart in-flight-plan-upgrade

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). All forks are taken and your free proofs are recorded. A drafted four work orders ("leaves"). Review each draft as the implementer who would receive it.

## Drafts

Folder: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9a3a350d-fad3-445b-b716-c563cd22fcb1/scratchpad/handoff/`

```text
site-address-binding/            (sources: Tamdoma/tamdoma-framework#592)
  ISSUE.md
  site-address-lookup/           brief.md design.md readiness.yaml   blocked-by: none
  renderer-address-binding/      brief.md design.md readiness.yaml   blocked-by: site-address-lookup
predeploy-replan/                (sources: none)
  ISSUE.md
  predeploy-replan-route/        brief.md design.md readiness.yaml   blocked-by: site-address-lookup
  replan-walk/                   brief.md design.md readiness.yaml   blocked-by: predeploy-replan-route
```

Destination: repo `framework` (`/home/ivan/Work/infra/tamdoma/framework`, HEAD `cd21483bd5`), under `issues/open/`. The lifecycle runs each leaf on its own branch with the repo's `checks` (`bun run framework:verify:cheap`) and `merge_checks` (`bun run framework:verify`).

## Task

For each leaf, return disagreements only, each with evidence (file and function, a command you ran, or the fork text). Check these points:

1. Can every done-criterion be fulfilled inside the leaf's owned surfaces and its `blocked-by` dependencies? Name any criterion that needs code or machinery the leaf does not own or that does not exist on `main`.
2. Does any done-criterion rest on something that exists today and was not observed by a recorded proof (the `proofs` in readiness.yaml, records in the chart's fork files)? Name the clause.
3. Is any binding decision of the four forks missing from the leaf it belongs to, landed in the wrong leaf, or contradicted by a criterion or a design decision? The fork files are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/` (`scope.md`, `replan-contract.md`, `address.md`, `edges.md`, section `## Taken` and the avoidance mechanisms under `## Findings`).
4. Does any cross-leaf promise lack an owner whose own brief or design accepts it?
5. Is any function, file, flag or path named in a design wrong at HEAD?
6. Is any design decision (a line starting "Decision:") wrong or riskier than leaving it as an `Open for the plan:` question? In particular: the fresh route keeping `CONFIG_HASH_MISMATCH` when cycles were recorded, the order "calculate read-only, then drop cycles, then rename", the split of the proof between `predeploy-replan-route` and `replan-walk`, and the split of #592 across two leaves under one issue.
7. Is the cut into two issues and four leaves right? Say so if a leaf should be split or merged, with the reason.
8. Does any criterion name a test file, an assertion or a test count, or claim repo health outside the leaf? Does any criterion need a paid, model, network or deploy call?

Three cuts were made on purpose. Say if one is wrong: the applied-choice arm uses a test-written choice file and the existing finalize step, the approval-side freshness refusal is not promised (only the deploy preflight), and no page is written again by a model inside `replan-walk`.

If a leaf has no disagreement, write "<leaf>: no disagreement".

## Limits

- Read-only in the repo and in the drafts folder. The one file you write is the return file named below.
- A free local check is allowed in a new temp folder outside the repo. Delete it and say what you ran.
- No subagents and no other agents. No paid call, no model call, no outside call, no network, no deploy. No git write.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. The drafts are the subject of this work and may be read in full. You choose your own evidence.

## Return

Write your review to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/leaf-review-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/leaf-review-B.md"
```
