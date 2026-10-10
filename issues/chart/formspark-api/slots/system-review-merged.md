# Systems review, merged (A + B)
Date 2026-10-10. Sources: system-review-A.md, system-review-B.md.

## Verdict
Not too complicated in parts. One new prep subroutine, one integration, edits to forms/formspark, schema and validator, all in existing framework slots. The excess is in control flow: several build-facing commands and serial stops. (A,B)

## Keep
- K1 One new prep/forms-provision routine. Not folded into offer-reservation (offer-only, runs before extraction) or into code (needs judgment). (A,B)
- K2 formspark.yaml and forms.yaml both stay. Different grain and lifetime: provider resource before pages vs rendered use after assembly. (A,B)
- K3 Botpoison paste gate stays before page wiring because provenance Taken requires it. (A,B) Moving it later also needs proof that a pending form handles a Botpoison-wired submission, which the submission lock forbids. (A)

## Change (no Taken reopened)
- C1 One resumable `provision` command for the build. Runs checks internally, creates missing, verifies existing, enables Botpoison where the secret is stored, leaves pending otherwise. Rerun after paste = same command. `doctor` stays for diagnosis only. Removes `readback` as a build step. (A,B)
- C2 One stop with the full list: all unclear purposes and missing recipients before any POST, then all pending pastes together after creation. (A,B)
- C3 Room check counts only missing keys: 99 forms + 2 missing halts before creating either. Provider cap response still handled. (B) Whether a full workspace with zero missing keys still halts depends on the account-binding cap meaning, see D3. (B)
- C4 Compact command output (keys, IDs, pending, mismatched fields, proof refs). Integration code loads spam-words itself. Full error context goes to an artifact, not the prompt. (B)
- C5 Expected outcome for protected forms is setup verified + WARN delivery-unverified. WARN is not a repair request. (B)
- C6 Old form-access-key.txt files removed outright, no compatibility layer. source_ref -> formspark.yaml, validator checks the selected key's entry: form_id, owner/scope, recorded workspace and ready state. Membership in the ready set alone could accept another offer's form. (A,B)

## Needs operator decision
- D1 Drift target. Compare an existing form to (a) the settings recorded when it was created, or (b) the latest library and conversion.md. (b) means one spam-word edit halts every later build of every client. B recommends (a) with explicit re-apply as a separate operation. (B)
- D2 Team-member emails unproven (P7). Accept "configuration read-back" as the boundary and record the limit, or treat exclusivity as required. (B)

- D3 Cap halt scope. Halt only when new forms are needed (reuse at a full workspace continues), or halt on any full workspace. (B)

## Flagged, out of scope
- forms-config key_env becomes vestigial (_shared/schemas/forms-config.md:45). (A)
