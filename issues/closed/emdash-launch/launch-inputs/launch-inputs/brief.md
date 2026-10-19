# Brief: launch-inputs

## What
- `runEmdashBringUp` passes `emdash.site_url` into `buildEmdashProject` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2805`), which runs the local build with `SITE` set to it, overriding any inherited SITE, and keeps the build's own error output (A,B F2).
- `runLaunch` runs prep (`deps.runPrep`, with its local config and evidence writes), the conversion-receipt and package-path checks, and the import's existing package-existence check (`dev-build-emdash/scripts/import.ts:195`) before it opens the Access gate. `commitExactFiles` and every external mutation keep their order after the gate proof. The checks are reused, not copied. A refusal there leaves no Access app, token or gate record (A,B F1, F4).

## Why
The local build spawns with no SITE (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2670-2681`), while the remote build gets SITE through trigger variables (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2712-2725`), so every first launch failed with EMDASH_BUILD_FAILED (#234). Prep and the receipt checks need nothing from the gate (the prep handoff uses only config and the admin email, `.claude/skills/dev-build-emdash/scripts/launch-core.ts:576-605`), yet they run after `openGate` (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:519` vs `:608-635`). A bad input therefore leaves an Access app and service token open and feeds the recovery trap in #235.

## Done-criteria
1. The local EmDash build child receives `SITE` equal to `emdash.site_url` even when the parent env holds a different SITE. A failing build halts EMDASH_BUILD_FAILED with the build's stderr.
2. The kit test site (`dev-build-astro/test/emdash-kit/site`) builds with its pinned dependencies through `buildEmdashProject`'s real spawn and a valid configured site URL. Deliberate break: with the SITE injection removed, in an isolated copy with SITE and CF_PAGES_URL absent and no env file copied or loaded, the same build fails with `SITE_URL_MISSING`. Both runs record whether `require is not defined` appears. (B F3)
3. A launch whose prep refuses (for example a workers.dev host mismatch), whose conversion receipt is invalid, or whose valid receipt names a package that does not exist halts before `openGate` is called: no gate record, no Access call, no `launch.json` gate entry. (B F4)
4. A valid launch still calls prep, gate, commit, bring-up, claim, import and close, with prep and the input checks now before the gate and the commit still after the gate proof, and `launch.json` holds the same keys.
