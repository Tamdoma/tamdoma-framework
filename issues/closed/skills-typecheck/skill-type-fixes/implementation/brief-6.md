# Brief U6: audits + integrations registry

## 1. Goal

Plan decisions D17, D18, D19. Clear all 7 program errors in `test-audit-journey-strategy/scripts/score-diffusion-curve.ts` (1), `test-audit-backlink-portfolio/scripts/record-prior-list.ts` (1), `test-audit-backlink-portfolio/scripts/record-prior-upload.ts` (1), `integrations/_internal/registry.ts` (3 — reached by import).

## 2. Acceptance criteria

1. Under the scratch config in §7, no error in the four owned files.
2. `demoted` outcome reads `reason` only when the member provides it.
3. Both record-prior scripts keep emitting `meta.status` (no dead `"ok"` literal).
4. `validateModuleShape` narrows `commands` via a real record check and keeps the boundary cast to `IntegrationModule` as a plain `as` (not `as unknown as`).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` lines 104–111 (`CalibrationVerdict` union), 349–360 (the ternary)
- `.claude/skills/test-audit-backlink-portfolio/scripts/record-prior-list.ts` lines 14–26, `record-prior-upload.ts` lines 14–21, `scripts/lib/prior-disavow.ts` lines ~105–144 (`PriorMeta` has `status`)
- `integrations/_internal/registry.ts` lines 63–108 (`validateModuleShape`), `integrations/_internal/types.ts` lines ~84–93 (`IntegrationModule`)

## 4. Change list and interfaces

- `score-diffusion-curve.ts` (D17): the discriminant `verdict` has a union literal in one member (`"pass" | "fail"`), so `===` chains do not narrow to the `not-run` member (verified). Restructure the outcome ternary so `reason` is read only after an `in` or verdict check that selects the `{ verdict: "not-run"; reason: string }` member, e.g.:

  ```ts
  const outcome: ScorerOutcome = calibration.verdict === "pass"
    ? { state: "calibrated-pass", provenance: "modeled (semantic-mix)" }
    : "reason" in calibration
      ? { state: "demoted", provenance: "analyst/directional", demotion_reason: calibration.reason }
      : { state: "calibrated-fail", provenance: "analyst/directional", demotion_reason: "calibration rank-order check failed" };
  ```
  (Equivalent orderings are fine — same three outcomes, same field values.)
- `record-prior-list.ts`, `record-prior-upload.ts` (D18): remove `status: "ok", ` from the `JSON.stringify({ status: "ok", place: dir, ...meta })` object in both files. `meta` (a `PriorMeta`) always carries `status`, so the literal is dead at runtime — removal changes no output.
- `registry.ts` (D19): add a module-scope guard `const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);`. Then: replace the `commands` presence check (`!moduleRecord.commands || typeof moduleRecord.commands !== 'object' || Array.isArray(moduleRecord.commands)`) with `!isRecord(moduleRecord.commands)`, and pass `moduleRecord.commands` (now narrowed) to `validateDeclaredCommands`, `validateCommandArray` (×2) and `validateCommandPreparerMap`, dropping the two `as Record<string, unknown>` casts at 85 and 89. Keep `return moduleRecord as IntegrationModule;` at 107 unchanged.

## 5. Do-not, reasons and exceptions

- Ban list: no `@ts-*`, `as unknown as`, non-null `!`, `any`.
- `validateModuleShape`'s signature stays `IntegrationModule` — do not weaken to `Record` (callers rely on it).
- No behavior change to emitted JSON in the two scripts or to registry validation order/messages.
- Write/edit no test. Mismatch if an `in` narrowing restructure conflicts with `ScorerOutcome`'s shape or a new error appears elsewhere — return error + trace; exception is a revised brief.
- Restating: return a mismatch with evidence rather than changing scope.

## 6. Ordered steps

1. Write `tsconfig.plan-scratch.json` per §7; baseline grep.
2. Apply §4 edits.
3. Re-run; confirm clean.
4. Delete scratch. Commit: `git commit -am "U6: verdict member narrowing, dead status literal, registry record guards"`.

Advisory: 4 files, under 15 turns.

## 7. Commands

Scratch config `tsconfig.plan-scratch.json`:

```json
{ "extends": "./tsconfig.base.json", "compilerOptions": { "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler", "forceConsistentCasingInFileNames": true, "isolatedModules": true, "allowJs": true, "allowImportingTsExtensions": true, "types": ["bun"] }, "include": [".claude/skills/**/*.ts", ".claude/shared/**/*.ts"], "exclude": ["node_modules", ".claude/**/*.test.ts", ".claude/**/test/**", ".claude/**/tests/**", ".claude/**/fixtures/**", ".claude/skills/dev-build-astro/kit/**"] }
```

- Baseline: `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E 'score-diffusion-curve|record-prior-list|record-prior-upload|_internal/registry' | wc -l` → expect 7.
- Proof: `akrogon run-check --name u6-verify -- sh -c 'node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E "score-diffusion-curve|record-prior-list|record-prior-upload|_internal/registry"; test $? -eq 1'` → exits 0, empty grep.
- Report `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -c 'error TS'` (≤69; flag any new site).

## 8. Done-when, evidence and report

Files clean, commit landed. Report commit ID, counts, run-check line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
