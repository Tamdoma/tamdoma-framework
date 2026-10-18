# Review A: launch-inputs

Base `b0e66cb65484284141f937d25f3049ae276601b4`, reviewed head `1f42430d5660d1aefcf1ca419d5e10d33cfe6cbb` (test commit `9e82a1786` + fix commit `1f42430d5`). Diff: 6 files, +225/−73.

## Judgment

The diff matches the locked design and plan exactly:

- D1/D2 (criterion 1, 2): `buildEmdashProject` spawns with `{ ...process.env, ...envOverrides }`, `runEmdashBringUp` passes `{ SITE: emdash.site_url }` so an inherited `SITE` is overridden. Verified `emdash.site_url` is resolved before use and unchanged by `persistEmdashResources` (only `resources` subfield written). `EMDASH_BUILD_FAILED` keeps `redact(stderr || stdout)` and gains `require_is_not_defined` context. Bun's `undefined`-drops-env-key semantics verified live in this pass.
- D3/D4/D5 (criterion 3): prep handoff + `deps.runPrep` + prep launch.json write, `parseConversionReceipt` (byte-identical guards), `assertImportPackageExists`, `listHeadFiles` all precede `openGate`; `commitExactFiles` stays post-proof; prove guards unchanged; no launch.json key removed or renamed. `workerTag`/`adminEmail`/`plan` are local reads; `runEmdashPreflight` and `listWorkerScripts` are external reads, not mutations — consistent with the design's "deterministic checks before the first external mutation."
- Criterion 4: main sequence test asserts `runEmdashPreflight, runPrep, openGate, proveGate, commitExactFiles, runBringUp, claimSetup, runSiteImport, closeGate` and the same sorted `launch.json` key set; green.
- Receipt parse moved verbatim; `assertImportPackageExists` reuses import.ts's check (design's "reused, not copied").
- Docs: no doc names the launch call order or local-build env (grep over dev-build-emdash SKILL.md, subroutines/launch/*, kit/*, dev-cf-workers-deploy SKILL.md/quickref). No doc update required; plan's "none affected" confirmed.

## Verification evidence

- `check launch-sequence: 0 implementation/check-launch-sequence-1792288563504-1254237.log` — 33/33 green, all pre-gate cases and the ordering assertion.
- `check site-env: 0 implementation/check-site-env-1792288566247-1257049.log` — `env.SITE` pinned to `https://fixture-site.tamdoma.workers.dev` under a wrong inherited SITE.
- `check kit-build: 0 implementation/check-kit-build-1792288912421-1526884.log` — real kit build green with SITE injected; deliberate break halts `EMDASH_BUILD_FAILED` with `require is not defined`; `createRequire` check proves `site-url.cjs`'s `SITE_URL_MISSING` contract.
- `check cheap: 0 implementation/check-cheap-1792288963224-1544509.log`, `verify leaf 1f42430d5: green`.

The criterion-2 deliberate-break expectation (`SITE_URL_MISSING`) was corrected in plan.md Implementation notes: vite's module-runner inlines relative `.cjs` as ESM so `build-origin.cjs`'s `require` crashes before `site-url.cjs` can throw — reproduced under bun and node, and the correction records the real observable while proving the `SITE_URL_MISSING` contract via `createRequire`. The kit `.cjs` files are sibling-owned byte-pinned templates; not touching them is correct scope. The test asserts the criterion's recorded-`require`-observable rather than silently keeping a false literal, which I accept: the defect is reproduced and evidenced, and the note is honest.

## Nits

- N1: `EmdashSpawnCall.env` is typed non-optional `Record<string, string | undefined>` though array-form spawns leave it `undefined`. Guarded by `?.` at both use sites; no runtime consequence today.
- N2: `assertImportPackageExists` throws `import.ts`'s own `CodedError` class, which `instanceof launch-core.CodedError` misses (the CLI's generic-error path prints it with stack). Pre-existing shape — `runSiteImport` always threw the same foreign class into runLaunch — so this changes no behavior, but two parallel `CodedError` classes now reach the boundary.
- N3: `requireIsNotDefined` is computed over stderr+stdout yet surfaced only in the halt context; a green build's flag is unobservable (the test asserts `greenResult.stderr` directly). Meets the criterion's record requirement; the flag simply does nothing on success.

No Fixes. All four done-criteria have proof on the reviewed head.

## Verdict

nits
