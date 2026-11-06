# Batch evidence glob stales a sibling batch

Date: 2026-11-05
Classification: lane defect seen in two paid fixture recordings (working-title-name L1 and L2).

## Case

`record-fixture-weave.ts` recorded all 79 fixture content units in 11 write-satellite-batch handoffs, run serially in string order (b1, b10, b11, b2, …). Both runs failed at `advance-phase content-writing` with the same refusal: manifest coverage incomplete for the 8 site-4 units of b10.

b10 assembled and recorded its units. b11, the next site-4 batch, found its own evidence drafts refused for a missing `_schema_version` and fixed them with `sed -i … $B/evidence/*.json`. The glob also rewrote b10's assembled evidence. b10's recorded artifact hashes went stale, and the unit-outcome evaluator correctly counted those units unfinished.

## Evidence

- `.claude/skills/write-satellite-batch/SKILL.md:74`: the evidence-draft field list leaves out `_schema_version`. `assemble-page.ts:203` requires it.
- `SKILL.md:92` forbids rewriting output after `ASSEMBLY_OK` but does not cover other batches' units.
- L1 session `e1d4f257` and L2 session `2a18a91d` (b11) each ran the glob. L2 b1 (`817c7b70`) ran the same glob on site-1, harmless only because it was the first site-1 batch.
- Logs: `issues/open/site-identity/working-title-name/implementation/check-u3-record-l1-1793902080173-486320.log` and `check-u3-record-l2-1793904781462-570057.log`. Report: the same folder's `report.md`.
- Cost: 22 paid sessions with nothing recorded.

## Learning

When a writer contract omits a field its own assembler requires, sessions find the field by failure and repair it with the broadest edit available. In a multi-batch lane that edit reaches sibling batches' finished outputs. After one identical failure, read the session transcripts for what touched the stale files before rerunning a paid lane. A second identical failure means the cause is in the contract, not in session luck.
