# Worker sub-brief 1: purge-refusal-log check.fix repair — provider console shape + worker types resolution

## 1. Goal

Repair the two Handed-to-A findings from `review-B.md`/`review-A.md` in the leaf's kit cache provider, in both byte-identical copies. Plan decisions D1–D4 stand unchanged; this is a repair of the error emission shape and type resolution only, with no behavior change on any other path.

- R1: the refusal `console.error` must be a single-object structured call: `console.error({ message: "Cloudflare cache purge refused", tags, errors: result.errors })` instead of `console.error("Cloudflare cache purge refused", { tags, errors })`. Evidence: production Workers Logs indexes queryable fields only when the console call carries one object; extra arguments serialize into the message text (probed in a throwaway miniflare workerd during review; the platform doc developers.cloudflare.com/workers/observability/logs/workers-logs/ "Logging structured JSON objects" shows the same). The design locks "one console.error with `message`, `tags` and the result's `errors` as structured fields".
- R2: the module must not add TS2307 (cannot find module `cloudflare:workers`) when a converted project type-checks `src/emdash/cache-provider.ts` under its tsconfig. Resolve the Workers import in the converted project's existing type-check path. Chosen means: one leading triple-slash reference in the provider module itself, because `@cloudflare/workers-types` (shipped inside the project's pinned `wrangler` devDependency) declares `declare module "cloudflare:workers"` with a typed `cache: CacheContext` export at `/index.d.ts`:
  ```ts
  /// <reference types="@cloudflare/workers-types" />
  ```
  This needs no new dependency, no tsconfig edit, no generated files, and cannot conflict with a later `wrangler types` generation (it is a reference, not a declaration). If at implementation this reference does not resolve in the converted project layout, that is a mismatch — return it, do not substitute another means.

## 2. Numbered acceptance criteria

1. In BOTH `.claude/skills/dev-build-astro/kit/emdash/cache-provider.ts` and `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/cache-provider.ts` (byte-identical, verified before commit): the refusal log is exactly one `console.error` call whose single argument is an object literal carrying `message` (the string "Cloudflare cache purge refused"), `tags` (the collected array), and `errors` (the result's `errors` member); no second argument. One purge call per invalidation, no retry, rejection propagation, empty-tag skip, setHeaders reuse: all unchanged.
2. Both copies carry the triple-slash reference as the very first line (before the existing doc comment) so `cloudflare:workers` resolves for `astro check`/`tsc` in converted projects.
3. The corrected planned test `.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` passes 6/6 unchanged (you edit NO test file; the corrected assertion already expects the single-object shape).
4. Conversion wiring untouched: `write-profile.ts` byte-copy lane, `export.ts` receipt list, pattern config registration — no edits.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/cache-provider.ts` (the file you repair; the fixture copy must end byte-identical)
- `.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` (the corrected test you must satisfy; READ ONLY — never edit)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cache-purge/purge-refusal-log/review-A.md` and `review-B.md` (the findings; the `## 2026-11-25 check.repair` section of review-B.md is the handoff)
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

You own exactly these two paths:
- `.claude/skills/dev-build-astro/kit/emdash/cache-provider.ts`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/cache-provider.ts`

Note: the second path is a fixture copy inside a test tree. It is NOT a file the test-writing rules cover (it is a fixture input, not an assertion), and B's handoff explicitly directs changing it byte-identically with the kit file; your commit carries the `Test-Change:` trailer for it as stated in section 8.

Edit nothing else. Interfaces you rely on, unchanged: `stockFactory` from `@astrojs/cloudflare/cache/provider`, `collectInvalidationTags` from `astro/cache/provider-utils`, `cache.purge({ tags })` from the lazy `cloudflare:workers` import.

Worktree created at commit `f0d87007c4` (the lane HEAD). Chunks that must land first: none. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, including `cache-provider.test.ts` — the test correction already landed on the lane; if a planned test is wrong or red once your code is correct, return a mismatch with evidence instead. Exception: none; only a revised brief from A may authorize it.
- Do NOT edit `write-profile.ts`, `export.ts`, the pattern config, or docs — wiring is correct as reviewed. Reason: this repair is the two findings only. Exception: none.
- Do NOT retry the purge, do NOT throw on a refusal, do NOT change `setHeaders`, the empty-tag guard, the `success !== true` reading, or the lazy dynamic import (the lazy import is design-locked). Reason: locked design decisions and already-verified behavior. Exception: none.
- Do NOT use `git stash` in any form — every worktree shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft f0d87007c4` and make the unit's single returned commit.
- Do NOT add a dependency, a `.d.ts` file, a tsconfig edit, or generated types. Reason: the triple-slash reference covers the resolution with zero surface; anything more is scope widening. Exception: if the reference genuinely fails to resolve in the converted layout, that is a mismatch — return it with evidence.
- Do NOT run `akrogon verify` or any full suite — targeted tests only. Reason: A owns criterion proof and checks.

Restated: every exclusion above exists because the repair scope is exactly two findings and the proof/test machinery belongs to A; the only exception is a revised brief from A or a returned mismatch.

## 6. Ordered steps

1. Read the kit provider and the test. Apply to the kit file: (a) prepend `/// <reference types="@cloudflare/workers-types" />` as the first line; (b) replace the console.error line with the single-object form `console.error({ message: "Cloudflare cache purge refused", tags, errors: (result as { errors?: unknown }).errors });` — keep the existing cast pattern; note `tags` and `errors` are the object literal's keys directly. Also update the doc comment's one sentence describing the emission so it matches the single-object shape ("writes exactly one structured console.error — a single object carrying message, tags and the result's errors"). Acceptance criteria 1+2.
2. Copy the repaired file byte-for-byte over the fixture copy and verify byte-identity (diff must be empty). Acceptance criterion 1 (both copies).
3. Install deps in the worker worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree root.
4. Run the targeted test: `akrogon run-check --name fix-u1-provider -- bun test --isolate --timeout=60000 ./.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` — must pass 6/6. (Criterion 3.) Note: the test harness stages a fresh copy of the kit file itself, so it exercises your repair.
5. Run the conversion-writer regression targeted test: `akrogon run-check --name fix-u1-write-profile -- bun test --isolate --timeout=130000 ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` — must pass (59/59).
6. Focused type proof for R2: copy the write-profile test fixture `test/fixture` to a scratch dir under `$TMPDIR` (mirror what `write-profile.test.ts`'s happy path does — read the test around line 130 for the exact invocation), run the writer script on it with the same test env vars (`TEST_EMDASH_FOOTER_LABEL`, `TEST_EMDASH_SENDER_DOMAIN` — copy the exact values from the test file), drop the kit tsconfig content `{"extends": "astro/tsconfigs/base", "include": [".astro/types.d.ts", "**/*"], "exclude": ["dist"]}` into the converted project as `tsconfig.json`, ensure `.astro/types.d.ts` exists (run `bunx astro sync` or the fixture's build step if needed), then run `bunx astro check` in the converted project and capture full output via `akrogon run-check --name fix-u1-astro-check -- <cmd>`. Required outcome: NO diagnostic line naming `src/emdash/cache-provider.ts` (grep the kept log). Other pre-existing fixture diagnostics are tolerated and out of scope — record them as known limitations. If the exact conversion harness proves impractical to replicate, return a mismatch rather than inventing a different proof.
7. Commit once with a message like `fix(purge-refusal-log): single-object structured refusal log and worker types resolution` carrying BOTH trailers in the final trailer block:
   - `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/cache-provider.ts byte-identical fixture copy of the kit module, changed with it per plan D1 and the review-B handoff; no assertion changed`
   (one trailer; the kit file is not test-matched). If `git commit` or a later `akrogon` step names additional test-matched paths you touched, that is a mismatch — you should have touched only the two listed files.
8. Fill the report lines below and return.

Advisory size: 2 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name fix-u1-provider -- bun test --isolate --timeout=60000 ./.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts`
- `akrogon run-check --name fix-u1-write-profile -- bun test --isolate --timeout=130000 ./.claude/skills/dev-build-emdash/test/write-profile.test.ts`
- `akrogon run-check --name fix-u1-astro-check -- <the astro check invocation in the converted scratch project>`
Run nothing else. Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Done when: both files carry the repair byte-identically (diff empty, paste the diff command result), the provider test passes 6/6 with 12+ expects, write-profile passes, and the astro-check log shows no `src/emdash/cache-provider.ts` diagnostic. Paste the `check <label>: <exit> <path>` lines. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
