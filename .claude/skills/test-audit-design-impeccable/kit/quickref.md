# Quickref: test-audit-design-impeccable

## Always Load

- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`
- `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`

## Runtime Contract

- Input source is `phase_handoff_path`; resolve artifact paths from that handoff.
- Output root is `run_root`.
- Pass 1 is deterministic.
- Pass 2 is blocked until structured-output enforcement is available.
- Halt codes use `anti-ai-design-smell`, not the shared library name.

## Artifacts

- `impeccable-audit.json`
- `impeccable-audit.md`

## Browser Policy

Use `connectors/browser-automation` for captures. Reference `browser_packs:` only when an existing registered pack already matches the exact capture recipe.
