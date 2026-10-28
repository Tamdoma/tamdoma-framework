# Brief 3 (U2): design-prep validates existing directions

Worktree: /home/ivan/.akrogon/worktrees/framework/directions-revalidation-u2

## 1. Goal

Plan decisions D3, D4: design-prep runs the shared validator on an existing `homepage-directions.json`; a file that fails is treated like a missing one — only the network-plan unit is emitted, carrying the violation list and the old file path — and `kinds`/`direction` in site specs come only from a validated file.

Prerequisite already landed on the worktree base: `check-homepage-directions.ts` exports

```ts
export interface ValidatedDirection { site_id: string; direction: string; kinds: Record<string, string> }
export interface DirectionsConfigLike { client?: { name?: string; industry?: string; primary_site?: string }; sites?: { site_id: string; business_name_override?: string; domain?: { preferred_name?: string } }[] }
export type DirectionsValidation = { valid: true; directions: ValidatedDirection[] } | { valid: false; violations: string[] }
export function validateHomepageDirections(directions: unknown, config: DirectionsConfigLike, sitemapKindsBySite: Map<string, Set<string>>): DirectionsValidation
```

(Verify the real signature at import; adapt the import names to what the file actually exports and return a mismatch if it differs materially.)

## 2. Acceptance criteria

1. `import { validateHomepageDirections, type ValidatedDirection, type DirectionsConfigLike } from './check-homepage-directions';` at the top.
2. The absent-directions branch body becomes `emitPlanOnly(violations?: string[]): Promise<void>` (or plain function — match existing style) reused by both branches; `planHandoff(violations?: string[])` adds `inputs.directions_violations = violations` when defined; `writeSpec('network-plan', …)` in the invalid branch adds `violations`.
3. When `directionsPath` exists: `const directions = JSON.parse(readFileSync(directionsPath, 'utf8'))` (throw stays an error); build `Map<string, Set<string>>` of sitemap kinds by reading `join(artifactRoot, site.site_id, '03-ia', 'sitemap.json')` for every `config.sites` entry (the config set, matching the gate; not `siteIds`); call the validator. `valid: false` → `await emitPlanOnly(result.violations)` + `process.exit(0)`. `valid: true` → `directionBySiteId` is built from `result.directions`.
4. `spec.direction` and `spec.kinds` lose the `?.`/`?? {}` fallbacks: `direction: direction.direction, kinds: direction.kinds` (lookup returns `ValidatedDirection`; keep `.get(siteId)` shape minimal — `Map.get` returns `| undefined`, so keep `const direction = directionBySiteId.get(siteId)` then use `direction!.direction`/`direction!.kinds` or an equivalent single-expression narrowing the codebase already uses).
5. Header comment N1 sentence gains "or invalid" ("when 00-network/homepage-directions.json is absent or invalid …"). Local `DirectionEntry` interface is deleted (the import replaces it).
6. All four planned tests pass plus every pre-existing test: `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` fully green (15 tests), and `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` fully green.

## 3. Read-first

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — absent branch (~line 353), `planHandoff` (~line 214), directions read (~line 380), spec `kinds` (~line 524).
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — exported signature.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` `describe("design-prep directions revalidation")` — the locked expectations.
- implement-issue skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` only. One commit.

Emission in the invalid case must be byte-identical in shape to the missing case (same spec/handoff/manifest/prep-ledger/renderer-upgrade files) plus `directions_violations` in handoff inputs and `violations` in the spec. `verified_inputs` unchanged. The `network-plan` spec keeps `site_ids: siteIds`.

## 5. Do-not

- Do not swallow JSON parse or read errors into `violations` — design: errors stay errors, thrown.
- Do not validate against `siteIds` (the affected subset); the gate validates `config.sites` and criterion 3 requires identical reports.
- Do not add `directions_violations` to `verified_inputs` or the prep ledger — not in the design.
- Do not write or edit tests; a red planned test after correct code is a mismatch, return it.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read design-prep end to end; factor the absent branch into `emitPlanOnly` and extend `planHandoff` (~AC2).
2. Insert the exists→validate branch and switch `directionBySiteId` to validated output (~AC3–4).
3. Update the header sentence, delete the local `DirectionEntry` (~AC5).
4. Run section 7 commands (~AC6).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (first thing in the worktree).
- `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — 15/15 green including the three revalidation cases.
- `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` — all green.
- `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/design-satellite-homepage/scripts/design-prep.ts .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — zero errors.

## 8. Done-when, evidence and report

Commit on the detached HEAD, message `feat(design-satellite-homepage): revalidate saved directions before site specs`. Return commit id + report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
