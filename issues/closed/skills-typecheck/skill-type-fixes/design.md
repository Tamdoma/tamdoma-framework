# Design: skill-type-fixes

## Binding decisions, verbatim

### scope (issues/chart/skills-typecheck/forks/scope.md Taken)

Operator answer 2026-11-14T08:38:23Z, door t3k, verbatim: "D3 yes", to the N4 late item for skills-typecheck, whose text reads: "Test files, `fixtures/` and the dev-build-astro `kit/` pattern files that only compile inside a client site stay out by one stated rule in that config."

- Q1: tests are out of this chart's check. Foreclosed: `strict: false` test inclusion and per-project classification.
- Q2: fixtures and the dev-build-astro `kit/` pattern files are excluded by one stated path rule in `tsconfig.skills.json`. Foreclosed: ambient stubs (they drift) and a fixture site project.

### backlog-and-leaves Q1 (forks/backlog-and-leaves.md Findings)

Operator answer 2026-11-14T08:38:23Z, door t3k, verbatim: "D3 yes", to the N4 late item whose text reads: "The about 91 real type errors in 27 scripts today (batch-lane.ts, inject-context.ts and setup-core.ts among them) are fixed before the switch, with no exclusion list." Foreclosed: a shrink-only exclusion list (`exclude` cannot keep an imported file out) and `// @ts-nocheck`. (The count is 75 real errors in 18 files under the settled config on 2026-11-14, after the flags in check-shape Q4 removed the import-flag classes.)

### check-shape (forks/check-shape.md Taken, A's pick under full autopilot, not operator words)

- Q1: `lib: ["ES2023", "DOM", "DOM.Iterable"]`, `types: ["bun"]`; `isolatedModules` and `forceConsistentCasingInFileNames` stay; no `resolveJsonModule` (bundler resolution sets it). Reason: browser-callback scripts need DOM, Bun runs ES2023, `types` removes TS2688 and pins TypeScript 6's default. Rejected: `lib: ["ES2023"]` alone (false DOM errors), no `lib` (ES2023 methods fail later), ESNext (diverges from hooks on shared files), `DOM.AsyncIterable` (no job today). Dissent: D would drop the casing flag as a restated default.
- Q2: `exclude`: `node_modules` (existing line), `.claude/**/*.test.ts`, `.claude/**/test/**`, `.claude/**/tests/**`, `.claude/**/fixtures/**`, `.claude/skills/dev-build-astro/kit/**`. `*.spec.ts` and `*.playwright.ts` are not named. Reason: the operator's tests/fixtures/client-kit rule as folder globs; the dev-build-astro kit is client-site code compiled in client repos against their own Astro and EmDash versions, and the kit libraries framework scripts import stay checked by import. Rejected: `pattern-*.ts` only; naming `*.spec.ts`; all `kit/` folders. Dissent: B,D hold `pattern-*.ts`; D holds no `tests/` glob and no `node_modules` line.
- Q3: `.claude/shared/**/*.ts` stays in `include`. `build-slice-technical-pack.ts` leaves type checking under the operator's fixtures-out rule. Rejected: a named include line; `tsconfig.hooks-tests-fixtures.json`. Dissent: C holds the named line.
- Q4: `allowJs: true` (no `checkJs`), `allowImportingTsExtensions: true`, devDependency `@types/babel__traverse`. Reason: 15 of 16 import errors go with no file edits, 9 import-reached JS files enter, no time cost; JS internals stay unchecked as today. Rejected: `.d.ts` sidecars, editing the 7 imports, converting JS, an ambient `declare module`, `checkJs`. Binding: the fix leaf runs the config after installing the package (shape unmeasured).
- Q5: `ahrefs:typecheck` and `tsconfig.ahrefs.json` are deleted in the switching leaf. Excluded here: leaf skills-typecheck-switch owns it.

### backlog-and-leaves Q2 (forks/backlog-and-leaves.md Taken, A's pick under full autopilot)

Two leaves. This leaf, `skill-type-fixes`: the real errors at their source (75 in 18 files plus whatever the `@types/babel__traverse` install surfaces, `integrations/_internal/registry.ts` included), `tsconfig.skills.json` rewritten to check-shape Taken (unwired), the devDependency; proof `tsc --noEmit -p tsconfig.skills.json` exits 0 at its base. Leaf 2 `skills-typecheck-switch`, blocked-by this leaf: the wiring, deletions and lesson retirement. Rejected: one leaf; six leaves. No blocked-by on emdash-routes (different regions of write-profile.ts). Binding: an undefined the compiler flags is first traced to its caller, parser or existing refusal; no new throw or fallback without a named behavior change and its proof. No AREA.md note: the `exclude` block is the one record.

### Signposts (forks/signposts.md Taken, the session's)

1a (remove a failure class; fewer parts wins), 3a (replace a duplicated part with one simpler part), 4a (every change to what blocks is the operator's). This leaf changes nothing that blocks.

## Standing design

Installed path: /home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/chart-issues/assets/standing-design.md (linked from /home/ivan/.claude/skills/chart-issues/assets/standing-design.md).

Interpretation for this leaf: the type checker is the proof of criteria 1 to 3, and the destination's existing tests are the proof that behavior stayed put; no new test is written for a type-only correction. A fix that changes runtime behavior (a new branch, refusal or default) is a bug fix in the owning code and shows its existing owning test, or one new red-first test in that skill's own tests, failing before and passing after. No mocks of outside services, no vanity tests, no machinery.

## Leaf architecture

Owned surfaces:
- `tsconfig.skills.json`, exactly:

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "allowJs": true,
    "allowImportingTsExtensions": true,
    "types": ["bun"]
  },
  "include": [
    ".claude/skills/**/*.ts",
    ".claude/shared/**/*.ts"
  ],
  "exclude": [
    "node_modules",
    ".claude/**/*.test.ts",
    ".claude/**/test/**",
    ".claude/**/tests/**",
    ".claude/**/fixtures/**",
    ".claude/skills/dev-build-astro/kit/**"
  ]
}
```

- `package.json` `devDependencies` and `bun.lock`: `@types/babel__traverse` (latest 7.28.0 on 2026-11-14; installed `@babel/traverse` is 7.29.0), added with `bun add -d`.
- The failing scripts the program reports at the leaf's base, and only the lines the fixes need. On 2026-11-14: `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`, `dev-cf-workers-setup/scripts/libraries/cf-setup.ts`, `_shared/scripts/batch-lane.ts`, `_shared/scripts/inject-context.ts`, `_shared/scripts/inject-schema-facts.ts`, `_shared/scripts/check-site-design.ts`, `_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`, `arch-plan-satellite-network/scripts/network-plan.ts`, `write-satellite-content/scripts/predeploy-dilutor-swap.ts`, `write-satellite-content/scripts/dilutor-opener.ts`, `write-satellite-publish-cadence/scripts/regenerate-fixture.ts`, `dev-build-emdash/scripts/write-profile.ts`, `dev-build-emdash/scripts/add-offer.ts`, `dev-build-astro/scripts/extract-template-family.ts`, `dev-build-astro/scripts/verify-variant-parity.ts`, `test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `test-audit-backlink-portfolio/scripts/record-prior-list.ts`, `test-audit-backlink-portfolio/scripts/record-prior-upload.ts`, and `integrations/_internal/registry.ts` (reached by import). A type definition in a non-failing sibling (for example `BuildResult` in `_shared/scripts/context-build.ts`, `PaginateResult` in `context-pages.ts`) is owned when the root fix lives there. A consumer file the program newly reports at the leaf head solely because of a root type change in this leaf (for example `_shared/scripts/gate-repairs.ts` or `batch-size-fit.ts`, which import those two) is owned for the lines that fix needs, and is named in the report (C).
- The owning skill's existing tests and fixture data, only to add or adjust the one red-first test the Standing design interpretation requires for a fix that changes runtime behavior (B).

Fix rule: fix each error at its source. Narrow with a real check or correct the declared type; a cast only at a parsed outside shape (JSON, CLI input, an outside reply) where the code parses it. Before adding a throw, default or branch for a value the compiler calls possibly undefined, trace the caller, parser or existing refusal: when an upstream contract already guarantees the value, express that contract in the types; when the value can be undefined at run time, keep today's behavior and type it. No silent fallback.

States and consumers the change alters:
- `_shared/scripts/batch-lane.ts` and `_shared/scripts/inject-context.ts` run on every skill dispatch (their consumers are the batch lane and the Skill PreToolUse inject path). Their existing tests in the destination's merge verify cover them; a fix that changes a runtime path names it in the report with its proof.
- `dev-cf-workers-setup/scripts/setup-core.ts` (30 errors, mostly possibly-undefined deploy inputs): `Open for the plan:` for each flagged value, which caller guarantees it (`setupCore`'s callers and the CLI parse) and whether the type or the check moves.
- `dev-build-emdash/scripts/write-profile.ts`: open leaf website-url-blocks/emdash-routes edits lines 60 and 419 to 534 of this file; the errors sit at 142, 143 and 171 (2026-11-14). Whichever merges second rebases; no blocked-by.
- `verify-secret-env-index-shared.ts`: measured 2026-11-14 (proofs P5, P6 in forks/backlog-and-leaves.md): with the real types the TS7016 becomes TS2322 at line 119, because the hand-written `BabelPath` annotation on the `CallExpression` visitor does not accept the package's `NodePath<CallExpression>`. The fix removes the `: BabelPath` annotation so the parameter infers, deletes the then-unused `BabelNode` and `BabelPath` types, and keeps the line-44 default unwrap (C, D). A second `@babel/types` copy in `bun.lock` shows as a different error (TS2345, D), which criterion 1 catches; dedupe to the one copy.

Exclusions with owners:
- `package.json` `skills:typecheck`, `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc`, `ahrefs:typecheck`, `tsconfig.ahrefs.json`, and the lesson in `learnings/`: leaf skills-typecheck-switch.
- Test files, `fixtures/`, the dev-build-astro `kit/` folder and the hooks fixture `build-slice-technical-pack.ts`: out of the program by the settled rule; their errors are not this leaf's, except files the program reaches by import (2026-11-14: `dev-build-emdash/test/helpers/index.ts` and four `dev-build-astro/kit/emdash/` libraries, 0 errors), which criterion 1 covers (D).
- `checkJs` and the 9 import-reached JS files' internals: stay unchecked.
- `tsconfig.hooks.json` and the main checkout's `node_modules/@types/@types` self-symlink: untouched (the symlink is local state; `types: ["bun"]` removes the exposure for this config).

Necessary dependencies: none; no blocked-by.
