# Brief: frozen-drip-docs

## What

Correct two docs so they state what the drip cadence engine (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`) does on a 0.3.0 ledger: `--apply` refuses with `DRIP_APPLY_FROZEN_LEDGER` before any write, and `--dry-run` still reads.

- `.claude/workspaces/seo/satellite-network/README.md`, the paragraph that begins "The drip cadence engine writes to the ledger under `--apply`". It says that on a 0.3.0 ledger the engine "applies the drip patch only". It refuses instead.
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`, step 5, the receipt bullet "exit 0 with `cycle_id` `null` (no committed cycle, or a 0.3.0 ledger)". A 0.3.0 ledger never reaches exit 0 under `--apply`. In step 4 the engine exits with `DRIP_APPLY_FROZEN_LEDGER` before its first write. That code is not in the producer-fixable retry list, so step 4 passes it on to step 5 like every other failure, and step 5's existing last bullet handles it: "any other failure surfaces to the operator; no receipt is built". The skill's flow stays as it is: no new early exit. "Writes nothing" is said of the engine only, because step 3's producer has already written `drip-proposal.json`.

## Why

Tamdoma/tamdoma-framework#1090 reports, from reading the code and docs (its Observation says the command was not run), that `--apply` refuses the frozen 0.3.0 networks (my-aesthetic-doctor-2026-q3, hoboken-nj-aesthetics-2026-q3) while quarterly content is owed. The refusal is the operator's 2026-09-28 decision to freeze those networks, which the operator kept on 2026-12-21; the local fixture T7 shows it. The two passages under What contradict that refusal, so they are the only part that is wrong.

## Done-criteria

1. The README's drip-engine paragraph says that `--apply` on a 0.3.0 ledger refuses `DRIP_APPLY_FROZEN_LEDGER` and writes nothing, and that `--dry-run` on a 0.3.0 ledger still reads and projects. No text in the README says the engine applies, patches or writes anything on a 0.3.0 ledger.
2. The admin-satellite-publish-cadence skill no longer lists a 0.3.0 ledger as an exit-0 `none` receipt. A reader of steps 4 and 5 can tell that on a 0.3.0 ledger the engine refuses `DRIP_APPLY_FROZEN_LEDGER` in step 4 and step 5's existing failure bullet surfaces it to the operator with no receipt. The skill runs only `--apply`, so it gains no dry-run text.
