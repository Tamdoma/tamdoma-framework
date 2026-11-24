# Final-shape check brief: satellite-live-edge forks, after A's autopilot picks of 2026-11-24 (slots B and C)

You are slot B or slot C, as your prompt says. Write <X> below as your letter.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You may read code and docs you need as evidence under the same rule.

## Read

The `## Taken` section of each fork (the proposed final shape; corrections against the merged notes are the Q1/Q2 "shape" paragraphs, the binding mechanisms and the Off-route cut):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/renewal-shown.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/route-preflight.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/edge-redirects.md

Locks: signposts 1a, 3a, 4a, 7a, 8a; N2 pending; N5 observed denied; the Take rule (every external operation a handed brief names needs one real observation, read-only or recorded at charting, else Off route).

## Task

One focused check per fork: does the final shape as written break something, contradict itself, a lock or code you can cite, or leave an implementer to guess? Name each defect with evidence (path and symbol, or URL and date) and the smallest fix. Do not re-argue a pick already recorded as your standing dissent; a defect in how it is built is in scope. Write "none" when you find no defect.

## Returns

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/renewal-shown-final-check-<X>.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/route-preflight-final-check-<X>.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-final-check-<X>.md

## Report

After all three files are written, run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-final-check-<X>.md"
