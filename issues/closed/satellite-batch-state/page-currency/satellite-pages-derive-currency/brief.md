# Brief: satellite-pages-derive-currency

## What

In `.claude/skills/_shared/scripts/unit-outcomes.ts`, `revisionsMatch` judges a stored `complete` record of a satellite page unit current while the check that granted `complete` (`domainCheck`, including `checkPageEvidence`) passes on disk and `input_revision` matches. Byte equality with the stored `artifact_revision` is dropped for every key of such a record, the body file included. Every other record and lane keeps byte equality.
- One exported field predicate over the manifest unit (`evidence_path` under `/04-content/evidence/`, `unit_type` not in `NON_PAGE_UNIT_TYPES`) lives in a module with no load-time work. `page-evidence.ts` `isSatellitePageUnit` keeps its skill guard and calls it. `revisionsMatch` calls it and loads `page-evidence.ts` only after it matches.
- `readOutcomes` and `transferInventory` pass the request manifest and its directory. Paths resolve through `resolveDeclaredPath`.

## Why

After a passing review or repair rewrites a satellite page, the byte comparison reads the page as pending. A later targeted `batch-lane.ts rewrite --units` then re-dispatches every page the review or repair touched, not only the chosen ones (Tamdoma/tamdoma-framework#872).

## Done-criteria

1. Five satellite page units are recorded complete through `evaluateAttempt`, with writer logs listing body, evidence and page. Two are then rewritten the way the review and the repair rewrite them (body edited, the evidence draft's `anchor_judgments_body_sha256` and, when present, `disclaimer_body_sha256` set to the new body hash, then real `assemble-page.ts`). One has its brief changed, one has its page body edited without assembly (B), and one is untouched. `batch-lane.ts sync` and `unfinishedUnits` then report exactly the brief-changed and hand-edited units pending. Proof: one deterministic boundary test, red first on main.
2. A satellite page unit whose page or evidence file is unreadable, or whose `checkPageEvidence` fails, reads not current. A record with no manifest unit, and every non-page or non-satellite record, keeps byte equality. Proof: the same test, each a deliberate break.
