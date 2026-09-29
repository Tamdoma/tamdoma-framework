# Chart: sonnet-writing

## Destination
The 8 write-* skills and test-meta-tag-batch run on `claude-sonnet-5-5` at effort high, with pins enforced on every executed path, including pooled batch slots. Every other skill keeps its current pin.

## Forks taken
- [Evidence gate](forks/evidence-gate.md): switch now as operator exception to W4-A, no paired check first
- [Sonnet effort](forks/sonnet-effort.md): every moved skill on Sonnet 5.5 high, nothing lower
- [Writing scope](forks/writing-scope.md): 9 skills, all write-* plus test-meta-tag-batch
- [Batch routing](forks/batch-routing.md): Opus slots 1-5, Sonnet high slots 6-10, pick by pin, 5 active per session

## Open forks
None.

## Fog
None.

## Off route
- `provider-capabilities.json` in write-satellite-content: no live consumer selects a writer from it.
- The 9 non-prose batch workers (design, dev, test except test-meta-tag-batch).
- Copy routes inside test-audit-technical-seo, design-create-mockup, dev-build-astro. cast-draft-changelog. `_template` and meta-create-skill defaults.

Handed off 2026-09-29
