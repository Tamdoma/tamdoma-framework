# Review A: scheduled-sweep-purge

Base: `b38129ce3edbee38da398a84131573ff691bedc3`. Reviewed head: `db8f418572c65833126ca4a3ecd72370fce4cc05` (two commits: test harnesses `1ce6aad673`, implementation `db8f418572`).

## Verification evidence read

- Leaf verify receipt: `/home/ivan/.akrogon/verify-passes/c8e6f97d-f573-4db4-8b79-6323cce450ec/record.yaml` — scope leaf, phase implement, sha db8f418572, status 0. Matches the reviewed head.
- Criterion 1/2 green run on head: `implementation/check-impl2-worker-response-1795586152232-3329875.log` (11/11). Criterion 3: `check-impl2-build-site-1795586193054-3650938.log` (2/2). Criterion 4: `check-impl2-profile-1795586177766-3650851.log` (52/52). Blast radius: csp-spine 20/20, end-offer+convert+write-profile+local-dev 140/140, deploy-core 467/467 — all logs present, zero `(fail)` lines confirmed.
- Red evidence chain in plan.md verified spot-check: `check-red-plan-c1-direct-call-break-1795583556186-1724340.log` fails at exactly the realctx assertion; `check-red-plan-c1-ordering-break` never settles (15 s); `check-red-final-tests-commit-state` red on the test-only head. The deliberate-break coverage maps to each traced condition (no-RPC, direct call, ordering, cron passthrough, CSP stamp, unbundlable entry, missing flags).
- Report consistency spot-check: "140 tests across the four files" matches the log's `Ran 140 tests across 4 files`.

## Judgments

### Criteria against the diff — pass

- C1: the harness drives a real scheduled event through pinned Miniflare/workerd into the real fixture entry; `realctx` detection is robust because the RPC boundary cannot carry the real ExecutionContext, so any correct implementation must synthesize one; settlement ordering is proven by the parked-then-released hanging fetch, not by timing alone. The brief's exact deliberate break (direct call) turns it red with evidence. Pass.
- C2: every pre-conversion fetch assertion is preserved verbatim, now through real dispatch (`MF-Original-URL` rewrite — itself a documented mechanism). Both workers.dev and versioned-preview hosts retain coverage. Pass.
- C3: `emdash-build-site` green with the class entry; the unbundlable-entry break turns both cases red. Pass.
- C4: exact ordered-array assertion on the render output; red-on-missing and green recorded. Pass.

### Test-Change trailers

All five test-matched paths carry trailers (four in the test commit citing plan.md decisions/criteria, one in the implementation commit citing design D1 for the fixture copy). Rule satisfied.

### Docs

The three docs plan.md named are updated accurately; the worker doc block is correct; a grep for other `scheduled`/`createScheduledHandler`/`WorkerEntrypoint` mentions across `.claude` docs finds no stale claims. No documented behavior changed beyond what the diff implements.

### Harness adaptations

csp-spine stage 6 and offer-hub-end bundling changes are minimal mechanism adaptations with identical assertion content; the runtime contract shimmed (constructor ctx/env assignment) was verified against live workerd behavior at planning. Acceptable.

### Lesson claim

The dispatchFetch-under-bun lesson matches its cited evidence (I re-derived the mechanism independently in review: undici's `dispatcher` option is honored under node, ignored under bun). One active line plus history file, format correct, left uncommitted for the operator per the rule.

## Findings

### Fixes

None.

### Nits

- N1: type regression in the emitted `src/worker.ts`. Verified by compiling both revisions against the real pinned package types (`@emdash-cms/cloudflare@1.0.1` `worker.d.mts`, `@cloudflare/workers-types@5.20260930.2`, strict tsc): the pre-leaf entry compiles clean; the class entry emits two errors — TS2722 `Cannot invoke an object which is possibly 'undefined'` on the module-level `emdashFetch` guard not narrowing into class methods, and TS2345 `Request<unknown, CfProperties>` not assignable to the adapter's `Request<unknown, IncomingRequestCfProperties>` parameter. No consequence today: no step in the EmDash conversion, build (`buildEmdashProject`/`build-entry`), deploy or upgrade chain runs `astro check` or `tsc` over the project, the EmDash pattern package.json carries no `check` script, and the framework's own `tsconfig.skills.json` excludes `kit/**`; all bundlers transpile-only. Deferred because there is no realistic source producing the failure. Promoted to a Fix if: any kit/consumer gate (existing or added) runs `astro check`/`tsc` over a converted project, or IDE-level type errors in emitted consumer code are judged a defect in their own right.

## Verdict

nits
