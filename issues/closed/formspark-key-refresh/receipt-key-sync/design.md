# Design: receipt-key-sync

## Binding decisions, verbatim

### Key drift (issues/chart/formspark-key-refresh/forks/key-drift.md), Q1

Question: When a recorded receipt entry's `botpoison_public_key` differs from the current `BOTPOISON_PUBLIC_KEY`, what does `formspark provision` do with the entry, its protection state and the run result?

Answer (A's pick under autopilot, 2026-10-20): 1a sync. Save the env key on every requested recorded entry after the problem gate; leave protection states alone; no new problem or action.

Reason: the receipt key is a copy of the configured public key; new entries already take it from env, so refreshing existing entries at the same boundary fixes the omission with one write and no new state, problem or action.

Binding mechanisms: refresh only entries named in this run's input; refresh after the all-problems gate so creating, unverified and drift blocks still stop the run with no refresh write; persist before the protection loop's early `continue` so ready-BOTPOISON entries and PATCH-400 pending entries get the new key; no key value in stdout, tested with two distinct key values; no schema or consumer change.

Foreclosed: demote changed entries to pending with a re-paste action (the next run cannot confirm the action, and it costs a dashboard check per form); stop with a mismatch problem and a hand edit (makes a generated receipt a config input); keep the stale key (the defect); drop the key from the receipt so consumers read env (wider consumer change, loses the readied-under record).

### Key drift, Q2

Question: Does `ready` certify a real public/secret pair match, or keep meaning provider protection is on with the operator owning the pair?

Answer (A's pick under autopilot, 2026-10-20): 2a keep meaning. `ready` means Formspark reports BOTPOISON protection on; the operator owns pasting the secret that pairs with the configured public key.

Reason: provision has no surface that sees the dashboard secret (`issues/chart/formspark-api/proofs.md` P7, P16); certifying the pair needs a real Botpoison submission per form, a live-run and scope change the defect does not need.

Foreclosed: certify the pair through a real Botpoison submission. Consequence for this leaf: no test, criterion, result text or comment may describe the BOTPOISON read-back as verifying the public/secret pair.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: the change is local receipt logic behind an outside API that this leaf does not call live. The cheapest sufficient proof is the existing provision test boundary, which runs the real `provision` command against a stubbed `fetch` that answers Formspark routes; that stub is the repo's existing test fixture, not new machinery, and auth is not mocked away from the code under test (the token is still read and sent). The bug fix shows its key-sync case failing on the base and passing after. No end-to-end run, no browser, no live outside call and no model stage apply. Existing tests that guard past regressions stay.

## Leaf architecture

Owned surface: `integrations/formspark/provision-run.ts` (`runProvision`) and its tests in `integrations/tests/formspark-provision.test.ts`.

Interfaces kept: receipt schema `formspark-receipt-v1` and `ReceiptEntry` in `integrations/formspark/receipt.ts` stay unchanged; the provision result shape (`ok`, `status`, `entries`, `actions`, `problems`, `info`, `recipients_confirmation_unknown`, `artifact`) stays unchanged; no new problem or action type.

State the change alters: `ReceiptEntry.botpoison_public_key` on existing entries named in the input. Consumers relying on it: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (reads the key from the receipt after an `ok: true` provision and writes `form-keys.yaml`) and `.claude/skills/_shared/subroutines/forms/formspark.md` (resolves the key from the ready receipt for wiring). Both read the field as authoritative and need no change; after this leaf the field equals the env key used by the last run that passed the problem gate.

Placement: the refresh runs once the all-problems gate in `runProvision` has passed (the `problems.length === 0` branch), before the protection loop, and the receipt is saved through `saveReceipt` when any entry changed, so a ready entry that hits the loop's `continue` keeps the refreshed key. Entries in `creating` state never reach that branch with zero problems; whether the refresh should also skip entries left `unverified` after a drifted read-back is moot because drift is a problem and stops the branch.

Open for the plan: whether new entries created in the same run need any change (they already take `botpoisonKey` in the create literal) and whether the refresh writes the receipt once for all entries or per entry; either satisfies the criteria.

Exclusions: no change to `receipt.ts`, `update-run.ts`, `doctor.ts`, consumers, the library INDEX or README beyond what the criteria need; no pair verification (Q2).

Dependencies: none.
