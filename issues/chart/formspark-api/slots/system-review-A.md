# Systems review, slot A (blind, written before reading system-review-B.md)
Date 2026-10-10.

## Stocks
- Provider forms in the client workspace. Filled by provision. Drained by nothing automatic. Bounded by form-identity 1a (one per purpose per scope), so growth is small (2-5 per client). Leak: renamed keys leave orphans (off route by form-identity 2a).
- formspark.yaml entries (pending -> ready). One per form. Single writer: the integration.
- forms.yaml placements (one per rendered form per page). Single writer: finalize/forms-declaration (dev-build-astro/subroutines/finalize/forms-declaration.md:1-30). Different grain from formspark.yaml (one form, many placements), so not a duplicate stock.
- offers.yaml form_entries and forms-config key_env (_shared/schemas/forms-config.md:45). key_env "nothing reads the env value"; after this change it describes a key nobody holds. Vestigial, flag only.
- Operator interrupts: unclear purpose, missing recipient, workspace cap, Botpoison paste, settings drift. Five separate stop reasons.
- Agent tokens per build.

## Loops
- B1 read-back drift halt. Target = settings derived from conversion.md. Right target (one source of truth). Delay: a dashboard edit is caught on the next build, maybe months later, and blocks it until conversion.md is fixed. Acceptable if the halt message names the exact field and the file to fix.
- B2 Botpoison paste gate. Sits in prep, so operator latency blocks all page work. Wrong place for the target: protection matters at go-live, not at page wiring. Moving it to post-build-gate would let pages wire the public key while pending. But it reopens provenance Taken ("pages wire only their exact ready entry") and needs proof that a pending form accepts a Botpoison-wired submission, which needs a live submission (2026-09-18 lock). Not provable now.
- B3 halt gates in series. Each stop -> operator fixes one thing -> rerun -> next stop. Serial stops multiply operator round trips and agent reruns (tokens). Target is fine, delivery is wrong.
- R1 (good) halts teach the operator to fill conversion.md lead routing up front -> fewer halts.
- R2 (bad) many stops -> operator fatigue -> pressure to bypass gates or hand-edit IDs again -> quality drops and the manual path the intake wanted gone comes back.

## Tokens
Low by design if the agent never reads API JSON. Prep reads conversion.md once. Page batches read one formspark.yaml entry each. Main waste risk: three subcommands as separate agent steps plus serial-halt reruns.

## Simplifications
- X1 One idempotent `provision` command. It runs the doctor checks itself, creates missing forms, applies and reads back settings, turns Botpoison on where the secret is already stored (PATCH 200, P9) and leaves pending where not (PATCH 400, P6), then prints one short summary. Rerun after the paste = same command. Removes the separate `readback` subcommand and one agent step. `doctor` stays only as the integration-pattern health check (integrations/portal/README.md). Reopens nothing.
- X2 One stop with the full list. Prep collects every problem (unclear purposes, missing recipients, cap, pending pastes, drift) in one pass and halts once. Removes serial round trips. Reopens nothing.
- X3 Validator: source_ref points to formspark.yaml, and the provenance rule becomes "form_id is a ready entry in formspark.yaml" (_shared/schemas/forms-config.md:70, validation/form-integration.md:73-77). Removes form-access-key.txt everywhere. Already in the plan, keep it as the only validator change.
- X4 (not recommended now) Move the paste gate to post-build-gate. Unprovable under the submission lock and reopens provenance.
- Not a simplification: merging the decide step into code (needs judgment over conversion.md), or into offer-reservation (offer-only, would miss site forms).

## Verdict
Not too complicated in parts: one new prep subroutine, one integration, edits to forms/formspark, schema and validator. All fit existing framework slots (prep, shared subroutine, integrations/, schema, validator). The excess is in control flow: three subcommands and up to five serial stops. X1 and X2 cut that without reopening any decision.
