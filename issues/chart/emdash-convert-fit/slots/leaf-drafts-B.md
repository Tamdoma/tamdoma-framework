# Slot B: leaf draft review

Reviewed against `35ac65ec9`, 2026-10-16. Draft references are relative to the supplied `ecf-leaves/emdash-convert-fit` directory.

## convert-fit-check

### D1 — Calling the collector first inside main still writes a failure step record

Draft `design.md:47` moves the check before `resetStepRecords`, but `brief.md:15` requires that even step records remain unchanged on refusal. `scripts/write-profile.ts:664` wraps all of `main` in `recordStep`. Its catch path appends a failure record regardless of where main throws (`scripts/lib/step-record.ts:80`–`:85`, with the write at `:70`). Moving the check within main cannot meet criterion 1.

Change the architecture to run fit admission outside the recording wrapper, then enter the existing recorded conversion only on success. Keep the existing step recording for failures after admission. The before/after tree proof must cover a pre-existing step log as well as a project with none.

### D2 — Launch-preflight does not currently pass the proposed collector's inputs

Draft `design.md:45` requires an analytics path, and `:49` says launch-preflight already takes workspace and only needs the composition maps addition. Workspace is a route-doc input, but it is not a runner input. `scripts/launch-core.ts:53` defines `RunLaunchPreflightInput` with only projectRoot, registryPath, deployConfigPath and evidenceDir. The CLI invocation in `subroutines/launch/launch-preflight.md:44` passes neither workspace nor analytics. The forms path helper is also private and accepts a `PrepHandoff` (`dev-cf-workers-deploy/scripts/deploy-core.ts:340`), so it cannot simply be reused by importing it with the stated inputs.

Complete this leaf's input contract: carry workspace through the launch CLI and function, and either supply analytics to both call sites or remove it from the collector's required interface if the selected checks do not use it. Extract the forms-path calculation with explicit arguments for reuse. Record those surfaces here rather than leaving dependent leaves to discover missing admission inputs.

## convert-route-families

### D3 — The missing-template rule contradicts the accepted SSR case

Draft `brief.md:16` requires an untemplated SSR shop to convert unchanged. But `brief.md:8`, criterion 3 at `:18`, and the copied rule in `design.md:14` say any `[slug]` family without a template is a finding. The architecture at `design.md:35` does not state which rule takes precedence.

Specify the intended precedence explicitly: untemplated SSR families are kept, templated SSR families are findings, and the missing-template finding applies to otherwise convertible static families. This resolves the draft's internal contradiction without changing the chosen derived classification. The relevant current selection sites are `scripts/write-profile.ts:526`–`:534` and `scripts/build-seed.ts:294`–`:304`. The two acceptance cases must be distinct fixtures.

## project-block-rows

No disagreements.

## emdash-header-parity

### D4 — The generated canonical-host file has no export inventory owner

Draft `design.md:35` adds a JSON file imported by the generated Worker, but the owned surfaces omit export. `scripts/export.ts:128` builds `written_paths` from an explicit list, including existing header and CSP JSON at `:148`–`:149`. It does not discover arbitrary `src/emdash/*.json`. The receipt consumes that list at `:248`.

Add the chosen host file to this leaf's export inventory update and proof. Otherwise conversion creates a required Worker input which its written-files receipt omits. This belongs to header parity, not the route-family leaf's separate export classification work.

### D5 — The named Worker test cannot prove the middleware cache criterion

Draft `brief.md:20` requires the real media and 404 cache behavior to remain. `design.md:28` names only the Worker response test with a stubbed adapter. In `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts:38`–`:43`, that adapter returns a Response directly. It never executes the middleware. Giving the stub the expected cache header only proves that the wrapper preserves it, already covered by criterion 6.

Name the existing real-middleware proof as well: `dev-build-astro/test/emdash-kit/cache-response.test.ts:28` bundles the actual middleware and its test at `:47` exercises the 404 rule. Media coverage exists in `test/emdash-kit/e2e.spec.ts:303` and `:327`. Reuse those boundaries, or extend the existing real-middleware case for media, to prove criterion 5. No new test runner is needed.

### D6 — The admin criterion needs the explicit CSP exception

Draft `brief.md:19` says an admin response keeps the security header values EmDash set. That includes CSP as written. Yet `brief.md:7`, the binding at `design.md:14`, the implementation order at `:36` and the acknowledged limit at `:46` retain the unconditional compiled CSP replacement. The current Worker performs that replacement at `dev-build-astro/kit/emdash/pattern-emdash-worker.ts:48`.

Narrow criterion 4 to the baseline/analytics header merge: no such headers are added or replaced on EmDash-owned paths, while compiled CSP remains authoritative and noncanonical noindex still applies. Give the admin test a distinct upstream CSP and assert the compiled value. This makes the criterion match the locked behavior rather than silently reopening admin CSP policy.
