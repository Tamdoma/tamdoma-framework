# Allowance watch (signposts N9)

## Question

Q1. How is a live form's Formspark allowance and the workspace form cap watched over the forms' lifetime: operator-only dashboard watch, the existing reads extended with a floor and every receipt workspace, a scheduled read, or a read inside the deploy gate?

Q2. Warn or halt at the floor, and what floor?

### Carries

- Signposts Taken 1a, 3a, 4a (every change to what blocks is the operator's), 5a, 7a; N9 row (operator-owned watch; delegated to A by the operator's 2026-11-13 "Find the best solution for the future").
- SECURITY (operator, whole session): never read .env files or Formspark token values.

## Findings

Merged notes: ../slots/map-merged.md (sections Facts agreed, Fork allowance-watch). Blind notes: ../slots/map-A.md, map-B.md, map-C.md, map-D.md.

- Recorded real reply: issues/chart/formspark-api/proofs.md P2, 2026-10-08, agency token (`FORMSPARK_TOKEN`, value never read), `GET /workspaces?limit=100` → 200, 5 workspaces, plan `BUNDLE_50000`, `submissionsQuota 49764`. Limits there: behavior at the 100-form cap or zero quota not observed.
- Formspark docs, Limits and plans (https://documentation.formspark.io/troubleshooting/limits-and-plans.html, read 2026-11-13 by B and D): per-workspace limits; buffer, then Overflow (held, released after a bundle purchase), then discard past a further limit; no low-balance alert documented.
- Formspark docs URL for overflow (C R3): https://documentation.formspark.io/troubleshooting/limits-and-plans.html (B, D, read 2026-11-13); 402 on exhaustion documented for AJAX submits at https://documentation.formspark.io/examples/ajax.html (B). This contradicts the N9 wording "answers 402 and drops every lead" for the locked native POST transport: leads are held, then discarded past an undocumented further limit.
- Recorded real replies P1 (`GET /me`), P2 (`GET /workspaces?limit=100`), P3 (`GET /forms?workspaceId=<id>&limit=100`), issues/chart/formspark-api/proofs.md, 2026-10-10, token name "Test", values never printed.
- B R3: doctor requires `forms:write` and the Botpoison env name; a schedule running it inherits them. D R3: `FORM_LIMIT = 100` rests on docs; only `POST /forms` 403 shows a change. D R5: one sample; two-bundle and Overflow behavior unobserved.

## Taken

A's picks, 2026-11-13, under full autopilot (round printed in door t3k). Not operator words.

- Q1: 1a. The existing reads (`doctor` workspace step, `provision-run.ts` workspace check) cover every workspace the token sees (`client.listAll('/workspaces')`, plus `GET /forms?workspaceId=` per workspace for the count) and report per workspace plan, remaining `submissionsQuota` and form count, warning below 5,000 remaining or at 90 forms or more; doctor stays credential-tolerant. Reason: signpost 1a/3a (no new part; closes the one-workspace blind spot), 7a. Rejected 1b: a host, token location and alert path are operator decisions (where a token may run); 1c leaves nothing in code. The scheduled half stays on signposts N9 as a pending operator row, narrowed to: choose where `bun run integration formspark doctor` runs on a cadence and who reads its result.
- Q2: 2a. Warn only above zero; the existing zero-quota and form-cap halts stay. Reason: signpost 4a (a new block is the operator's).
- Limits recorded: `submissionsQuota` read as remaining from one sample (P2); 100-form cap from docs only.
- Standing dissent: B and D (a warning no one reads is not a watch) — answered by keeping the schedule and reader on N9.

Correction 1, 2026-11-13, A after final-shape check 1 (slots/final-shape-1-check-{B,C,D}.md). Binding; refines Q1 and Q2:

- Free workspaces (B R4, D W1): forms are listed and the floor and ceiling applied only on workspaces whose `plan` is not `FREE` (the API refuses `/forms` on free workspaces); a free workspace is reported with plan and balance and form count `null`, reason `plan FREE`. The configured workspace keeps today's `workspace-free` problem.
- Warning channel (C6, C7, D W2): doctor and provision results each gain a `warnings` list that never changes `ok`, `status` or `problems`; the dispatching skill prints it.
- Reach (C7, D W3): doctor reports every non-FREE workspace the token sees; provision warns for its own configured workspace only, adding no extra API calls.
- Hard stops (B R5): the existing zero-quota and form-cap halts stay scoped to provision's target workspace and request, unchanged.

Charting observations, 2026-11-13, A, framework 8fcfb0dfcf:

- `bun test integrations/tests/formspark-doctor.test.ts integrations/tests/formspark-provision.test.ts` → 50 pass, 0 fail (local, mock fetch, no credential). Limits: today's single-workspace reads; the all-workspace report is the leaf's criterion.
- `provision-run.ts` already returns `info: Problem[]`, which never changes `ok` or `status` (recipient-diff uses it).

A's pick at leaf drafting, 2026-11-13, under full autopilot, not operator words: the warning channel is the existing `info` list on provision, and doctor gains a list of the same name and shape, replacing the `warnings` name in Correction 1 with no change in behavior (non-blocking, printed, never touches `ok`, `status` or `problems`). Reason: signpost 3a, no second non-blocking list beside `info`. Rejected: a new `warnings` key beside `info`.
- Date correction, 2026-11-13 (D leaf review A4): P1 to P3 ran 2026-10-10 per issues/chart/formspark-api/proofs.md header; the "2026-10-08" for P2 in Findings and slots/map-merged.md is wrong.
