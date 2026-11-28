# Implementation report: scheduled-sweep-purge

Mode: serial-solo (every plan wave holds one unit); A implemented the leaf itself, no workers, no sub-briefs.

Base: `b38129ce3edbee38da398a84131573ff691bedc3` (after refresh). Head: `db8f418572c65833126ca4a3ecd72370fce4cc05`.

## Branch refreshes

- Opening refresh: `6b79477e56` → `5145ea0a4c` base; test commit rebased `eeb9b0d199` → `fdc9a59d48` (no conflicts).
- Post-implementation refresh: `5145ea0a4c` → `b38129ce3e` base; branch rebased to test commit `1ce6aad673` + implementation commit `db8f418572` (no conflicts). Neither new upstream commit touched any leaf file (verified by diff, empty).

## Changed files and reasons

Implementation commit `db8f418572` (6 files):

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` — the leaf's core change: default export is `class KitWorker extends WorkerEntrypoint`; `fetch` behavior unchanged; `scheduled` awaits `ctx.exports.default.sweep(cron)` through the entrypoint loopback; `sweep` runs the pinned `createScheduledHandler()` unchanged behind a collecting `waitUntil` and settles after its promises. Doc block rewritten to the class contract.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts` — byte-identical fixture copy (verified with `diff`, empty), as conversion writes it byte-unchanged.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` — production render emits `["nodejs_compat", "enable_ctx_exports"]`.
- `.claude/skills/dev-build-astro/kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md` — docs describe the class entry and the sweep routing (the three files plan.md named).

Test commit `1ce6aad673` (unchanged since planning, rebased only): `worker-response.test.ts` Miniflare harness, `emdash-profile.test.ts` flag assertion, `csp-spine.test.ts` stage-6 shimmed bundle, `offer-hub-end.ts` bundling external. All carry `Test-Change:` trailers.

Lesson recorded (home write left uncommitted for the operator per the lesson rule): `learnings/LESSONS.md` line + `learnings/history/2026-11-25-miniflare-dispatchfetch-under-bun.md` — undici under bun ignores custom dispatchers, so `dispatchFetch` cannot carry hostnames in bun harnesses; use direct fetch with the `MF-Original-URL` header.

## Commands run and results (on the committed head unless noted)

| Proof | Command | Result | Log |
|---|---|---|---|
| Criteria 1+2 (sweep chain, settlement ordering, cron passthrough, fetch preservation) | `bun test --isolate --timeout=180000 ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | green, 11/11 pass | `implementation/check-impl2-worker-response-1795586152232-3329875.log` |
| Criterion 3 (real kit build accepts the class entry) | `bun test --isolate --timeout=600000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | green, 2/2 | `implementation/check-impl2-build-site-1795586193054-3650938.log` |
| Criterion 4 (flags) | `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` | green, 52/52 | `implementation/check-impl2-profile-1795586177766-3650851.log` |
| Blast radius: csp-spine stage 6 through the shimmed bundle | `bun test --isolate --timeout=900000 ./.claude/hooks/tests/csp-spine.test.ts` | green, 20/20 | `implementation/check-impl2-csp-spine-1795586194104-3652192.log` |
| Blast radius: end-offer boots the real class worker | `bun test --isolate --timeout=900000 ./.claude/skills/dev-build-emdash/test/end-offer.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts ./.claude/skills/dev-build-emdash/test/write-profile.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` | green, 140 tests total across the four files | `implementation/check-impl2-end-offer-convert-1795586361510-3652938.log` |
| Blast radius: deploy suite | `bun test --isolate --timeout=900000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | green, 467/467 | `implementation/check-impl2-deploy-core-1795586388336-3683016.log` |
| Configured checks | `akrogon verify` on committed head `db8f418572` | green | printed `verify leaf db8f418572c65833126ca4a3ecd72370fce4cc05: green` |

Wall times (all proofs are seconds-sized; none minutes/hours/unknown): worker-response ~1.2 s, build-site ~16 s, profile ~50 ms, csp-spine ~1 s (test-side; full file 20 tests ~950 ms), end-offer ~127 s, convert/write-profile/local-dev ~69 s combined earlier, deploy-core ~30 s, `akrogon verify` end-to-end ran in its own long session (the cheap suite, green).

Pre-rebase runs on the same code pre-refresh (`impl-*` logs) were green too; proofs were rerun on the rebased head per the retry rule because inputs changed with the refresh.

## Incidents

- `impl-convert-suites` (run-id 5cf0bde6) printed no `check` line: the bash tool timeout killed the pipeline mid-suite. Recovery per protocol: `implementation/cleared-5cf0bde6-6a17-46ce-8a29-7781862a7770.md` records discovery (capture pair read, unit absent, no stray processes, no outside resources in these offline suites) and cleanup; the rerun `impl-convert-suites2` was green and the final proofs above supersede it.

## Known limitations / unverified

- Production `enable_ctx_exports` is proven only as render output (criterion 4). No live deploy exists in this leaf's scope; pinned workerd already honors `ctx.exports` without the flag.
- Drill configs intentionally keep `["nodejs_compat"]` (sibling-leaf scope).
- `sweep`'s collector relies on the pinned `@emdash-cms/cloudflare@1.0.1` handler calling `waitUntil` synchronously exactly once — verified in the package source; a version bump must rerun the harness.
- No paid sessions, no credentials involved; `akrogon status` shows no `Missing:` lines.
