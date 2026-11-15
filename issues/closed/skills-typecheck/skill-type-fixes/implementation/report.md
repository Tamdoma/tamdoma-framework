# Implementation report: skill-type-fixes

Base: `10d79e7a7524eb6fbaf7c683a5469a09fb1cd271` (AKROGON_BASE, unchanged at both refreshes).
Head: `5ea2048d4a` (6 unit commits cherry-picked from detached worker worktrees).
Refreshes: opening and closing fetches rebased onto `origin/main`; branch already at base both times — no moves.

## Changed files and reasons

| Commit | Files | Decision |
|---|---|---|
| `bdbf0ad8d2` U1 | `tsconfig.skills.json` (D1 settled shape), `package.json` + `bun.lock` (`@types/babel__traverse` + deduped `@babel/types`@7.29.14, D2), `verify-secret-env-index-shared.ts` (D3: drop `BabelNode`/`BabelPath`, `: BabelPath`, redundant `?? ""`/`as string`) | criteria 1–3 |
| `7154bf4964` U2 | `setup-halt-codes.ts` (D4 `halt` → `function`; D5 context type → `…\|undefined\|string[]`) | criterion 1 |
| `3ecdaf51a5` U3 | `batch-lane.ts` (D4 `fail`, D6 generic `parseJsonFile<GateHandoffLike>`), `inject-context.ts`, `inject-schema-facts.ts` (D4), `check-site-design.ts` (D15 `new SitePackageViolation`) | criterion 1 |
| `8a6761fc1d` U4 | `network-plan.ts` (D7 casts, D8 `refuse` → `function`), `dilutor-opener.ts` (D10 `SwapContext.config` intersection + boundary cast), `predeploy-dilutor-swap.ts` (D9 `UpdateCycle[]` cast), `regenerate-fixture.ts` (D16 `chrome`/`chrome_plan`/`design` keys) | criterion 1 |
| `0a150469d2` U5 | `write-profile.ts` (D11 `type HTMLElement` import + drop redundant cast), `add-offer.ts` (D12 `Omit<…,"deployEvidenceDir">`), `extract-template-family.ts` (D13 `image`/`variant`), `verify-variant-parity.ts` (D14 annotated spread union) | criterion 1 |
| `5ea2048d4a` U6 | `score-diffusion-curve.ts` (D17 `"reason" in calibration` reorder), `record-prior-list.ts` + `record-prior-upload.ts` (D18 dead `status:"ok"` removal), `integrations/_internal/registry.ts` (D19 `isRecord` guards + `moduleValue as IntegrationModule`) | criterion 1 |

`setup-core.ts` and `cf-setup.ts` needed zero edits — all 31 errors cleared by the D4/D5 root fix, as planned.

## Deviations from plan/brief (both judgment calls, recorded for B)

- **U2**: context widen is `| undefined | string[]`, not just `| undefined`. After D4 narrowed the guards, `custom_domains: smoke.custom_domains` (a `string[]`) surfaced at setup-core.ts:565 — the runtime already passed it, so the declared type was corrected to match real usage. Same faithfulness argument as D5's `| undefined`.
- **U6**: `return moduleRecord as IntegrationModule` is impossible after `isRecord` narrowing (`Record → IntegrationModule` is not a permitted cast under strict; probe-verified). Changed to `return moduleValue as IntegrationModule` — same plain `as` boundary cast on the same validated object. Parent-approved O1 during the worker pass.
- plan.md count note: brief-6's baseline said 7 errors for U6 files; true count was 6 (score-diffusion 1 + record-prior-list 1 + record-prior-upload 1 + registry 3). Brief totals elsewhere matched.

## Proof results (done-criteria)

All run on committed head `5ea2048d4a`:

- C1 `tsc --noEmit -p tsconfig.skills.json` → `check skills-typecheck: 0` (implementation/check-skills-typecheck-1794651633941-2775905.log). Exit 0, zero errors.
- C2 membership → `check c2-membership: 0` (…-2777595.log): `intake=2 kit=0 tests=0` — both named intake files listed, zero `dev-build-astro/kit/**/pattern-*`, zero `*.test.ts`.
- C3 babel types → `check c3-babel-types: 0` (…-2777905.log): `@types/babel__traverse` present in `package.json` and `bun.lock`; no `declare module` in verify-secret-env-index-shared.ts; the file type-checks inside C1's green run. `bun pm ls @babel/types` → one copy (7.29.14).
- C4 banned constructs → `check c4-banned-scan: 0` (…-2777968.log): diff scan over `*.ts` for `@ts-ignore|@ts-expect-error|@ts-nocheck|as unknown as|: any|<any>|as any|x!.` → no hits. A second manual scan for `!` before `;,.,),]` over added lines → no hits.
- `akrogon verify` → `verify leaf 5ea2048d4a...: green` (single foreground run, ≈1–2 min observed; receipt written by the command).

## Commands run (run-check log paths under implementation/)

Planning-kept (violation evidence): `check skills-program-baseline: 2` (76 errors), `check c2-tests-excluded-case: 0` (46 test files when exclude dropped), `check c2-kit-excluded-case: 0` (5 kit pattern files when exclude dropped), `check c3-babel-annotation-red: 0` (TS2322:119 with types installed and annotation kept).

Unit checks (worker-kept): `check u1-verify: 1` (grep found zero verify-secret-env errors — required outcome), `check u2-verify: 0`, `check u3-verify: 0`, `check u4-verify: 0`, `check u5-verify: 0`, `check u6-verify: 0` — all empty-grep passes on the scratch program.

## Runtime-behavior deltas

- D15: `check-site-design.ts` pushes a `SitePackageViolation` (Error) instead of a `{rule,detail}` literal — `.rule`/`.detail` reads identical; no instanceof consumer on that path.
- D16: fixture build-record `input_hashes` gains three `""` keys — schema-legal, matches the file's own absent-input convention.
- D5(+U2 widen): `SetupHalt.context` type admits `undefined`/`string[]` — same emitted JSON as today.
- Everything else is type-space only. No new tests written (standing design: checker is the proof; no new branch/refusal/default added).

## Open-for-plan answer carried through

setup-core: every flagged `smoke`/`provision`/`account`/`deploy_handoff_path`/`deploy_action` value is covered by an existing `halt` guard — D4 restores their narrowing; only the `halt` context type needed widening (D5 + U2's `string[]`), no new checks or throws.

## Known limitations / unverified criteria

- None unverified. All four done-criteria proven green on the committed head above.
- `bun.lock` carries the `@babel/types` dedupe (7.29.14) — a lockfile-wide change limited to babel helpers/types copies; recorded in U1's commit.
- `skills:typecheck` still checks its file list (config unwired by design); the switch leaf consumes the green program.
