# Rebuttal brief: satellite-live-edge forks (slots B and C)

You are slot B or slot C, as your prompt says. Write <X> below as your letter.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You may read code and docs you need as evidence under the same rule.

## Read

Only these merged files (do not open any other slot's notes):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/renewal-shown-merged.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/route-preflight-merged.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-merged.md

Locks still in force: signposts 1a, 3a, 4a, 7a (charting proofs make no purchase and no live zone write), 8a (no migration of earlier networks), N2 pending (no Cloudflare API call at charting; proofs needing it are cut to recorded responses), N5 observed denied (no paid launch from the door). Take rule: every external operation a handed brief names needs one real observation with the leaf's identity before handoff, else it is cut to Off route.

## Task

For each fork, return one disagreement-only rebuttal: each point in the merged file you think is wrong, missing or mis-attributed, with evidence (tier, source, date). Say nothing about points you agree with. If you have no disagreement on a fork, write "none" in that file.

## Returns

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/renewal-shown-rebuttal-<X>.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/route-preflight-rebuttal-<X>.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-rebuttal-<X>.md

## Report

After all three files are written, run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-rebuttal-<X>.md"
