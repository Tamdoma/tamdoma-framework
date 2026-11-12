# Brief: focused final-shape check, chart in-flight-plan-upgrade

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). You reviewed four draft work orders ("leaves") and returned F1 to F12 in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/leaf-review-B.md`. A applied them. This is one focused check of the corrected final shape, not a second full review.

## Drafts

Folder: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9a3a350d-fad3-445b-b716-c563cd22fcb1/scratchpad/handoff/`

```text
site-address-binding/            (sources: Tamdoma/tamdoma-framework#592)
  site-address-lookup/           blocked-by: none
  renderer-address-binding/      blocked-by: site-address-lookup
predeploy-replan/                (sources: none)
  content-prep-forecast/         blocked-by: none            NEW, written after your F7
  predeploy-replan-route/        blocked-by: site-address-lookup, content-prep-forecast
  replan-walk/                   blocked-by: predeploy-replan-route
```

Each design ends with a section `### Review corrections` that lists what changed and which of your findings it answers. Repo HEAD is now `df3d5a85a9` (main moved, the test-based proofs were run again there with the same results).

## Task

Return disagreements only, each with evidence.

1. `content-prep-forecast` is new and you have not seen it. Review its brief, design and readiness as the implementer: can each done-criterion be fulfilled inside its owned surfaces, is any named function, file or path wrong at HEAD, and does it deliver what `predeploy-replan-route` and `replan-walk` say they consume from it?
2. F7 was answered with a separate earlier leaf, not by putting the extraction into the route leaf and not by merging the two replan leaves. Say if that cut is wrong.
3. F8 is a held difference. A decided that the preview may stage the proposed files through the existing producers into a scratch directory outside the network tree and remove it. The contract is: every file of the network and the ledger keep their bytes and nothing is left anywhere. Your stricter reading (no temporary write at all) is recorded in the route design as held. Say only if A's decision is unsafe or breaks a taken fork, with the fork text or code that shows it.
4. For F1 to F6 and F9 to F12: name any correction that was applied wrongly or that introduced a new contradiction. Do not restate a finding that was applied as you asked.

If a point has no disagreement, write "<point>: no disagreement".

## Limits

- Read-only in the repo and in the drafts folder. The one file you write is the return file named below.
- A free local check is allowed in a new temp folder outside the repo. Delete it and say what you ran.
- No subagents and no other agents. No paid call, no model call, no outside call, no network, no deploy. No git write.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. The drafts are the subject of this work. Read `content-prep-forecast` in full and, in the other four, the changed criteria and the `### Review corrections` section. You choose your own evidence.

## Return

Write your check to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/final-shape-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/final-shape-B.md"
```
