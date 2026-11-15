# Review A — skill-type-fixes

Base: `10d79e7a7524eb6fbaf7c683a5469a09fb1cd271`
Reviewed head: `5ea2048d4a2170ef7393c92f84f90259ecc8f613` (6 unit commits over base)
Evidence: `check skills-typecheck: 0` (tsc exits 0 on reviewed head), `check c2-membership: 0` (intake=2, kit=0, tests=0), `check c3-babel-types: 0` (types pkg in package.json + bun.lock, one `@babel/types` copy, no `declare module`), `check c4-banned-scan: 0` (no `@ts-*`, `as unknown as`, `any`, `x!.` in the diff; extended `!` scan also empty), `akrogon verify` green on `5ea2048d4a`.

## Findings

None. No Fixes, no Nits.

## Verification notes

- C1 (criterion 1): tsc --noEmit -p tsconfig.skills.json exits 0 on the reviewed head. Proof current: run after the last commit.
- C2: listFilesOnly counts verified independently — the two named intake files are in the program; zero `dev-build-astro/kit/**/pattern-*`; zero `*.test.ts`. Settled config shape matches plan D1 exactly (lib/module/moduleResolution/isolatedModules/allowJs/allowImportingTsExtensions/types:["bun"], include, all five excludes).
- C3: `@types/babel__traverse` present in package.json and bun.lock; `bun pm ls @babel/types` resolves to one copy; `BabelNode`/`BabelPath`/`declare module` gone from verify-secret-env-index-shared.ts; the file compiles inside the green C1 run.
- C4: independent diff scans for banned constructs (both `@ts-*`/`as unknown as`/`any` forms and `!` assertion positions on added lines) returned empty.
- D4 mechanism verified by reading the diff: `fail`, `halt`, `refuse` are function declarations; calls remain `return`-typed inside `try`/`catch` so catch behavior is identical.
- D5 + deviation: `SetupHaltContext` admits `undefined` and `string[]`. Confirmed `custom_domains: smoke.custom_domains` (a `string[]`) is a pre-existing runtime call at setup-core.ts:565 — the widen records real usage, not a guess. Emitted JSON unchanged.
- D15: `SitePackageViolation` constructor is `(rule, detail)`; new call supplies both; consumer prints `violation.rule + ': ' + violation.detail` — output byte-identical to the old literal.
- D17: `"reason" in calibration` selects exactly the `{verdict:"not-run"; reason}` member of the union at score-diffusion-curve.ts:105-106; `"pass"`→pass / `"fail"`→calibrated-fail mapping preserved.
- D18: `writePriorList`/`recordPriorUpload` return `PriorMeta` including `status`; removing the dead `"ok"` literal changes no emitted key.
- D19/deviation: `moduleValue as IntegrationModule` — same validated object, plain `as` cast; `isRecord` replacing the inline commands check is runtime-equivalent (both reject null/array/non-object; commands is then narrowed to `Record<string, unknown>` for both validate calls).
- D10: `dilutor_count_range` cast sits on the `readSatelliteConfig` result — schema-validated before access; documented boundary cast.
- AREA.md check: `.claude/skills/AREA.md` is the only area file covering diff paths; every listed path exists. `spec` and `specs/<site>.yaml` entries are placeholder references for operator site specs, predating this leaf — no realistic source, no consequence today.
- Documented behavior: no observable behavior changed per report's delta section; verified the three named deltas directly in the diff (D15, D16, D5 widen). One line: no documented behavior changed.

## Verdict

ready
