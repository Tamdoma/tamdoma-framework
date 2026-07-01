# Preflight

Validate the handoff before proof or rendering.

1. Read `$ARGUMENTS` and parse `$schema: "handoff-v1"`.
2. Confirm `workspace_root`, `proof_source`, and a narrative lane.
3. Confirm the output directory is writable.
4. Halt on malformed input; do not invent missing narrative or proof.

Script owner: `scripts/preflight.ts`.
