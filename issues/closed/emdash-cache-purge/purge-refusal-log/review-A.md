---
prompt: 'check-issue purge-refusal-log slot=A phase=check.review leaf=/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cache-purge/purge-refusal-log'
date: 2026-11-25
slot: A
pass: initial-review
result: fix
classification: amend
base: 8d1ac01d7b4fefc3724cad968c3bd7a3fe5623b5
head: 7e48a0c05a1ee90eae89942a3d00399d3e772333
env_required: []
live_visibility: compile-time
---

# Review: purge-refusal-log

## Shared-context contract

Followed: brief, design, plan (incl. implementation notes), implementation report read before the diff; every cited evidence log in `implementation/` re-read in full; every diff file read line by line, not just plan-named ones; the harnesses read for true coverage. One probe was run beyond the leaf's own evidence: a throwaway miniflare worker to observe what workerd emits for the implemented console.error shape (offline, no outside calls).

## Verdict: Fix (classification: amend)

The implementation diverges from the design's locked error shape in a way that defeats the leaf's purpose at the one place it matters: querying the refusal in production Workers Logs.

## The defect

**`cache-provider.ts` line 40 (kit copy, and the byte-identical fixture copy):**

```ts
console.error("Cloudflare cache purge refused", { tags, errors: ... });
```

The design locks: "writes **one** `console.error` with `message`, `tags` and the result's `errors` as structured fields". Brief criterion 1: "exactly one structured error naming the purged tags and the result's errors". Charting answers Q1/Q2: capture "the purged tags" and "the entire result errors array" as "queryable failure records".

Cloudflare's production Workers Logs indexes structured fields only when the console call carries a **single object**: the platform documentation's own comparison table shows `console.log({user_id: 123})` producing the queryable event `{user_id: 123}` while `console.log("user_id: " + 123)` produces only `{message: "user_id: 123"}` requiring text matching (developers.cloudflare.com/workers/observability/logs/workers-logs/, "Logging structured JSON objects"). I confirmed what the two-argument form emits with a throwaway miniflare worker (workerd, compatibility 2026-09-01, `/tmp/structprobe/probe5.mjs`): the object argument is serialized into the message text —

```json
{
  "level": "error",
  "message": "Cloudflare cache purge refused { tags: [ 'a', 'b' ], errors: [ { code: 1134 } ] }"
}
```

— one flat string, no `tags` or `errors` fields. The designed structured fields never materialize; the refusal log is greppable text, not queryable fields. The leaf exists because an editor had "no way to tell" purges were being refused; the implemented shape still forces text scraping instead of the fielded record the design chose. The fix is the single-object form the design's wording describes:

```ts
console.error({ message: "Cloudflare cache purge refused", tags, errors: result.errors });
```

**Repair scope** (small and direct): the one console.error line in `kit/emdash/cache-provider.ts` and the byte-identical fixture copy; the two cache-provider.test.ts assertions that read the error shape (`expect(errorCalls[0].first).toBe("Cloudflare cache purge refused")` / the `second` deep-equal, and the design-accurate replacement), including the `ConsoleErrorRecord` type. No other surface changes: the pattern config, write-profile lane, receipt list, docs and build tests stand as-is. Docs do not contradict the new shape (README line says "one structured console.error with the purged tags and the result's errors" — still accurate).

**Not** implement-visible: the implementation plan and report reasonably treat the two-argument form as "structured logging" (the conventional meaning), and nothing in the repo or pinned packages documents how production Workers Logs indexes console arguments. That is why this is `amend`, not `retrofit`. No human verification needed beyond the structural test correction: the platform behavior is documented fact, not opinion.

## Everything else checked clean

1. **Provider mechanics.** The wrapper constructs `stockFactory(config)` passing the factory config through unmodified (config object identity asserted in the build test), returns `name: "cloudflare"`, reuses `stock.setHeaders` by reference (identity asserted — and since the stock's `setHeaders` reads the module-level `versionId` that the lazy-mock-free path shares, the runtime behavior is genuinely the stock's), collects tags through `collectInvalidationTags` (no copied logic; the `astro-path:<path>` derivation proven by test 6), and skips the purge entirely on an empty tag set. Exactly one `cache.purge` call per invalidation; rejections propagate object-identical with zero console output (test asserts the same object instance). No retry, no throw-on-refusal — both plan-rerun deliberate breaks confirm coverage.
2. **The refusal-reading latitude.** Plan D4 reads `success !== true` where the design text says `success: false`. Not a defect: the locked lines mandate logging on `success: false` and never throwing/retrying — both hold. The wider guard only adds logging for drifted-but-non-successful resolutions, which serves criterion 1's no-silent-staleness purpose, and the choice is recorded in plan D4 with reasoning. Locked design behavior is not contradicted anywhere.
3. **Registration.** `pattern-emdash-astro-config.mjs` registers `{ name: 'cloudflare', entrypoint: './src/emdash/cache-provider.ts' }` and drops the `cacheCloudflare` import; write-profile.test asserts absence of the import. `cache.enabled: true` proven in the real `astro build` output `dist/server/wrangler.json` by emdash-build-site.test.ts, with the wrong-name deliberate break proving the assertion red. The entrypoint name exactly matches what the adapter checks (`config.cache.provider.name === "cloudflare"`).
4. **Conversion.** `cache-provider.ts` joins write-profile.ts's byte-copy lane (alphabetical position, matches the fixture lane pattern); `computeWrittenPaths` lists it in sorted position consistent with its neighbors; export test proves the real receipt. Fixture copy byte-identity verified live at review (`diff` empty). Kit import specifiers (`astro`, `astro/cache/provider-utils`) are stable across the fixture's clean install — no unstable-package pinning needed, matching plan D3.
5. **Type imports.** `CacheProvider`, `CacheProviderFactory`, `InvalidateOptions` confirmed exported from the `astro` package root (`dist/types/public/index.d.ts` line 14 of astro@7.3.3) — the type-only imports are real, not decoration.
6. **Docs.** README gains the `emdash/cache-provider.ts` section (purpose/usage/when-to-use, accurate); quickref line updated; runtime guide line gains the refusal-log clause; the pattern config header comment updated. No stale `cacheCloudflare` references anywhere (grep clean across the repo at head). `.claude/skills/AREA.md` is the only AREA.md and mentions neither — no AREA.md updates owed.
7. **Red evidence and rerun triggers.** Every deliberate break named in the plan was run and logged at the plan pass with the expected failures (wrong provider name, swallowed refusal, wrong error fields, retried purge, removed empty-tag guard, swallowed rejection, partial setHeaders — log contents verified). Rerun triggers are honest. Criterion 4's "deliberate break" is red-on-missing evidence (the lane omits the file / the registration stays on cacheCloudflare): acceptable for additive mechanical wiring, since the demonstrated failure mode is exactly what the lane's omission produces in production.
8. **Verify receipt.** `akrogon verify` green on `d4d12ef81b`; the implementation head `7e48a0c05a` is the empty citation-only commit carrying the required Test-Change trailer, tree-identical (confirmed `git diff d4d12ef81b..HEAD` empty), and akrogon's verify reuse keys on tree IDs (`verify.ts` `treeOf`) — the receipt covers the head. All implementation check logs end rc 0 with output preserved under `implementation/`.
9. **Test quality.** Assertions use exact reference inputs (byte-copy of the kit file, never the fixture copy); REFUSAL is the committed P4 recording verbatim; purge input equality asserted element-exact; console.error counts asserted including zero-call negative cases. No fallbacks, no shallow assertions, no tautologies. The stock provider's returned `name` is asserted in the loadFactory shape-check indirectly and the provider name explicitly in test 1. Harness cleanup mirrors cache-response.test.ts precedent (afterAll dispose with 300s budget).
10. **Report accuracy.** One cosmetic mismatch: the report says "No Test-Change trailers owed: … the fixture copy is a new file" — the phase move in fact required the citation and the implementer correctly added it via the empty trailer commit `7e48a0c05a`. The report predates that move; tree-identical, so no proof is invalidated. Nit, not a defect.
11. **Scope.** No unrelated edits in the diff (13 files, all named in plan U1/U2). No abstractions beyond the module. No mutation of upstream behavior: non-refusal paths are byte-for-byte the stock semantics.
12. **In-scope judge check.** No Model tier applicable — implementation is serial-solo mechanical work, correctly; no divergent-reading arbitration needed; the D4 latitude was plan-recorded.

## Nits (not blocking)

- The `errors` field is `undefined` when a malformed refusal carries no `errors` key; structured JSON drops undefined fields, so the log then carries only `message`/`tags` — acceptable, matches "the result's errors" literally, and the design says malformed results may produce nothing queryable anyway.
- Nothing pins the fixture copy's byte-identity to the kit file mechanically at test time (the byte-copy lane is asserted on the converted output in write-profile.test, which covers the user-facing path; fixture drift would only degrade fixture fidelity). Consistent with every other `src/emdash` file in the lane; no action.

## Verdict

**Fix (amend).** One repair: the single-object console.error shape in both byte-identical copies plus the two test assertions encoding the old shape. Everything else — criteria 2, 3, 4, conversion wiring, docs, evidence — passes review as implemented.
