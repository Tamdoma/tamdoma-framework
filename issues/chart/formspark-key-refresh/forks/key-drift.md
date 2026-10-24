# Key drift

## Question

Q1. When a recorded receipt entry's `botpoison_public_key` differs from the current `BOTPOISON_PUBLIC_KEY`, what does `formspark provision` do with the entry, its protection state and the run result?

### Carries

- Intake: [INTAKE.md](../INTAKE.md) (Tamdoma/tamdoma-framework#312, operator autopilot words).
- Shared opening map: `issues/chart/satellite-audit-blockers/slots/map-merged.md` `## C8 formspark-key-refresh`; B rebuttal `map-rebuttal-B.md` (no disagreement on C8).
- Prior proofs: `issues/closed/formspark-api/formspark-integration/readiness.yaml` `proofs` (PATCH before paste 400; after dashboard paste spamProtection already BOTPOISON and PATCH 200; 2026-10-10).
- Existing invariant: stdout result never carries token, Botpoison key or spam-word text (`integrations/tests/formspark-provision.test.ts`, test "stdout result never carries token, botpoison key or spam-word text").

Q2. Does `ready` certify a real public/secret pair match, or keep meaning provider protection is on with the operator owning the pair? (raised by B)

## Findings

Merged notes: [slots/key-drift-merged.md](../slots/key-drift-merged.md), from [A](../slots/key-drift-A.md) and [B](../slots/key-drift-B.md); B rebuttal [slots/key-drift-rebuttal-B.md](../slots/key-drift-rebuttal-B.md).

- better-than-training · `integrations/formspark/provision-run.ts` `runProvision`, read 2026-10-20 · `botpoisonKey` is read every run but written only into the new-entry literal; a ready entry reading BOTPOISON hits `continue` before any write, and a pending entry is PATCHed and promoted without touching the key (A,B) · locates the defect and shows a demotion PATCH would add no check.
- better-than-training · `issues/chart/formspark-api/proofs.md` P7, P16, P18, measured 2026-10-10 · recorded GET field list carries `spamProtection` and no key field; the dashboard paste alone sets BOTPOISON and PATCH is a no-op confirmation; the only recorded operation that exercised the pair was a real browser Botpoison submission (A) · provision has no surface that can check the pair, so Q2 keeps the current meaning.
- better-than-training · `prep/forms-provision.md`, `forms/formspark.md`, read 2026-10-20 · consumers read the key from the ready receipt, so fixing persistence reaches them unchanged (B).
- A's first lean was demote-plus-re-paste (O2); B's rebuttal: the intake's operator had already pasted, the action proves nothing on the next run and costs a dashboard check per changed form. A accepts the rebuttal.
- External operation proof: the leaf makes no live calls and adds no external operation; its proofs link the 2026-10-10 records for GET /forms/<id> and PATCH /forms/<id> (A,B). A's read-only fresh GET probe on 2026-10-20 was refused by the session's permission classifier (credential materialization) and is not needed for this decision.

Round as written in A's pane, 2026-10-20:

1 · When the saved key differs from the key in .env, what should provision do? 1a (recommended) save the .env key on every requested form after the problem gate, leave protection states alone, no new problem or action · 1b save it, drop ready forms back to pending and ask for a fresh paste · 1c stop with a mismatch problem and a hand edit.
2 · Should `ready` prove the public key matches the dashboard secret? 2a (recommended) no, it keeps meaning protection is on, the operator owns the pair · 2b yes, through a real Botpoison submission per form.

## Taken

A's pick (autopilot), 2026-10-20: `1a 2a`.

- Q1 → 1a sync. Reason: the receipt key is a copy of the configured public key; new entries already take it from env, so refreshing existing entries at the same boundary fixes the omission with one write and no new state, problem or action (simplicity, removing over adding). Binding mechanisms: refresh only entries named in this run's input; refresh after the all-problems gate so creating, unverified and drift blocks still stop the run with no refresh write; persist before the protection loop's early `continue` so ready-BOTPOISON entries and PATCH-400 pending entries get the new key; no key value in stdout, tested with two distinct key values; no schema or consumer change. Rejected: 1b (an action that the next run cannot confirm, extra dashboard check per form, B rebuttal), 1c (makes a generated receipt a config input), keep stale key (the defect), drop the key from the receipt (wider consumer change, loses the readied-under record). Dissent: none standing.
- Q2 → 2a keep meaning. Reason: provision has no surface that sees the dashboard secret (P7, P16); certifying the pair needs a real Botpoison submission per form, a live-run and scope change the defect does not need. Rejected: 2b. Dissent: none (B recommended 2a).
