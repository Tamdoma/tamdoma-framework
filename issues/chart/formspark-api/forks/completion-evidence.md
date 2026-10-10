# Fork: completion evidence

## Question
Q1. What proves a client build's forms are done: API read-back of each form's settings plus the existing deterministic browser tests, or also one real test submission per form checked through the API?

## Carries
- Lock 2026-09-18 (issues/closed/formspark-submission-mode/chart/forks/submission-owner.md:19-21): "Validation is deterministic browser tests with delivery unverified. Foreclosed: AJAX-only, live submissions."
- spam-protection Taken (1a): protected forms count only after PATCH + read-back shows BOTPOISON; read-back cannot prove the key pair accepts a challenge.
- coverage Taken (1a): each blueprint proven through its real dispatch path, no-form control, two-offer rerun with no duplicates.
- provenance Taken: per-client token scopes workspaces:read/write, forms:read/write (no submissions scope). form-identity Taken: one form per declared purpose.
- API: GET /forms/{id} returns settings and workspaceId; GET /forms/{id}/submissions and DELETE /submissions/{id} exist with submissions:read/write.

## Findings
- Merged: slots/completion-evidence-merged.md (A, B notes alongside). B rebuttal: no disagreements.
- Token scopes corrected after the account-binding reshape: workspaces:read, forms:read, forms:write (.env.example updated 2026-10-08).

## Taken
2026-10-09, operator: "1a". Keep the 2026-09-18 lock. Done = API read-back (form ID, workspaceId, BOTPOISON, settings) + deterministic browser wiring tests + real blueprint dispatch proof (no-form control, two offers, rerun). Delivery reported unverified; protected forms stay WARN. "ready" in formspark.yaml means setup verified. Charting API proofs still run before handoff.

## Amendment 2026-10-10
Operator (verbatim): "4a, 5a - But you also need to test the submissions to the two emails that I gave you."
- This is the separate authorization the 2026-09-18 lock required. Labeled test submissions ("TAMDOMA VALIDATION TEST — ignore") to akrogon-proof fixtures with recipients ijuras@gmail.com and tamdomadoo@gmail.com are allowed in charting and in leaf proofs. Client forms still get no live submissions.
- Charting proofs P14-P18: delivery to both confirmed recipients, protection enforced, browser Botpoison submission accepted.
- New fact: each new recipient must click a Formspark confirmation link before it receives anything (P14). Done for a client form therefore reports unconfirmed recipients instead of claiming delivery.
- Retained fixtures 4a: four pre-pasted forms akrogon-proof-20261010-4..7 stay until both leaves land; leaves reuse them for ready-path builds and create new forms only for the pending path, deleting them after.
