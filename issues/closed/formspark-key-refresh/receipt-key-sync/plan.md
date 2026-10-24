# Plan: receipt-key-sync

Debate off (`debate: "no"` in state.yaml); synthesized directly from `brief.md` and `design.md`.
Brief/design agree; no conflicts to note for review.

## Decisions

- D1: Inside `runProvision`'s `problems.length === 0` branch, after the create loop and before the protection loop, set `entry.botpoison_public_key = botpoisonKey` for every receipt entry whose key is named in `parsed.input.forms` where the stored value differs, then `saveReceipt(repoRoot, receipt)` once if any entry changed.
- D2: Placement after the create loop (not before) is chosen because it is a no-op for entries created this run — they already carry `botpoisonKey` in the create literal — and it gives every recorded entry one uniform refresh boundary regardless of how it entered `recorded`.
- D3: Refresh placement before the protection loop is required, not optional: ready-BOTPOISON entries hit the loop's `continue` and never save again, and a demoted `ready` entry saves its demotion once — if the key were already refreshed the existing save suffices, but the paste-action pending path also saves nothing after PATCH 400, so the refresh must persist on its own before the loop.
- D4: No new problem type, action type, outcome note, result field or schema change. The refresh writes receipt state only; `ok`/entries/actions/problems/info/artifact shapes stay.
- D5: Neither `receipt.ts` nor any consumer (`prep/forms-provision.md`, `forms/formspark.md`) changes; `botpoison_public_key` remains the authoritative copy of the env key for the last gate-passing run.
- D6: `ready` keeps meaning "provider reports BOTPOISON on"; no pair verification (design Q2). No test or text describes the read-back as verifying a public/secret pair.
- D7: Proof is the existing provision test boundary: real `provision` command against the repo's existing stubbed-`fetch` fixture that answers Formspark routes; token is still read and sent. No live call, no new machinery.
- D8: One refresh block, one `saveReceipt` for all changed entries (both options in the design's "Open for the plan" resolved; the once-per-run write is simpler and equally correct).

## Read-first

- `integrations/formspark/provision-run.ts` — `runProvision`, run-order comment at top, `problems.length === 0` branch, protection loop `continue`s.
- `integrations/formspark/receipt.ts` — `ReceiptEntry.botpoison_public_key`, `saveReceipt`, `upsertEntry`, `receiptPath`.
- `integrations/tests/formspark-provision.test.ts` — `stubApi`, `makeRepo`, `makeCtx`, `receiptEntry`, `writeReceipt`, `formBack` fixtures; existing criteria 1–12 cases stay.
- `integrations/docs/README.md` — integration entry point context.
- `issues/chart/formspark-key-refresh/forks/key-drift.md` — locked Q1/Q2 answers and foreclosed options.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — consumer reading the receipt key (unchanged).
- `.claude/skills/_shared/subroutines/forms/formspark.md` — consumer reading the ready receipt key (unchanged).

## Interfaces

- `ReceiptEntry.botpoison_public_key: string` — written by this leaf; schema `formspark-receipt-v1` unchanged.
- `ctx.envValues[ctx.settings.botpoison_public_key_env]` — resolved once as `botpoisonKey`; already required env.
- `saveReceipt(repoRoot, receipt)` — existing persistence; reused, not wrapped.

## Waves

Every unit below is one owned file group; the product change is one function in one file. Exactly one unit lands, so the run is serial-solo: slot A implements the plan itself under implement-issue with no workers.

| Unit | Owned paths | Shared test resource | Must land first |
| --- | --- | --- | --- |
| U1 key refresh | `integrations/formspark/provision-run.ts` | `integrations/tests/formspark-provision.test.ts` (cases added at plan.synthesis) | none |

## Criterion → test → proof

Proof command for every criterion: `akrogon run-check --name <label> -- bun test -t '<pattern>' ./integrations/tests/formspark-provision.test.ts`.
Boundary observed: real `provision` run with stubbed Formspark fetch; before/after state is the YAML receipt on disk plus the run's JSON result and the recorded API call list. Each new test is run red at plan.synthesis; the product fix then turns it green.

| Criterion | Test (new in `integrations/tests/formspark-provision.test.ts`, describe `key sync`) | Command label |
| --- | --- | --- |
| 1 ready key A → rerun env key B stays ready, key B recorded, no POST/PATCH, third run stable | `ready entry with old key records env key with no POST/PATCH` | `key-sync-c1` |
| 2 pending key A + PATCH 400 → pending, action, key B | `pending entry refreshed before PATCH 400 paste action` | `key-sync-c2` |
| 2 pending key A + PATCH 200 BOTPOISON → ready, key B | `pending entry becomes ready with env key` | `key-sync-c2` |
| 2 ready key A + non-BOTPOISON read-back → demote/PATCH flow, key B | `ready non-BOTPOISON demotion keeps env key` | `key-sync-c2` |
| 3 gate problem → no key write, no POST/PATCH | `problem gate blocks key refresh` | `key-sync-c3` |
| 4 un-named entry keeps key; named entry changes only `botpoison_public_key` | `unnamed entries keep key; named entry fields preserved` | `key-sync-c4` |
| 5 neither key value in stdout result | `result carries neither old nor env key` | `key-sync-c5` |

Each criterion's proof maps to the observation: the real receipt YAML before/after (state transition), the run result's `ok`/`status`/`entries`/`actions`/`problems` (product surface), and the recorded `fetch` call list (no POST/PATCH or exact PATCH body). Product failure caught: provision reporting `ready` while the receipt ships a stale Botpoison public key to `form-keys.yaml` consumers. Size: seconds. Rerun trigger: any change to `provision-run.ts`, `receipt.ts`, or the test file.

Red-run results recorded at plan.synthesis (base `97750ad18`):

- `key-sync-c1`: red — `Expected "pk-new" / Received "pk-old"` at `botpoison_public_key` after a `ready` rerun (`check key-sync-c1: 1` log `implementation/check-key-sync-c1-1792449320350-2827523.log`).
- `key-sync-c2`: red — same `pk-new`/`pk-old` miss in all three cases: PATCH-400 pending, PATCH-200 ready, and ready non-BOTPOISON demotion (`check key-sync-c2: 1` log `implementation/check-key-sync-c2-1792449322780-2829389.log`).
- `key-sync-c3`: green on base — no refresh exists to block yet; the test proves criterion 3 only after the refresh lands and stays green while the refresh sits behind the gate (`check key-sync-c3: 0` log `implementation/check-key-sync-c3-1792449324282-2829903.log`).
- `key-sync-c4`: red — `Expected "pk-new" / Received "pk-old"` on the named entry; the unnamed `site/other` entry and `pk-keep` assertions already hold (`check key-sync-c4: 1` log `implementation/check-key-sync-c4-1792449327914-2831432.log`).
- `key-sync-c5`: green on base — stdout carries no key today and must stay that way after the fix (`check key-sync-c5: 0` log `implementation/check-key-sync-c5-1792449329622-2832908.log`).

## Docs affected

No agent or human doc changes: `prep/forms-provision.md` and `forms/formspark.md` read `botpoison_public_key` as authoritative and need no edit; no SKILL.md, README or INDEX entry describes the refresh boundary. One line: no doc is affected.

## Limitations

- `ready` still does not certify the public/secret pair; operator owns the dashboard paste (design Q2, foreclosed).
- A gate-passing run that later finds create drift still persists the refresh for already-verified entries — consistent with existing post-gate recovery-write behavior (criterion 3's carve-out).
