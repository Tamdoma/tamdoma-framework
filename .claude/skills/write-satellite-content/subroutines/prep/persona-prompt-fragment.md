# Persona Prompt Fragment

## Purpose

Convert `persona.json` into a deterministic system-prompt fragment.

## Procedure

1. Read the parsed persona artifact.
2. Extract brand archetype, tone of voice, writing instructions, and `voice_seed`.
3. Validate `voice_seed` against the shared voice-seed schema version.
4. Emit stable prose in sorted field order.

## Output

Return a prompt fragment and the persona content hash used in page seed derivation.
