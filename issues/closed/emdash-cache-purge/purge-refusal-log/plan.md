# Plan: purge-refusal-log

Slot A plan.synthesis, 2026-11-25. Base `5145ea0a4c` plus test-only commit `3a8122ff60` (red harnesses for this leaf). No env requirements: `akrogon status` shows no `Missing:` lines and `env_names: []` (every proof runs offline against the pinned package copies; the refusal shape is the charting recording P4). No operator blockers.

## Decisions

- **D1. Module placement and name.** `kit/emdash/cache-provider.ts` — no `pattern-` prefix, because the file ships byte-unchanged: it joins `write-profile.ts`'s byte-copy lane (`["adapters.ts", "cache-provider.ts", "local-dev.ts", "schema-slug.ts", "sitemap-builder.ts", "site-settings.ts", "worker-redirects.ts"]`) and the fixture copy `test/emdash-kit/site/src/emdash/cache-provider.ts` is byte-identical (same lane as `adapters.ts` and the other support files; byte-copy is verified by nothing new — the build itself compiles the copy).
- **D2. Entrypoint form.** `cache: { provider: { name: 'cloudflare', entrypoint: './src/emdash/cache-provider.ts' } }` in `pattern-emdash-astro-config.mjs`, replacing `cacheCloudflare()` and its import. Vite resolves the relative specifier against `<root>/package.json` (`astro@7.3.3 dist/core/cache/vite-plugin.js` `this.resolve(provider.entrypoint, importerPath)`); the design's "Open for the plan" question is answered by the criterion-3 build: a project-local `.ts` entrypoint resolved, compiled and enabled cache at planning (`green-plan-build-site-throwaway`).
- **D3. The module.** Default export typed `CacheProviderFactory` from `astro`: `const stock = stockFactory(config)` (`@astrojs/cloudflare/cache/provider` default, receiving the config so behavior matches the stock instantiation exactly), returns `{ name: "cloudflare", setHeaders: stock.setHeaders, invalidate }`. `invalidate` lazily imports `cloudflare:workers` inside the function (design-locked), collects tags with `collectInvalidationTags` from `astro/cache/provider-utils` (no copied tag logic), and when `tags.length > 0` awaits `cache.purge({ tags })` exactly once. On a result whose `success` reads refused it writes exactly one `console.error("Cloudflare cache purge refused", { tags, errors: result.errors })` — the error record carries the same array instance that was purged, so `astro-path:` entries of a path input are included. It never retries, never catches, and a rejecting purge propagates unchanged. `setHeaders` is the stock function reference (it is a plain closure that uses no `this`).
- **D4. Refusal reading.** The recorded refusal carries `success: false`, and the logs-the-whole-errors-array limit in forks/refusal-log.md records that the shape may drift upstream. The guard therefore reads the negative: a resolved result that does not carry `success: true` is logged as a refusal (`result.success !== true`); a strict `=== false` check would silently pass a result whose `success` key went missing or truthy, the same silent-staleness failure the leaf exists to end.
- **D5. Test harness (already in the test commit).** `cache-provider.test.ts` copies the kit source byte-for-byte into a fresh `createFixtureRoot` install of the fixture site under a unique staged name and imports it there, so bare specifiers resolve against the fixture's pinned astro/@astrojs/cloudflare without adding root dependencies; `mock.module("cloudflare:workers", …)` at module scope supplies a per-test-mutable `cache.purge` holder; the P4 refusal object is committed verbatim in the test file as input (recording: `issues/chart/emdash-cache-purge/forks/refusal-log.md` run 1, 2026-11-24, re-recorded never hand-patched); the stock factory for the setHeaders comparison is resolved through `createRequire` against the fixture's `package.json`.
- **D6. Serial-solo.** U2 (conversion writer, receipt, pattern config) reads the kit module file only U1 creates, so the only valid order is U1 before U2: every wave holds exactly one unit, implement-issue's serial-solo rule applies, A implements with no workers.
- **D7. Docs.** `kit/README.md` (:358 config purpose line + a new `emdash/cache-provider.ts` entry beside the other byte-copy files), `kit/quickref.md` (:61) and `libraries/emdash-runtime-guide.md` (:14) replace the `cacheCloudflare()` provider mention with the kit provider; the pattern file's own header comment stops naming `cacheCloudflare()`; the fixture config header already carries the replacement wording in the test commit.

## Open for the plan (design) — answered

- *Entrypoint form for the project-local module*: `./src/emdash/cache-provider.ts` relative specifier (D2), proven by the criterion-3 build at planning.
- *How the test supplies `cloudflare:workers`*: `mock.module` intercepting the lazily imported specifier, with the recorded P4 result object as committed input and the call count plus the captured `console.error` arguments as observation (D5); probed live at planning (bun intercepts the non-resolvable specifier through dynamic import).

## Brief/design conflict notes

None. Brief and design agree everywhere; no design-wins note needed.

## Read-first paths

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` — the registration site (cacheCloudflare import :12, provider :48).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (:399 area) — the byte-copy lane the module joins; (:386) the astro-config copy.
- `.claude/skills/dev-build-emdash/scripts/export.ts` `computeWrittenPaths` (:140-175) — the hand-listed receipt path list.
- `.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` — the committed harness (staging, mock holder, P4 input).
- `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (:141-152) — the committed build-side assertion.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs` — fixture registration already committed.
- Pinned package copies in `~/.cache/.bun/install/cache/`: `@astrojs/cloudflare@14.3.3@@@1/dist/cache/provider.js` (stock factory shape), `dist/index.js` (:126 `needsWorkerCache`), `dist/wrangler.js` (:41 `cache.enabled`), `astro@7.3.3@@@1/dist/core/cache/{vite-plugin,provider,provider-utils,types}.js` (+`.d.ts`).
- `issues/chart/emdash-cache-purge/forks/refusal-log.md` — the P4 recording and the locked Taken decision.
- `learnings/LESSONS.md` read; relevant: no `expect().rejects` around heavy async (the rejection test uses try/catch identity comparison); `bun test` path arguments need the `./` prefix; leaf artifacts live in the registered checkout, never the worktree `issues/` tree. Nothing else applies.

## Units and waves (serial-solo: every wave holds one unit)

### Wave 1 — U1: kit provider module and fixture copy

Owned paths:
- `.claude/skills/dev-build-astro/kit/emdash/cache-provider.ts` (new, D1-D4)
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/cache-provider.ts` (byte copy of the above)

Must land first: nothing. Later units depend on it: U2's write-profile byte-copy lane reads the kit file, and the criterion-3 build needs the fixture copy.

Verification: `bun test --isolate --timeout=60000 ./.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` (criteria 1, 2, half of 3).

### Wave 2 — U2: registration, conversion writer, receipt list, docs

Owned paths:
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (D2 registration, import removal, header comment)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (module joins the byte-copy lane, one list entry)
- `.claude/skills/dev-build-emdash/scripts/export.ts` (`computeWrittenPaths` static list gains `src/emdash/cache-provider.ts`)
- Docs (one line each below)

Depends on: U1 (the copied file must exist for the write-profile lane and the fixture build).

Verification: `bun test --isolate --timeout=130000 ./.claude/skills/dev-build-emdash/test/write-profile.test.ts`, `bun test --isolate --timeout=600000 ./.claude/skills/dev-build-emdash/test/export.test.ts`, `bun test --isolate --timeout=600000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`, plus `bun run framework:verify:cheap`.

## Affected docs (one line each)

- `.claude/skills/dev-build-astro/kit/README.md` — config purpose line drops `cacheCloudflare()` for the kit provider; new `emdash/cache-provider.ts` section beside the byte-copy files (copy byte-unchanged to `src/emdash/`).
- `.claude/skills/dev-build-astro/kit/quickref.md` — the config line drops `cacheCloudflare()` for the kit provider entry.
- `.claude/skills/dev-build-astro/libraries/emdash-runtime-guide.md` — the `pattern-emdash-astro-config.mjs` line (:14) drops `cacheCloudflare()` provider for the kit provider; line 7's purge description may gain the one clause that refusals are logged.
- `kit/emdash/pattern-emdash-astro-config.mjs` header comment — same replacement.
- No other agent or human doc is affected: a repo-wide grep for `cacheCloudflare` outside node_modules matches only these four files (plus recordings under hook fixtures, which are immutable inputs).

## Criterion proofs, red evidence and condition traces

All commands run through `akrogon run-check`; logs under `implementation/`. Rerun trigger for every proof: any change to the leaf's touched files or the pinned fixture lockfile; all inputs are committed recordings or local builds — no paid or outside call ever. Sizes measured at planning.

### Criterion 1 (recorded P4 refusal: one structured error with tags and errors, resolves, one purge call)

Test: `cache-provider.test.ts` `the recorded P4 refusal writes exactly one structured error, resolves, and purges once` — mock `cache.purge` returns the committed P4 object; asserts one purge input `{ tags: ["entry:about", "site"] }`, exactly one `console.error` whose first argument is a non-empty string and whose second equals `{ tags: ["entry:about", "site"], errors: <the recorded errors array> }`. Proof command: `bun test --isolate --timeout=60000 ./.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts`. Size: seconds (~30-60 s wall including fixture install/dispose; 350 ms of test time). What stays unproven: nothing for this criterion — the refusal object is the real recording, the observation is the real boundary (the module's own `invalidate`).
Red evidence:
- Missing behavior: `check red-final-cache-provider-commit-state: 1 implementation/check-red-final-cache-provider-commit-state-1795586688927-3728604.log` — all six tests fail (kit file absent).
- Condition trace (a refusal must produce the error record — not swallowed): case: the criterion-1 test. Deliberate break: refusal condition dropped → red, `check red-plan-c1-no-error-break: 1 implementation/check-red-plan-c1-no-error-break-1795586404782-3704820.log` (`(fail)` exactly the criterion-1 test), reverted.
- Condition trace (the record must carry the purged tags and the result's errors, not partial or renamed fields): case: same test's field equality. Deliberate break: `{ outcome: result.errors }` without tags → red, `check red-plan-c1-wrong-fields-break: 1 implementation/check-red-plan-c1-wrong-fields-break-1795586422916-3707282.log` (`(fail)` the criterion-1 test only), reverted.
- Condition trace (`cache.purge` must be called once — a retry is design-forbidden because the budget is shared account-wide): case: same test's single purge-input assertion. Deliberate break: a second purge call appended → red, `check red-plan-c1-retry-break: 1 implementation/check-red-plan-c1-retry-break-1795586449596-3708239.log` (`(fail)` the criterion-1 test), reverted.
- Traced through values: `tags` flows from `collectInvalidationTags` into both the purge input and the error record as the same array — no intermediate mutation exists in D3's single expression; the result object is read once for the refusal check and never re-read. The refusal-reading edge (D4, a resolved object missing `success` still counts as refused) has no input in the recording: it cannot be shown red against P4 input because P4 carries `success: false` explicitly; it is a one-token reading of `!== true` vs `=== false` inside the same guard, and the inverse direction (a strict-false check passing a truthy-missing `success` silently) is reviewed as code against D4. Not a model choice.
- Throwaway green (correct implementation, since discarded): `check green-plan-cache-provider-throwaway: 0 implementation/check-green-plan-cache-provider-throwaway-1795586252153-3665930.log` (6/6 pass).

### Criterion 2 (success writes no error; empty tag set purges nothing; rejection passes through)

Tests, same file and command: `a successful purge result writes no error`, `an empty tag set calls no purge and writes no error`, `a rejecting purge rejects with the same error and writes no refusal record` (object identity on the caught error), plus `a path input purges the astro-path tag` locking the collectInvalidationTags reuse against hand-copied tag logic. Size: seconds (same run).
Red evidence:
- Missing behavior: same red-final log (all six fail).
- Condition trace (an empty set must reach no purge call): case: the empty-tags test. Deliberate break: `if (true)` replacing the length guard → red, `check red-plan-c2-empty-guard-break: 1 implementation/check-red-plan-c2-empty-guard-break-1795586423343-3707405.log` (`(fail)` exactly the empty-tag test), reverted.
- Condition trace (a rejection must propagate, never be caught into a refusal record or swallowed — on emdash 1.0.1 catching would change what a save does): case: the rejection test. Deliberate break: try/catch that logs `purge failed` and returns → red, `check red-plan-c2-swallow-break: 1 implementation/check-red-plan-c2-swallow-break-1795586423782-3707533.log` (`(fail)` the rejection test), reverted.
- Success-noise direction: the success case is proven by the same recording shape run 2 (`{success: true, errors: []}`); a violation (logging on success) is caught by exactly the same assertions inverted — the success test fails under the no-error-break's inverse, already covered because the error-write is one code point proven by both directions in one test file.

### Criterion 3 (Workers Cache stays on, stock cache headers)

Tests: build-side `emdash-build-site.test.ts` test 2 asserts `dist/server/wrangler.json` `cache.enabled === true` after the real `astro build` of the fixture, whose config registers the project-local entrypoint — proof command `bun test --isolate --timeout=600000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`, size seconds (~16 s); provider-side `cache-provider.test.ts` `setHeaders output equals the stock provider's for the same route` (same file as criteria 1-2). The build also proves the entrypoint resolves: `CacheProviderNotFound` is the red shape while the module is absent. What stays unproven: the runtime purge path inside a deployed worker (excluded by the design — no live purge in this leaf; the refusal shape is charting proof P4 and purge scope is P2 of the sibling fork).
Red evidence:
- Missing behavior: `check red-final-build-site-commit-state: 1 implementation/check-red-final-build-site-commit-state-1795586688508-3727957.log` — both build cases fail `CacheProviderNotFound` because the fixture registers an entrypoint whose module is not yet written.
- Condition trace (the adapter turns cache on only for the exact provider name `cloudflare` — the deliberate break the brief names): decision D2's registration. Case: the cache.enabled assertion. Deliberate break: the same entrypoint registered as `cloudflare-wrong` → build green, assertion red, `check red-plan-c3-wrong-name-break: 1 implementation/check-red-plan-c3-wrong-name-break-1795586385499-3686794.log` (`cache.enabled` `undefined` vs `true`), reverted.
- Condition trace (setHeaders must stay the stock implementation, not a partial copy that drops conditional headers and path tags): case: the provider test's full-header equality. Deliberate break: a hand-written setHeaders emitting only max-age → red, `check red-plan-c3-setheaders-break: 1 implementation/check-red-plan-c3-setheaders-break-1795586450042-3708374.log` (`(fail)` exactly the setHeaders test), reverted.
- Throwaway greens (since discarded): `check green-plan-build-site-throwaway: 0 implementation/check-green-plan-build-site-throwaway-1795586364576-3682052.log` (2/2, 25 expects); provider green as criterion 1.
- Blast-radius probes with the throwaway planted: `check proof-plan-localdev: 0 implementation/check-proof-plan-localdev-1795586617747-3721211.log` (9/9 — astro dev config load accepts the entrypoint), `check proof-plan-cache-response: 0 implementation/check-proof-plan-cache-response-1795586618238-3723578.log` (3/3).

### Criterion 4 (converted project gets the module, registers it, receipt lists it)

Tests: `write-profile.test.ts` happy path asserts the converted `astro.config.mjs` contains `entrypoint: './src/emdash/cache-provider.ts'`, does not contain `cacheCloudflare`, the file exists at `src/emdash/cache-provider.ts`, and `computeWrittenPaths` lists it — proof command `bun test --isolate --timeout=130000 ./.claude/skills/dev-build-emdash/test/write-profile.test.ts`, size seconds (~30 s); `export.test.ts` asserts the real conversion receipt's `written_paths` contains it — proof command `bun test --isolate --timeout=600000 ./.claude/skills/dev-build-emdash/test/export.test.ts`, size seconds (~16-20 s measured, not the suite-wide 30 minutes).
Red evidence:
- Missing behavior: `check red-plan-write-profile-missing: 1 implementation/check-red-plan-write-profile-missing-1795586537615-3718041.log` (registration assertion fails at base) and `check red-plan-export-missing: 1 implementation/check-red-plan-export-missing-1795586559931-3718591.log` (receipt list lacks the path).
- Condition trace (the byte-copy lane must include the module — an omitted list entry drops it from every conversion): case: the happy-path existence assertion. The red-on-missing run is exactly this violation's failure shape (write-profile wrote no module), and the throwaway green (`check green-plan-write-profile-throwaway: 0 implementation/check-green-plan-write-profile-throwaway-1795586504436-3709239.log`, 59/59) isolates the one-list-entry edit as the fix; a separate planted omission re-breaks the same state already proven red, so no distinct break run is needed.
- Condition trace (the receipt must list the path so launch commits it): case: the export e2e assertion plus the cheap computeWrittenPaths assertion. Same reasoning: red-on-missing is the omission's exact shape; the throwaway green (`check green-plan-export-throwaway: 0 implementation/check-green-plan-export-throwaway-1795586529125-3714316.log`, 161 expects) isolates the one-line list addition.
- Throwaway greens recorded above; write-profile/export/pattern-config all reverted to base before the test commit.

## Plan-pass verification records

Setup: `bun install --frozen-lockfile --backend=copyfile` in the worktree (fresh worktree, no node_modules) completed before the first run. Every deliberate-break edit was reverted and all product surfaces (`kit/emdash/cache-provider.ts`, `pattern-emdash-astro-config.mjs`, `write-profile.ts`, `export.ts`, fixture `src/emdash/cache-provider.ts`) restored to HEAD or removed before the test commit: `git status` at commit time showed only the four committed test files plus the new test file. Test commit `3a8122ff60` carries the `Test-Change` trailers for all four existing test-matched files. Sibling leaf `scheduled-sweep-purge` is in implement concurrently; disjoint files (its harnesses vs my new assertions), no coordination needed beyond the rebase at implement end.

## Implementation notes

- 2026-11-25 (slot B check.repair, F1): Brief criterion 3 requires the kit-built Worker to retain Workers Cache and the wrong provider name to turn the existing build check red. The same build command will materialize the shipped Astro config with fixture slot values so it exercises the name converters ship.

(Old-means replacements recorded here by the implementing seat, per lifecycle rules.)

## Restart boundaries

Not a slow-run leaf: every proof is seconds. Restart unit: one implement pass per wave; a resumed pass restarts at the first uncommitted checklist item in the current unit.
