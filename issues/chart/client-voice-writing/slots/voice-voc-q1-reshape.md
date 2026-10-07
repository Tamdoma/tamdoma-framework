# voice-voc Q1 reshape after operator fact (A draft for one focused check)

Operator 2026-10-07, verbatim: "1 - The thing is, nowadays we ask the AI in that step to fill out the empty folders and documents itself. So this is a new piece of info, so give me the etter solution Think about it from the system's perspective, we need the most elegant solution that works."

## What the fact changes
- The business folder is already AI-filled during info-gathering. business-write-gate.ts:312-314 allows those writes. user-phase-gate.ts:23 applies to the Skill tool only. So "client folder holds only owner truth" (C F3) is already false, and a separate phase plus shared deliverable protects nothing real.
- The orchestrator already does inline phase research through `connectors/browser-automation` (orchestrator.md:65-73, docs/browser-default.md:10-17). Rendered pages such as Google Maps reviews go through that connector.
- Landing already lists `voc/research.md` in its business folder (advertising-landing-page.md:394-395, 426-427, 452-453).

## Proposed shape (replaces voice-voc-final-shape.md items 1-3, 6, and the Q6 landing question)
1. No new phase, skill, gate change, index shift, PCC row or journey anchor move. Customer research is one more document the AI fills during info-gathering, in every blueprint that has info-gathering (LBW, NBW, ECOM, landing).
2. One path: `/.spec/shared/business/voc/research.md`. Website folder trees (LBW:618 area, NBW:588 area, ECOM:585 area) add it. Landing keeps its existing path. business-data-discovery.md lists it once.
3. One method file in `_shared` that each blueprint's Phase 1 Actions reference: sources by intent (local or where customers gather), Copyhackers buckets, per-entry fields (verbatim quote, URL, context, date, source tag client/competitor/market, bucket), recorded offer-and-audience snapshot for refresh. Either voc-mining.md trimmed of its inference allowance (:76) or a new short file, whichever leaves one owner.
4. Truth sensor is per-entry provenance plus the existing info-gathering checkpoint, where the operator confirms the folder before IA. Mechanical check: the file exists, is not blank, and every entry has a URL.
5. Web access follows orchestrator.md:65-73 (browser connector for rendered pages). DataForSEO stays Q7.
6. The agreed deletion of landing inference (write-draft-landing-copy/SKILL.md:207-209,322, voc-research-synthesis.md:16-17,25) stands. `voc/research.md` is now the filled source, not an optional guess path.

## Check
Report only disagreements or gaps with file:line evidence, under 20 lines, codes F1..Fn:
1. Is anything in the fact or shape wrong against live code (gates, folder trees, discovery, validators that list required business files)?
2. Does inline research in the orchestrator break a rule (parallel-execution mandate, context cost, browser path)? Can the orchestrator hand it to a plain subagent during a user phase?
3. Does the browser connector make Google reviews readable without DataForSEO (affects Q7)?
