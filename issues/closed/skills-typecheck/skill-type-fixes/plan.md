# Plan: skill-type-fixes

Synthesis from brief + design at base 10d79e7a75. Measured program under the settled config shape (scratch copy, since `tsconfig.skills.json` stays unwired and its rewrite is product work): 76 errors in 19 files — matches the brief's count: 75 real errors in 18 files plus the one TS7016 `@babel/traverse` error in `verify-secret-env-index-shared.ts`.

## Decisions

- **D1 — config**: rewrite `tsconfig.skills.json` to the design's exact JSON (check-shape Q1–Q3): `lib ES2023+DOM+DOM.Iterable`, `module ESNext`, `moduleResolution bundler`, `forceConsistentCasingInFileNames`, `isolatedModules`, `allowJs`, `allowImportingTsExtensions`, `types ["bun"]`, include `.claude/skills/**/*.ts` + `.claude/shared/**/*.ts`, exclude `node_modules`, `.claude/**/*.test.ts`, `.claude/**/test/**`, `.claude/**/tests/**`, `.claude/**/fixtures/**`, `.claude/skills/dev-build-astro/kit/**`. No `package.json` script changes (switch leaf owns wiring).
- **D2 — babel types**: `bun add -d @types/babel__traverse` then `bun update @babel/types`. Measured at base: the `bun add` alone leaves `@babel/parser`@7.29.3's transitive `@babel/types`@7.29.0 vs the top-level 7.29.8 → TS2345 (ParseResult<Node> identity split). `bun update @babel/types` unifies all copies at 7.29.14 (`magicast` nested copy removed, `@babel/code-frame` picks a nested helper). The trio update (`@babel/parser`/`@babel/traverse`) also works but rewrites the direct dep ranges to `^7.29.14` — rejected as wider than needed. After both commands, verify-secret-env errors as TS2322:119 on the `BabelPath` annotation (matches design P6).
- **D3 — verify-secret-env-index-shared.ts**: delete the `BabelNode`/`BabelPath` type aliases and the `: BabelPath` annotation on the `CallExpression` visitor (parameter infers `NodePath<CallExpression>`); drop the now-redundant `?? ""` and `as string` on `firstArgument.value`. Keep the line-44 `(traverseModule as { default?: typeof traverseModule }).default ?? traverseModule` unwrap (plain `as`, design D).
- **D4 — narrowing root fix**: a `const f = (…): never => …` call in statement position does not terminate control flow for the compiler; a `function f(…): never` declaration does. Verified by bisect repro this pass (const-arrow failed to narrow `fm`/`group`; function declaration narrowed). Convert: `fail` → `function` in `batch-lane.ts`, `inject-context.ts`, `inject-schema-facts.ts`; `halt` → `export function` in `dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts`. This clears 27 of setup-core's 30 errors, all 4 inject-schema-facts, 7 inject-context (incl. `paged` narrowing inside emit), 5 batch-lane `fm`/`group` errors, and cf-setup.ts's TS2366 (`mapTransport` catch terminates).
- **D5 — setup-halt-codes context**: widen the `halt` `context` parameter and `SetupHalt.context` field from `Record<string, string|number|boolean|null>` to `…|undefined`. Traced: `handoff.inputs.approved_public_hostname` is optional in `SetupHandoff`; today's runtime drops the key from the emitted JSON context (`JSON.stringify` skips `undefined`), so `| undefined` types current behavior exactly. Rejected `?? null` (emits a `null` key — a behavior change).
- **D6 — batch-lane gate handoff**: make `parseJsonFile` generic `const parseJsonFile = <T>(file: string): T => … JSON.parse(…) as T` and call `parseJsonFile<GateHandoffLike>(gAbs)`; drop the `gateHandoff as GateHandoffLike` cast (cast at the parsed JSON boundary is the sanctioned pattern; `as T` internally, not `as unknown as`). The `id` mismatch line stays: today's `jqRender` comparison keeps semantics (non-string `id` renders `'null'`/JSON and mismatches → same `GATE_HANDOFF_ID_MISMATCH` refusal).
- **D7 — network-plan `update_cycles`**: type the two raw reads (1112, 1169) as the siblings do (598/625/site-draws/init): `(… as UpdateCycle[] | null | undefined) ?? []`. Plain cast over a `Record`-indexed ledger field, matching the established idiom; no Array.isArray behavior change.
- **D8 — network-plan `refuse`**: convert the block-local `const refuse = (…): never` (line ~1242) to a `function refuse(…): never` declaration; clears TS2345:1271 (`usedPersonaId` narrows after the refuse call). `halt` at 179 is already a declaration.
- **D9 — predeploy-dilutor-swap 324**: change the inline anonymous cast to `as UpdateCycle[] | null | undefined` (the real exported type; `CycleSite.ideas` is `CycleIdea[]` which satisfies `uniqueIdeaId`'s `{idea:{idea_id:string}}[]` param and `entry.ideas` use). Fixes flatMap/implicit-any×2.
- **D10 — dilutor-opener config**: the schema (`satellite-network-config.schema.json`) requires `dilutor_count_range` and `readSatelliteConfig` validates it, so the contract is real. Add the settled intersection to `SwapContext.config` (`SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } }`) and express it once in `loadSwapContext` via `const config = (await readSatelliteConfig(networkId)) as SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } }` — boundary cast, mirrors `arch-discover-providers/scripts/dilutor-fit.ts:122-124`. Consumers `predeploy-dilutor-swap` and `rebalance-dilutors` only read `.sites` — no new errors.
- **D11 — write-profile.ts**: `lib: DOM` makes the bare `HTMLElement` name resolve to the DOM interface; the file means node-html-parser's. Change the import to `import { parse, type HTMLElement } from "node-html-parser"` — the whole file's `HTMLElement` annotations then bind the parser type. Drop the redundant `as HTMLElement` at line 141 (same-type cast). `el.parentNode` is `HTMLElement` (non-nullable per the parser's .d.ts) so `.tagName` and the loop compile unchanged. Note for review: this shadows the DOM global file-wide; the file touches no real DOM globals.
- **D12 — add-offer.ts**: `runAddOfferRoutes` doesn't read `deployEvidenceDir`; narrow its parameter to `Omit<AddOfferSchemaInput, "deployEvidenceDir">`. Callers pass wider objects (allowed), so no new errors. Rejected adding a `--deploy-evidence-dir` guard to the `routes` route (changes CLI usage contract for a value the route ignores).
- **D13 — extract-template-family.ts**: `CompositionSection` is the parsed composition shape; add `image?: unknown` and `variant?: string` — `isRecord(section.image)`/`section.variant === 'image'` then type. No runtime change.
- **D14 — verify-variant-parity.ts:273**: annotate the destructured context-options list as `[string, { reducedMotion: "reduce" } | { javaScriptEnabled: false }][]` so the spread is over a named union instead of an inferred union-of-object-shapes (TS2698). Check exact inference at edit time; alternative: `const opts0 = …; const opts1 = …` inline literals — same semantics.
- **D15 — check-site-design.ts:358**: push `new SitePackageViolation('SITE_PACKAGE_PINNING', detail)` instead of the `{rule, detail}` literal (every sibling at 281/332/339 constructs the class; consumers read only `.rule`/`.detail`; adds Error prototype + `name` — no observable behavior change on the violation path).
- **D16 — regenerate-fixture.ts**: add `chrome: "", chrome_plan: "", design: ""` to the fixture `input_hashes`, matching the file's own convention for absent inputs (`page_schema`, `link_plan`, `dilutors`, `content`, `tokens`, `images`, `variant_assignment` are all `""`). `build-record.schema.json` makes the three optional, `BuildInputHashes` requires them; `""` is the fixture's absent-marker, not a fabricated hash (real sites record EMPTY_SHA256 for absent files — fixture `""` is its existing convention; recorded as a fixture-data change for B review).
- **D17 — score-diffusion-curve.ts:356-360**: restructure the outcome ternary so the demoted branch is reachable only when `reason` exists: `calibration.verdict === "pass" ? … : "reason" in calibration ? { state: "demoted", …calibration.reason } : { state: "calibrated-fail", … }`. Root cause (verified repro): a union discriminant whose member's literal is itself a union (`"pass"|"fail"`) is not narrowed by `===`-filtering. No behavior change.
- **D18 — record-prior-list/upload.ts**: drop the dead `status: "ok", ` literal before `...meta` (TS2783; `meta.status` overwrites it at runtime — removal is a no-op).
- **D19 — registry.ts**: add local `const isRecord = (v: unknown): v is Record<string, unknown> => …`; use it for the `moduleRecord.commands` guard at 75 (`!isRecord(moduleRecord.commands)`) and for `commands` in the three validate calls (drop `as Record` casts at 85/89); keep `moduleRecord as IntegrationModule` at 107 (validated module boundary cast — sanctioned; `as unknown as` remains banned by criterion 4).
- **D20 — consumer guard**: each unit re-checks the program files it could ripple into: U3 also checks `gate-repairs.ts`, `batch-size-fit.ts`, `unit-outcomes.ts`; U4 checks `rebalance-dilutors.ts`. Any consumer the program newly reports at leaf head is owned for its fix lines and named in `implementation/report.md` (design leaf-architecture clause).

## Read-first list

- `docs/reference-index.md` (area map), `.claude/skills/AREA.md` (skills:typecheck doc line — unchanged)
- `tsconfig.base.json`, `tsconfig.skills.json`, `package.json` (devDeps + script lists)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`Frontmatter`, `extractFrontmatter`), `.claude/hooks/types/index.ts`
- `.claude/skills/_shared/scripts/{batch-size-fit.ts,gate-repairs.ts}` (`Unit`, `GateHandoffLike`)
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`UpdateCycle`, `CycleSite`, `CycleIdea`), `scripts/satellite-ledger.ts` (`NetworkLedger`, `SatelliteNetworkConfig`, `readSatelliteConfig`), `schemas/satellite-network-config.schema.json` (dilutor_count_range required)
- `.claude/skills/_shared/scripts/context-build.ts` + `context-pages.ts` (`BuildResult`, `PaginateResult`), `site-draws.ts:143,172` (the `dilutor_count_range` intersection precedent)
- `.claude/skills/_shared/libraries/{build-record.ts,build-record.schema.json,site-design.ts}` (`BuildInputHashes`, `SitePackageViolation`)
- `node_modules/node-html-parser/dist/nodes/{html,node}.d.ts` (parentNode: HTMLElement)
- `integrations/_internal/{registry.ts,types.ts}` (`IntegrationModule`)
- `learnings/LESSONS.md` — no lesson covers this mechanism (const-arrow `never` non-narrowing); candidate new lesson recorded below.

## Interfaces needed (no new runtime interfaces)

- `parseJsonFile` becomes `<T>(file: string) => T` (D6); `halt`/`fail`/`refuse` signatures keep params, change declaration form only (D4/D8).
- `SwapContext.config` type member gains the `dilutor_count_range` intersection (D10).
- `runAddOfferRoutes` param type becomes `Omit<AddOfferSchemaInput, "deployEvidenceDir">` (D12).

## Units and waves

All units have disjoint owned paths and no inter-dependencies; each unit's exit check is `tsc --noEmit` scoped proof on its own files (workers run `tsc --noEmit -p <scratch-config>` or with `--strict --target ES2022 --module ESNext --moduleResolution bundler --lib ES2023,DOM,DOM.Iterable --types bun` over their files; the canonical gate is U1's final `tsc --noEmit -p tsconfig.skills.json`).

**Wave 1 (3 units):**

- **U1 config+install+secret-env**: `tsconfig.skills.json`, `package.json`, `bun.lock`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`. Steps: `bun add -d @types/babel__traverse`; `bun update @babel/types`; rewrite config per D1; apply D3. Must land before nothing else depends on it for compile — but it owns the criterion-1/2/3 gate, so sequence: can run in wave 1 and re-run the full program at the end (head-level check covers ordering).
- **U2 cf-workers-setup**: `dev-cf-workers-setup/scripts/setup-core.ts` (no direct edits expected — all 30 errors clear via D4/D5), `dev-cf-workers-setup/scripts/libraries/cf-setup.ts` (none expected — TS2366 clears via D4), `dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts` (D4 convert + D5 widen). If residual errors remain in setup-core/cf-setup after D4/D5, fix at source per the fix rule (trace caller/contract first) and name in report.
- **U3 batch-lane+inject**: `_shared/scripts/batch-lane.ts` (D4, D6), `_shared/scripts/inject-context.ts` (D4), `_shared/scripts/inject-schema-facts.ts` (D4), `_shared/scripts/check-site-design.ts` (D15). Guard consumers per D20.

**Wave 2 (3 units):**

- **U4 satellite-content**: `write-satellite-content/scripts/dilutor-opener.ts` (D10), `write-satellite-content/scripts/predeploy-dilutor-swap.ts` (D9), `write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (D16), `arch-plan-satellite-network/scripts/network-plan.ts` (D7, D8). Grouped because all touch the satellite ledger/config contract; disjoint files otherwise.
- **U5 emdash+astro**: `dev-build-emdash/scripts/write-profile.ts` (D11), `dev-build-emdash/scripts/add-offer.ts` (D12), `dev-build-astro/scripts/extract-template-family.ts` (D13), `dev-build-astro/scripts/verify-variant-parity.ts` (D14). Rebase note: open leaf website-url-blocks/emdash-routes edits write-profile.ts lines 60 and 419–534; ours touch 141/143/171 import-adjacent — whichever merges second rebases (design note).
- **U6 audits+registry**: `test-audit-journey-strategy/scripts/score-diffusion-curve.ts` (D17), `test-audit-backlink-portfolio/scripts/record-prior-list.ts` + `record-prior-upload.ts` (D18), `integrations/_internal/registry.ts` (D19).

Rationale: 6 units, independent paths → two waves of 3. U1's full-program gate runs after both waves regardless; unit-level red checks in flight use the scratch config (kept at `tsconfig.plan-scratch.json` until U1 lands, or each worker derives from the plan's D1 JSON — worker briefs carry the exact scratch-config text).

## Criteria → observation → case

### C1 — `tsc --noEmit -p tsconfig.skills.json` exits 0 on leaf head; config holds design settings
- Observation: `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` (real product invocation). Boundary: the whole declared program; before = 76 errors, after = exit 0. Catches: any unfixed error, any regression a fix introduced into a consumer, config drift from D1. Size: seconds. Rerun: any product edit.
- Conditions checked (D1–D20 vs "all errors fixed, no residual"): every decision's reach is a file in this program; the program run is the kept state. Cases shown red at planning: the baseline run itself fails on the violation state — `check skills-program-baseline: 2 …/check-skills-program-baseline-1794651084960-2726894.log` (76 errors). For each decision, the violating state IS the current error at its lines; the case proving the check catches it is the logged baseline error for that file. A decision that introduces a new banned/error construct would reappear in the same run (the run's own completeness is the evidence).
- Proof command recorded for the criterion: `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` (run through `akrogon run-check --name skills-typecheck`).

### C2 — listFilesOnly lists the two intake files, no kit pattern-*, no *.test.ts
- Observation: `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json --listFilesOnly | grep -c 'arch-create-ia/scripts/check-keyword-duplicates.ts\|write-content/scripts/map-unit-types.ts'` = 2; `… | grep -c 'dev-build-astro/kit/.*/pattern-'` = 0; `… | grep -c '\.test\.ts$'` = 0. Size: seconds.
- Conditions checked (D1 vs "tests/fixtures/kit stay excluded, both named files stay in"): the two exclude-glob decisions each get a violation case — (a) drop `.claude/**/*.test.ts` → `check c2-tests-excluded-case: 0 …/check-c2-tests-excluded-case-1794651095351-2727806.log`, grep counted **46** .test.ts files (check output "46"), which the criterion's `==0` test fails on; (b) drop `.claude/skills/dev-build-astro/kit/**` → `check c2-kit-excluded-case: 0 …/check-c2-kit-excluded-case-1794651096574-2728119.log`, counted **5** kit pattern-* files. Both scratch configs discarded; the counted violation proves the observation flags the exclusion's loss. Settled shape itself lists 2 required, 0 kit, 0 tests (baseline listFilesOnly).

### C3 — `@types/babel__traverse` in devDeps + bun.lock; verify-secret-env type-checks, no ambient declare module
- Observation: `grep -c '"@types/babel__traverse"' package.json` ≥1; `bun pm ls @types/babel__traverse` resolves one copy; `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` exits 0 (covers the file's clean type-check); `grep -n 'declare module' .claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` → no hits. Size: seconds.
- Conditions checked (D2/D3 vs "types resolve through the real package, single @babel/types copy, annotation removed"): violation case run at planning — install the types, dedupe, keep `: BabelPath` → `check c3-babel-annotation-red: 0 …/check-c3-babel-annotation-red-1794651109007-2728868.log` logs `verify-secret-env-index-shared.ts(119,5): error TS2322` — criterion-1's run flags the un-fixed decision. The two-copy `@babel/types` state (bun add without `bun update`) produced TS2345:118 in the same file — the `bun update @babel/types` step is required, not optional.

### C4 — diff adds no banned constructs in changed files
- Observation: `git diff "$AKROGON_BASE"...HEAD` scan — `git diff <base>...HEAD -- '*.ts' | grep -nE '@ts-(ignore|expect-error|nocheck)|as unknown as|:[[:space:]]*any\b|<any>|as any\b'` → no hits, plus `grep -nE '[A-Za-z0-9_\)\]\}]!(?!=|\.|\[|\()' diff` heuristic for `!` assertions (B reviews judgment cases; `!=`/`!==` excluded by the lookahead). Size: seconds. Rerun: every commit.
- Conditions checked (each decision vs "fix must not add banned constructs"): traced each planned fix — D3 plain `as`, D6 `as T`/drop cast, D7 `as UpdateCycle[]`, D10 `as` boundary cast, D11 import type + drop redundant cast, D13 `unknown` (not `any`), D17 `in` guard, D19 local predicate + keep `as IntegrationModule`. None needs `!`, `any`, `@ts-*`, `as unknown as`. Violation case: the criterion's grep run over any diff hunk containing e.g. `firstArgument.value!` flags the line (mechanical check on diff text; judgment cases — a `!` inside a string literal — go to B).

## Runtime-behavior deltas (none are new branches/refusals/defaults)

- D4/D8: declaration form only (const→function); identical throw paths.
- D5: context object may now legally carry `undefined` — same emitted JSON as today.
- D6: `parseJsonFile` generic; identical JSON.parse+fail-on-throw.
- D15: pushes a `SitePackageViolation` (Error) instead of a plain object — `.rule`/`.detail` reads identical; instanceof consumers would now also pass (none exist in the violation path; flag for B).
- D16: fixture build-record gains three `""` keys — schema-legal, fixture convention; cadence tests replaying the fixture cover the shape (existing tests, no new test per standing design; recorded for B).
- All other decisions are type-space only (annotations, guards, casts, import type).

## New tests

None. Per standing design: the checker is the proof for criteria 1–3, criterion 4 is a diff scan, and no decision adds a runtime branch/refusal/default needing a red-first test. The two behavior-touching fixes (D15 class, D16 fixture keys) rely on the owning skills' existing tests in `checks`/merge verify.

## Verification (leaf head)

1. `akrogon run-check --name skills-typecheck -- node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` → exit 0 (C1).
2. `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json --listFilesOnly` greps per C2 → 2/0/0.
3. `grep -n 'declare module' verify-secret-env-index-shared.ts` → none; `grep '"@types/babel__traverse"' package.json bun.lock` → hits (C3).
4. Diff scan per C4 → no hits.
5. Configured `cheap` check runs at its own gate; no merge_checks additions.

## Notes for review

- Unit-level verification before U1 lands: each worker writes a scratch `tsconfig.plan-scratch.json` (untracked; deleted at unit end) holding the D1 config verbatim — worker briefs carry the exact JSON.
- `skills:typecheck` in package.json keeps its file list (unwired); `.claude/skills/AREA.md` line stays accurate — no doc edits.
- Error recount at this base matched brief exactly (76); if main moved, the leaf fixes what its base reports.
- Candidate lesson (write on completion if the mechanism recurs anywhere else): "a `const f = (…): never` call does not narrow control flow in statement position; declare `never`-returning guard helpers as `function`" — mechanism verified by bisect this pass; history to record this leaf's proof.
- Design/brief agreement: none found in conflict. The design's `Open for the plan:` (setup-core flagged values) is answered by D4+D5: every flagged `smoke`/`provision`/`account`/`deploy_handoff_path` is narrowed by the existing `halt`/`fail` guard once D4 lands; only `approved_public_hostname` needed a type change (D5), no new checks.
