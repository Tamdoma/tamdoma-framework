---
name: phases/network-comparison
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Run the network comparison phase.
---

# Subroutine: phases/network-comparison

## Purpose

Compare per-site payloads after every per-site pass has succeeded.

## Inputs

- `handoff.inputs.payload_paths`
- `handoff.inputs.network_config_path`
- `handoff.outputs.network_dir`
- `handoff.outputs.log_path`

## Steps

1. Run `scripts/run-network-comparison.ts` with the handoff path.
2. Re-verify per-site payload source hashes before pairwise checks.
3. Write network comparison and readiness artifacts.

## Outputs

- `09-network/network-comparison.json`
- `09-network/network-deploy-readiness.json`
- `handoff.outputs.log_path`

## Halt Conditions

- `STALE_PAYLOAD_DETECTED`
- `INSUFFICIENT_SITES`
- Any strict network pairwise failure
