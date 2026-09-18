# Review B: astro-baseline-migration

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d` · Reviewed head: `3be2498b6` · Verdict: **fix**

## Verification evidence

- `bun run test:version-migration` → green: two origins applied, three negatives halt byte-identical.
- `bun run test:mpa-navigation` → green on 7.3.3: build, `astro check` 0 errors (11 files), Playwright 1 passed, 15 gates.
- `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity` → 17/0. `bun run contracts:verify` → ok. `bun run hooks:selftest` → 1498/0.
- Engine read end to end; transform functions exercised directly (evidence below).
- No AREA.md files in the diff; `.claude/skills/AREA.md` stays accurate (generic commands/files).

## Fix findings

### F1 — `transformLayout` corrupts inline `astro:page-load` handlers containing `);`

`scripts/migrate-to-baseline.js` step 4 uses `document\.addEventListener\(\s*(['"])astro:page-load\1\s*,\s*([\s\S]*?)\)\s*;` — the lazy handler group stops at the first `)` followed by `;`, i.e. the first `);` *inside* the handler, not the `addEventListener` close.

Reproduced:

```js
transformLayout(`document.addEventListener('astro:page-load', () => { init(); });`)
// → const __mpaInit = () => { init(;          // truncated, unbalanced
//   ...listeners... }); track(); });          // trailing garbage emitted
```

`classifyLayoutShape` still returns `legacy` (the `astro:page-load` marker is consumed), so preflight accepts the shape as migratable and the corruption reaches the candidate build → `MIGRATION_CANDIDATE_UNBUILDABLE` with the halt blaming the build, not the shape. A braced arrow body with any call is a common pattern in real consumer layouts (the kit's own pre-migration bridge used this shape). Done-criterion 2 requires the transaction to migrate recognized router shapes; this produces broken output on one.

Repair: extract the handler argument with the existing `balancedEnd` helper (find `addEventListener('astro:page-load'`, scan to the real close paren, split at the top-level comma) instead of the lazy regex; or classify non-identifier handlers `unrecognized` in preflight so they halt honestly.

### F2 — `stepZImport` rewrites the first `astro:content` import, not the one carrying `z`

`stepZImport` replaces `/import\s*\{([^}]*)\}\s*from\s*(['"])astro:content\2/` — the first `astro:content` import in the file. When a file splits imports across two `astro:content` statements and the second carries `z`, the first is rewritten (nothing stripped) and a new `import { z } from 'astro/zod'` is inserted while the original `z` import survives → duplicate `z` binding → SyntaxError → `MIGRATION_CANDIDATE_UNBUILDABLE` on a shape preflight classified `legacy`.

Reproduced:

```ts
import { defineCollection } from 'astro:content';
import { z } from 'astro:content';
// → import { defineCollection } from 'astro:content';
//   import { z } from 'astro/zod';
//   import { z } from 'astro:content';   // duplicate binding, build fails
```

Repair: iterate `astro:content` imports and rewrite only the one(s) whose specifier list contains `z` (the classifier already parses per-import specifier lists — reuse it).

## Nits

- N1 — `stepDeps`/`stepScripts` never add `@astrojs/check`, `typescript`, or a `check` script. `verification-gates.md` now requires `npx astro check`; a migrated project lacking the check toolchain fails its own gate until installed by hand. Bump-only is defensible for optional deps (sharp/svelte), but the check toolchain is now a gate requirement — consider adding the two devDeps + script when absent.
- N2 — `resolveAstroVersion` parses `package-lock.json`/`pnpm-lock.yaml` but not `bun.lock`; on bun projects `astroResolved` falls back to the spec floor, so `atOrAboveBaseline` can misjudge a `^`-ranged install (e.g. spec `^5` resolved to 7.x would plan a needless bump — still safe, just imprecise).
- N3 — `installerFor` runs `npm install` for pnpm projects (the pnpm branch is unreachable dead code), producing a `package-lock.json` while `pnpm-lock.yaml` goes stale; the emitted lockfile is then the npm one, not the project's own.
- N4 — `--apply` copies changed files sequentially; a mid-apply IO failure leaves a partially written project while the report says `halted`. Narrow window, but the byte-unchanged guarantee technically only holds pre-apply.
- N5 — `stepDeps` floors `engines.node` to `>=22.12.0` even when the project declares a higher floor (e.g. `>=24`), weakening the project's own constraint.
- N6 — `csp-security-guide.md` adapter example uses `security.csp: true` boolean shorthand; the verified 7.3.3 shape is the object form — the boolean is unverified (the fixture proved object form only).
- N7 — `observeAnalytics` truncates observation at 20 routes (`MAX_OBSERVED_ROUTES`); bounded by design, recorded in the report.

## Incident note (not a finding against the diff)

During verification, `origin-astro5/package.json` + `bun.lock` were modified on disk at 22:39 by an external `bun add`-style write (`@astrojs/check@^0.9.10`, `typescript@^7.0.2` into `dependencies`, plus `node_modules/.bin/astro-check`). Investigated: the engine never writes the origin (direct repro on a fixture copy — package.json untouched; run.js byte-identical snapshots passed both runs), no reviewed code path runs `bun add`/`astro check` in the fixture, and all workers were retired hours earlier. Source unidentified — most plausibly a concurrent session on this machine. Reverted via `git stash`; worktree is clean. Test-hygiene observation: fixtures are live working dirs with no pre-run cleanliness guard beyond the in-run snapshot check.

## Notes for the record

- `transformLayout` identifier-form handlers (`() => init()`, bare `init`) transform correctly — verified; the defect is specific to braced bodies containing `);`.
- `classifyLayoutShape` correctly halts `unrecognized` on markers the transform cannot remove (e.g. `window.addEventListener('astro:page-load')`, `astro:before-swap`) — the safe direction.
- The placeholder-`site:` limitation is real and correctly recorded: no buildable fixture can carry it; transform-level coverage exists instead.
- `security.csp` object shape and `astro/zod` were verified against astro@7.3.3 packed types, not assumed.
