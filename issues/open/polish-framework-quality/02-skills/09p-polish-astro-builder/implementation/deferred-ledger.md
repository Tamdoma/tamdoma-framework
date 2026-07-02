# Deferred Ledger — polish-astro-builder

Defects and duplications intentionally left byte-for-byte during this polish pass. Each entry names the surface, why it was preserved, and what a future fix requires.

## Silent catches (preserved byte-for-byte)

Changing any of these would make lenient error paths throw or report, altering gate outcomes on messy inputs — out of scope for a byte-parity leaf. Post-decomposition locations:

- `verify-composition-coverage.js:434` — canonical dataset `JSON.parse` failure downgraded to `dataset = undefined` (then caught by the non-empty-array contract message).
- `verify-composition-coverage.js:498` — data-file parse errors ignored during CUSTOM key resolution (`/* ignore parse errors in data files */`).
- `verify-composition-coverage.js:714`, `:925` — outer CUSTOM/TEMPLATE loop `/* already caught above */` (relies on the first pass having recorded the parse error).
- `verify-composition-coverage.js:903` — template JSON data-file parse errors ignored (`/* ignore parse errors */`).
- `verify-composition-coverage.js:922` — TS module read errors ignored (`/* ignore read errors */`).
- `scripts/lib/composition/component-map.js:9` — `statSync` failure returns the candidate path unchanged.
- `scripts/lib/component-map.js:6` — same tolerance in the architecture-side candidate-dir resolver.
- `scripts/lib/architecture/composition-checks.js:287` — check 17 `/* map unreadable */` silently skips a broken `_component-map.json` (contrast: checks 12/13 via `loadComponentMap` throw on malformed JSON — deliberate per-check tolerance difference, kept behind separate loaders).
- `scripts/lib/architecture/project-setup-checks.js:19,46,79,94` — check 14 package.json parse tolerance; check 15 catalogue/map/package tolerances.

## Regex-vs-parser TS extraction (proposal, not fixed)

`scripts/lib/composition/ts-extraction.js` (`extractTsCompositionSections`, `extractTsDataKeys`) uses heuristic regexes with a documented ambiguity fallback (`UNVERIFIABLE_TS_BINDING` / `UNVERIFIABLE_RENDER_COVERAGE`). `@babel/parser` is already a dependency and is used deterministically by `section-contract.js`. Proposal for a future leaf: reimplement both extractors on the babel AST, keeping the UNVERIFIABLE_* fail-closed semantics for genuinely dynamic modules. Blocked on fixture corpus expansion so the migration can be proven against real ambiguous inputs.

## Unmigrated walkFiles duplicates (three uninstrumented gates)

`verify-mockup-fidelity.js`, `verify-metadata-boundary.js`, and `verify-astro-data-granularity.js` keep local `walkFiles` copies instead of adopting `scripts/lib/walk-files.js`. They have no fixture lanes, so a swap cannot be parity-proven; planning Decision locked them out of this pass. Future leaf: add acceptance instruments first, then migrate.

## Decision 10 — module format (all-CommonJS, recorded justification)

Zero modules were converted to TypeScript this pass. Justification: every entrypoint is a dual-runtime `.js` surface — registered gates spawn via `spawnSync(process.execPath, ...)` from a Bun hook (`.claude/hooks/posttool/posttool-skill.ts:277`) while the eight fixture runners invoke via `node` (`package.json`). Conversion buys zero behavior change in a byte-parity leaf and costs a per-module dual-runtime proof. Proof bar for future migration: the Node fixture lane AND the hook-spawned gate lane must both load and behave identically for each converted module before its `.js` predecessor is removed.

## Prose/gate behavior forks (resolved, not deferred)

Both pre-existing forks were escalated to the operator at Stage-3 open and resolved (2026-07-02):

1. Report-checklist drift — operator chose alignment: `whole-skill-default.md`'s POST-EXECUTION VERIFICATION REPORT now matches `verification-gates.md`'s canonical checklist.
2. Phase 18 markdown-leak grep — operator chose gate-script invocation: the manual `grep` was replaced by `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <project-path>`.

## Stale prose statements found but not fixed (Stage-3 libraries pass)

Fixing these would change documented behavior claims, which is outside a byte-parity polish; each needs its own verification before correction:

1. `astro-syntax-quickref.md` / `content-collections-guide.md` — `entry.render()` and `type: 'content'` labeled "(Astro 5.x)" are the legacy v4 Content Collections API; Astro 5's Content Layer uses `render(entry)` from `astro:content` and `loader`-based collections.
2. `astro-syntax-quickref.md`, `performance-checklist.md`, `view-transitions-guide.md` — `<ViewTransitions />` was renamed `<ClientRouter />` in Astro 5; performance-checklist.md references `ClientRouter.js` in its network-chain section while its samples import `ViewTransitions` (internal inconsistency).
3. `astro-syntax-quickref.md` — `<li key={index}>` in a loop example (frozen fence); `key` is a React-ism Astro ignores.
4. `csp-security-guide.md` — recommends the deprecated `X-XSS-Protection` header.
5. `seo-structured-data.md` — links the retired Twitter Card Validator (cards-dev.twitter.com/validator).
6. `islands-patterns.md` — "this project uses Svelte exclusively" vs "this skill uses Svelte exclusively" terminology drift.

## Stale prose statements found but not fixed (Stage-3 SKILL/phases pass)

1. `whole-skill-default.md` Phase 8/13 + Phase Exit Criteria — `import { ViewTransitions } from 'astro:transitions'` is the deprecated Astro 4 name (`ClientRouter` in Astro 5); inside frozen code blocks and the frozen exit-criteria table.
2. `SKILL.md` Final Verification — "The framework migration also requires `bun run skills:scan --json`…" reads like a leftover from a one-time migration effort rather than durable current-state prose.
3. `subroutines/phases/team-data-integration.md` — only phase subroutine with no YAML frontmatter (possibly machine-parsed by `skills:scan`; left untouched).
4. `subroutines/analytics/gtm.md` — date-stamped reference link text "Stape: GTM Best Practices 2026".

## Stale planning-inventory notes

- `verify-composition-coverage.js` was 1,752 lines at planning, 1,794 at execution start (Stage 0 re-derived the cluster map from live code).
- The plan says "13 libraries/ files"; the live count is 15 (`libraries/*.md`). All 15 were polished.
