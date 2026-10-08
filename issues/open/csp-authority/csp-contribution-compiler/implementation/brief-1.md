# Sub-brief 1: CSP directive model, pure compiler, policy writer

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/csp-contribution-compiler-u1

## 1. Goal

Create the shared CSP contribution model and pure compiler that all other units consume (plan D1-D4, D12). Owns `.claude/skills/_shared/libraries/csp/` and the `test-changed-ownership.json` entry that keeps `test:changed` green.

## 2. Acceptance criteria

1. `directive-model.ts` exports `CSP_DIRECTIVES` (fetch + document directives the site emits: `default-src, script-src, style-src, img-src, font-src, connect-src, frame-src, form-action, frame-ancestors, object-src, base-uri`), `REQUEST_KINDS` (script | stylesheet | image | font | fetch | iframe | form), `requestKindToDirective(kind)`, `directiveFallback(directive)` returning the fallback chain ending at `default-src`. csp-effective-policy-check will import this file.
2. `type CspContribution = { producer: string; origin: 'analytics-config' | 'forms.yaml' | 'font-delivery' | 'embed'; directive: CspDirective; source: string; request_kind: RequestKind; applicability: 'production' | 'review' }`.
3. `compileCsp(contributions, posture) -> { header: string; meta?: string }` is pure and deterministic: drops `applicability: 'review'`, dedupes sources per directive, orders directives per `CSP_DIRECTIVES` order, renders bare `self` as `'self'`, appends `'unsafe-inline'` to `script-src`/`style-src` when `posture.script_src_inline`/`style_src_inline`. `meta` is a second rendering of the same policy for meta-tag consumers (omit `frame-ancestors`, which meta cannot enforce). The compiler renders exactly the production contributions plus posture flags and invents no baseline; the baseline is `write-policy.ts`'s job, which always prepends this contribution set before compiling: `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'` (matching csp-security-guide.md's recommended defaults). With zero producer contributions the output is that baseline only.
4. `scripts/write-policy.ts` CLI: `bun write-policy.ts --project <root> [--analytics <path>] [--forms <path>] [--font-delivery <path>] [--embed <path>]... --out-headers <path> --out-policy <path>`. Parses each input once, converts to contributions, calls compileCsp, writes `_headers` format (`/*` block, CSP line) to `--out-headers` and `{ contributions, contributions_sha256, header }` (sha256 over the canonical JSON of sorted contributions) to `--out-policy`. Malformed input → exit 1 naming file and parse error. Missing optional inputs → skipped, never an error.
5. Input converters: analytics `security.csp_contributions` list passes through validated (each item must match the CspContribution shape); `forms.yaml` per-entry `action` URL → `{directive: form-action, source: <origin of action URL>, request_kind: form}` plus `spam_protection: botpoison` → `{script-src: https://unpkg.com, request_kind: script}` and `{connect-src: https://unpkg.com, request_kind: fetch}` (unpkg origin pinned by the formspark INDEX snippet `https://unpkg.com/@botpoison/browser`; a dedicated Botpoison API host is unmeasured per chart INTAKE F7 — do not invent one; if a forms.yaml entry ever carries an explicit `csp` list field, treat it as schema violation for now: forms-config-v1 rule 5 rejects unknown fields anyway); `_font-delivery.json` `source: 'provider-embed'`/`embed_url` → style-src + font-src origins; `link-tags` entries' embed_url → style-src origin; embed notes (simple JSON `{source: <origin>, kind: iframe}` files) → frame-src.
6. Tests in `.claude/hooks/tests/csp-compiler.test.ts` (picked up free by `bun run hooks:selftest`): Formspark+Botpoison forms.yaml compiles a header allowing `submit-form.com` form-action + `unpkg.com` script/connect; analytics-on contributions yield GA4/GTM/Clarity sources; analytics-off (no analytics input) still compiles forms+fonts+embeds; a `review`-applicability contribution never appears in output; deterministic byte-equal output across two calls with differently-ordered inputs; malformed YAML input exits 1 with the file path in stderr.
7. `test-changed-ownership.json` gains `"test:csp-compiler": ".claude/skills/_shared/libraries/csp/"` only if you add a package.json script; preferred: no new script — the test file lives under `.claude/hooks/tests/` so `hooks:selftest` owns it. Instead add ownership coverage by adding `.claude/skills/_shared/libraries/csp/` under the existing `test:migrate-deploy-workers:typecheck` array ONLY IF deploy-core imports it (U4's call, not yours). For this brief: verify `bun run test:changed` does not refuse after your files land; if it refuses for `.claude/skills/_shared/libraries/csp/` (unowned folder), add one line `"test:csp-compile": ".claude/skills/_shared/libraries/csp/"` to the ownership map AND a `test:csp-compile` script `bun test ./.claude/hooks/tests/csp-compiler.test.ts` in package.json, then wire that script name into `framework:verify:core` if (and only if) the selector still excludes it — check by running `bun run test:changed` and reading its selected output.
8. `skills:typecheck` line in package.json gains `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` so the CLI is typechecked.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-contribution-compiler/plan.md` (D1-D4, D12, interfaces section)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-contribution-compiler/design.md` (interfaces, CSP spine table)
- `.claude/skills/_shared/schemas/forms-config.md` (forms.yaml shape)
- `.claude/skills/_shared/libraries/formspark/INDEX.md` :96-112 (botpoison origins)
- `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` (current csp_hints shape being replaced — the provider origins you must reproduce as contributions)
- `.claude/hooks/tests/composition-spine.test.ts` (test style) and `.claude/hooks/tests/` conventions
- `.claude/workflow/scripts/run-test-changed.ts` + `test-changed-ownership.json` (selector mechanics)
- `ponytail.md` (this skill folder)

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/libraries/csp/**` (new), `.claude/hooks/tests/csp-compiler.test.ts` (new), `package.json` (skills:typecheck line, maybe test:csp-compile), `.claude/workflow/scripts/test-changed-ownership.json` (maybe one entry).

Exports other units need (names must be exact):
```ts
export type CspDirective = 'default-src' | 'script-src' | 'style-src' | 'img-src' | 'font-src' | 'connect-src' | 'frame-src' | 'form-action' | 'frame-ancestors' | 'object-src' | 'base-uri';
export type RequestKind = 'script' | 'stylesheet' | 'image' | 'font' | 'fetch' | 'iframe' | 'form';
export interface CspContribution { producer: string; origin: 'analytics-config' | 'forms.yaml' | 'font-delivery' | 'embed'; directive: CspDirective; source: string; request_kind: RequestKind; applicability: 'production' | 'review'; }
export interface CspPosture { script_src_inline: boolean; style_src_inline: boolean; }
export interface CspPolicyFile { contributions: CspContribution[]; contributions_sha256: string; header: string; }
export function compileCsp(contributions: readonly CspContribution[], posture: CspPosture): { header: string; meta?: string };
export const CSP_DIRECTIVES: readonly CspDirective[];
export const REQUEST_KINDS: readonly RequestKind[];
export function requestKindToDirective(kind: RequestKind): CspDirective;
export function directiveFallback(directive: CspDirective): CspDirective[];
```
`write-policy.ts` is the only importer for now; `csp-policy.json` shape = CspPolicyFile.

## 5. Do-not

- Do not emit any Lens/preview/staging origin anywhere: `lens.tamdoma.ai`, `*.pages.dev`, `*.workers.dev` never appear as a baseline contribution (they were the bug). Review origins live only in the serve-time overlay.
- Do not invent a Botpoison API host (unmeasured per INTAKE F7); `connect-src: https://unpkg.com` is the pinned delivery origin.
- Do not add baseline sources beyond the four named in criterion 3; producers declare the rest.
- Do not change forms-config-v1 schema (UNKNOWN_FIELD rule rejects a `csp` field — leave it).
- Do not create `security.headers` anywhere — that contract dies in brief-2's scope; your writer produces `csp-policy.json` + `_headers` only.
- Return a mismatch instead of changing the exported names above (brief-4 deploy code and brief-5 spine compile against them).
- These exclusions exist because other units compile against this exact surface; the only escape is a revised brief from A.

## 6. Ordered steps

1. Write `directive-model.ts`, `compile.ts`, `scripts/write-policy.ts` (TDD: `csp-compiler.test.ts` cases first, watching them fail).
2. Run `bun test ./.claude/hooks/tests/csp-compiler.test.ts` (note `./` prefix — lesson 2026-09-13).
3. Update `package.json` skills:typecheck list; run `bun run skills:typecheck` if feasible else `bunx tsc --noEmit` on your files per that script's flags.
4. Run `bun run test:changed` with `AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106`; if it refuses on the new folder, do criterion 7's fallback.

Advisory size: ~5 files, ~25 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 && bun run hooks:parity && bun run contracts:verify` (the repo test_changed), plus your targeted `bun test ./.claude/hooks/tests/csp-compiler.test.ts`.

## 8. Done-when

All criteria green, commits made in your worktree on top of HEAD 286235e6, report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
