# Quickref: test-audit-design-impeccable

## Always Load

- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`

## Runtime Contract

- Input source is `phase_handoff_path`; resolve artifact paths from that handoff.
- Output root is `outputs.deliverable_dir`; mint the run directory as `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/` before writing audit artifacts.
- Pass 1 is deterministic.
- Halt codes use `anti-ai-design-smell`, not the shared library name.

## Artifacts

- `impeccable-audit.json`
- `impeccable-audit.md`

## Browser Policy

Use `connectors/browser-automation` for captures. Reference `browser_packs:` only when an existing registered pack already matches the exact capture recipe.
