# Shared detector input preparation

Date: 2026-10-26
Classification: judgment lesson from editorial-direction review B F3, not a proven production defect.

## Case

Both satellite assembly and verification call `unknownProperNoun`. Assembly downcases heading lines first; verification passes their original case. The hand-written clean assembly fixture heading `What the Rating Means for Your Home` therefore produces no finding in assembly but yields `Rating Means` at verification's detector boundary.

## Evidence

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts:405` prepares heading text before the shared detector call.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts:615` scans the original body text.
- `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/editorial-direction/implementation/check-review-b-contract-repro-current-1793041654476-2186865.log` retains the two detector results.
- The leaf's `review-B.md` records F3's reproduction and missing source evidence.

No captured satellite output or observed operator-authored page established this exact mismatch through both real consumers. It remains a Nit. A representative real page accepted by assembly and rejected by verify would promote it to a Fix. No extra test or issue was created.

## Learning

Shared function identity does not establish shared behavior. Review input preparation at each consumer, then judge the difference against reachable content and the consumer's contract. This requires semantic judgment rather than a source-pattern guard.
