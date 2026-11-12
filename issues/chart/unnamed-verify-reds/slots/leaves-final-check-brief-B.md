# Brief: focused final-shape check, leaf review corrections, chart unnamed-verify-reds

You are slot B. A corrected the drafts for your L1, L2 and L3. L2 became a contract decision, so check the proposed final shape once. Return only what is wrong, unsafe or unbuildable in it, with evidence, or one line saying you found nothing. Do not restate agreement.

Proposed final shape. Corrections are marked [changed].

1. [changed] L2, font browser binary. Recorded as a correction to repairs Taken Q2 (the last paragraph of `forks/repairs.md`), with the evidence in the paragraph "Later finding, C2 binary" above `## Taken`. The font check and the Chrome version read take the helper's existing order: `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium. Stated consequence: blepsis's own `launch` reads `CDP_BROWSER_BINARY` or probes PATH and does not read `CHROME_PATH`, so today the font check runs in the desktop Chrome (Google Chrome 156.0.8078.79 on this machine, and the committed manifest records `versions.chrome: 156.0.8078.79`). After the leaf it runs in the pinned Chromium when `CDP_BROWSER_BINARY` is unset. The committed manifest keeps its value, the leaf re-records nothing, and no code compares `versions.chrome`. The existing font cases must pass in the helper's browser with unchanged expectations. If one does not, the leaf reports it and changes no expectation. A's reading: this is not a change to what blocks, because the font check's accept and refuse rule is the same and only the browser stops depending on PATH.

2. [changed] L1. Preservation lists are no longer done-criteria. In `capture-observation-order/brief.md` the list of kept cases moved to `## What` ("Kept, none loosened and none deleted"), and criterion 7 is gone. In `kit-fixture-dispose/brief.md` criterion 2 now reads "In the local-dev tests no fixture folder is removed in a hook. Each folder is removed by the test that created it.", criterion 5 is gone and `## What` says the local-dev cases keep their expectations.

3. [changed] L3. In `capture-observation-order/readiness.yaml` the P5 proof is labelled feasibility only and says it is not the witness of criterion 1. The design says the leaf owes that witness through the production capture.

The corrected drafts are in the same scratchpad folder as before: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/32cdad95-aff8-4977-9673-a2eb35e9f697/scratchpad/handoff/verify-flake-repairs/`. Changed lines carry the tag `(A,B)`.

Limits and the reading rule are the same as in your earlier briefs: read-only apart from the return file, no subagents, no network, no paid call, no verify lane, no git write. Read process text by named section for the step you are answering, locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. Reads name sections and never line ranges.

Write the check to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/leaves-final-check-B.md`, then run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/leaves-final-check-B.md"
```
