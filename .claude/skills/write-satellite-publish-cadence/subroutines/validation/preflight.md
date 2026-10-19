---
name: preflight
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Preflight

Run before any mapping.

1. Open-cycle gate. Read `<networkControlRoot>/ledger.json` and refuse the run while any `update_cycles` entry is open. The producer never overwrites `drip-proposal.json` under an open cycle: the engine's `UPDATE_CYCLE_OPEN` check runs before it reads the proposal, so a write now is either raced or discarded.
2. Binding fields present. `prep/load-proposal-context` must have returned both `config_hash` and `ledger_updated_at`, and both are copied verbatim into `input_binding`. A missing value is `MISSING_INPUT`. A proposal whose binding disagrees with the ledger is refused by the engine as `PROPOSAL_BINDING_MISMATCH`, and the producer stops rather than writing a second guess.
3. Network id agreement across config, ledger, and context; otherwise `NETWORK_ID_MISMATCH`.
4. Inputs. A missing ledger, persona, sitemap, weave manifest or page file is `MISSING_INPUT`. Consume `banned_domains` from `prep/load-proposal-context` unchanged, including `[]`. That context validates the inline or legacy-file ban source; stop with its code if it refuses.
5. No stale curation timestamps. No input and no proposal entry carries `last_curated_at`; URL entries carry `source_url` plus `rationale` or `authority_rationale`, and `input_binding` holds the only run binding.

Refusing writes nothing: every input file stays byte-unchanged.
