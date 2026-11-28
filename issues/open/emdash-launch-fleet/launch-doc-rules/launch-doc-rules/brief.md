# Brief: launch-doc-rules

## What

- Launch preflight in `.claude/skills/dev-build-emdash/scripts/launch-core.ts` deletes its own `public/images/brand/logo.*` and `favicon.*` filename check (and the `readdir` import if nothing else uses it). `collectConvertFitFindings` (`scripts/lib/convert-fit.ts`) stays the one logo and favicon rule.
- `dev-build-emdash/test/launch-sequence.test.ts` deletes its assertions on the SKILL.md catalog row that e52c065536 removed (the catalog no longer lists inputs) and keeps its `go-live-ready.md` assertions.

## Why

Preflight refused a site whose logo, named in `site-chrome.json`, does not match the `logo.*` filename that convert-fit never requires (#899). The doc test asserts a catalog row an approved catalog change removed, so the launch suite is red on main (#911).

## Done-criteria

1. Preflight on a site whose `site-chrome.json` `logo.src` names an existing file under `/images/brand` not called `logo.*` raises no logo finding; a site whose `logo.src` file is missing gets convert-fit's finding and no second launch finding. Proof: `dev-build-emdash/test/launch-preflight.test.ts` (its case "AC1 brand: missing logo or favicon halts naming the missing file" asserts the absolute brand folder for both the logo and the favicon message, which only the deleted check wrote; both assertions are outdated by this decision and change with that reason) (B,C).
2. `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` passes; it fails on main.
