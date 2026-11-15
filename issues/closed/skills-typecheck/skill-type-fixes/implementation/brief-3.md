# Brief U3: _shared batch-lane + inject + site-design

## 1. Goal

Plan decisions D4, D6, D15, D20. Clear all 23 program errors in `.claude/skills/_shared/scripts/`: batch-lane.ts (11), inject-context.ts (7), inject-schema-facts.ts (4), check-site-design.ts (1). Also confirm no new errors appear in `gate-repairs.ts`, `batch-size-fit.ts`, `unit-outcomes.ts` (D20 consumer guard).

## 2. Acceptance criteria

1. Under the scratch config in §7, `tsc --noEmit -p tsconfig.plan-scratch.json` reports no error in the four owned files and no NEW errors elsewhere vs the 76-error baseline.
2. `fail` is a `function` declaration in the three scripts; `parseJsonFile` is generic and the gate handoff reads as `GateHandoffLike` without `as unknown as`.
3. `check-site-design.ts:358` pushes `new SitePackageViolation(...)` like its siblings.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 87–89 (`fail`), 205–220 (`workerPoolCapacity`), 425–431 (`parseJsonFile`), 444–456 (gate handoff), 686–696 (`addedSpecs`), 858–870
- `.claude/skills/_shared/scripts/gate-repairs.ts` lines 60–80 (`GateHandoffLike`) and 321–330 (`readGateHandoff` — do NOT copy its `as unknown as`)
- `.claude/skills/_shared/scripts/inject-context.ts` lines 28–33 (`fail`), 67–88 (`emit`)
- `.claude/skills/_shared/scripts/inject-schema-facts.ts` lines 42–44 (`fail`), 85–98
- `.claude/skills/_shared/libraries/site-design.ts` lines 27–38 (`SitePackageViolation`)
- `.claude/skills/_shared/scripts/check-site-design.ts` lines 355–365

## 4. Change list and interfaces

Root mechanism: `const f = (...): never` calls in statement position do not terminate control flow; `function` declarations do.

- `batch-lane.ts`:
  - D4: `const fail = (msg: string): never => { throw new Error('batch-lane: ' + msg); };` → `function fail(msg: string): never { throw new Error('batch-lane: ' + msg); }`. This clears the `fm`/`group` errors at 215–219 AND narrows `spec.unit_id` at 691 so `addedSpecs` types as `{arg:string; spec:Unit; id:string}[]`, clearing 695/746/867.
  - D6: `const parseJsonFile = (file: string): Unit => { ... return JSON.parse(...) as Unit; }` → `const parseJsonFile = <T>(file: string): T => { ... return JSON.parse(...) as T; }`. At the call site use `const gateHandoff = parseJsonFile<GateHandoffLike>(gAbs);` and drop `gateHandoff as GateHandoffLike` (already a `GateHandoffLike`). Keep `gateHandoff.outputs`'s `isRecord` check (still `Record<string,unknown>|undefined`). The `gateId`/`jqRender` lines compile as-is.
- `inject-context.ts`: D4 — convert `const fail = (message: string): never => {...}` to `function fail(message: string): never {...}`. Clears all 7 (BuildResult narrowing at 70–81 and PaginateResult at 87).
- `inject-schema-facts.ts`: D4 — `const fail = (line: string): never => {...}` → `function fail(line: string): never {...}`. Clears the 4 `facts is unknown` errors.
- `check-site-design.ts`: D15 — `violations.push({ rule: 'SITE_PACKAGE_PINNING', detail: specPath + ': pinning ' + unknownPinning + ' is not sticky or static' })` → `violations.push(new SitePackageViolation('SITE_PACKAGE_PINNING', specPath + ': pinning ' + unknownPinning + ' is not sticky or static'))`.
- D20: after edits, grep the error list for `gate-repairs.ts`, `batch-size-fit.ts`, `unit-outcomes.ts`, `context-build.ts`, `context-pages.ts` — must be clean.

## 5. Do-not, reasons and exceptions

- Ban list: no `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`/`as unknown as`/non-null `!`/`any` — criterion 4. `as T` inside `parseJsonFile` and `as Unit` casts already present are fine.
- Keep today's `gateId` `jqRender` semantics — no `typeof` string check (a numeric id must still render and mismatch the same way).
- No new guards/throws/branches for values already covered by existing `fail`/`halt` calls.
- Write/edit no test; leave `usage` consts alone unless an error names them.
- Mismatch: an error not cleared by D4/D6/D15, or a new error in the D20 consumer files — return error + trace, exception is a revised brief.
- Restating: return a mismatch with evidence rather than changing scope.

## 6. Ordered steps

1. Write `tsconfig.plan-scratch.json` per §7; baseline grep counts.
2. Apply edits per §4.
3. Re-run; confirm the four files clean and no new consumer errors.
4. Delete the scratch file. Commit: `git commit -am "U3: fail as function decls, generic parseJsonFile, SitePackageViolation literal"`.

Advisory: 4 files, under 20 turns.

## 7. Commands

Scratch config `tsconfig.plan-scratch.json`:

```json
{ "extends": "./tsconfig.base.json", "compilerOptions": { "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler", "forceConsistentCasingInFileNames": true, "isolatedModules": true, "allowJs": true, "allowImportingTsExtensions": true, "types": ["bun"] }, "include": [".claude/skills/**/*.ts", ".claude/shared/**/*.ts"], "exclude": ["node_modules", ".claude/**/*.test.ts", ".claude/**/test/**", ".claude/**/tests/**", ".claude/**/fixtures/**", ".claude/skills/dev-build-astro/kit/**"] }
```

- Baseline: `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E 'batch-lane|inject-context|inject-schema-facts|check-site-design' | wc -l` → expect 23.
- Proof: `akrogon run-check --name u3-verify -- sh -c 'node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E "batch-lane|inject-context|inject-schema-facts|check-site-design|gate-repairs|batch-size-fit|unit-outcomes"; test $? -eq 1'` → exits 0 with empty grep.
- Report `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -c 'error TS'` after your edits (≤53; flag any new site).

## 8. Done-when, evidence and report

Four owned files clean, consumers clean, commit landed. Report commit ID, counts, run-check line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
