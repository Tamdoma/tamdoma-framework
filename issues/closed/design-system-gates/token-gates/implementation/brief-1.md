# Brief 1: verify-token-contrast.ts gate script

## 1. Goal

Create the mechanical contrast gate script for design-system tokens (plan D1, D2, D6).

## 2. Acceptance criteria

1. `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --verify <tokens.yaml>` exits 0 on a complete stamped file; exits 1 with `HALT: CONTRAST_SURFACE_FOREGROUND:` when `parseContrastTokens` throws (missing scheme/surface/role, unresolvable reference, non-opaque surface, ratio < 4.5).
2. `--verify` exits 1 with `HALT: CONTRAST_VERIFIED_STALE:` when `accessibility.contrast_verified` is missing or does not equal the computed digest.
3. `--stamp <tokens.yaml>` runs the contract check first (refuses with `CONTRAST_SURFACE_FOREGROUND` on failure), then writes `accessibility.contrast_verified: "sha256:<hex>"` preserving the rest of the file; a subsequent `--verify` exits 0.
4. With multiple `--verify` path args, the first existing file wins; if no arg is an existing file, exit 0 (non-token dispatches are not gated). A directory arg resolves to `<dir>/tokens.yaml`.
5. `--self-test` exits 0 and covers: valid stamped file passes; missing `surface_foreground` role fails `CONTRAST_SURFACE_FOREGROUND`; palette edited after stamping fails `CONTRAST_VERIFIED_STALE`; `--stamp` on the broken file refuses; `--stamp` then `--verify` on the edited file passes.
6. `bun run test:token-contrast` exits 0.

## 3. Read-first list

- `issues/open/design-system-gates/token-gates/plan.md` D1, D2, D6
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — `parseContrastTokens(value)` throws `Error` on contract violations; import it.
- `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` — arg-parsing and HALT-message conventions.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — `--self-test` convention (generated fixtures, `expectStatus` pattern).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` `schemeYaml` (~line 344) — a known-good tokens.yaml shape to copy for fixtures.
- `package.json` — add `"test:token-contrast": "bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test"` and append `&& bun run test:token-contrast` at the end of `framework:verify:core`.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- New file `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`.
- `package.json`: one new script + one appended command.
- Interfaces: `import { load as loadYaml } from 'js-yaml'`; `import { parseContrastTokens } from '../../test-audit-satellite-network/scripts/contrast-core'`; `createHash` from `node:crypto`. Digest input: canonical JSON (keys sorted recursively) of `{ theme_mode: meta.theme_mode, primitive_colors: primitive.colors, semantic_colors: semantic.colors }` from the parsed YAML; format `sha256:<hex>`.
- Stamping: line-based edit — find top-level `accessibility:` key; within its block replace an existing `contrast_verified:` line (scalar or legacy list form: drop following more-indented lines belonging to it) with `  contrast_verified: "sha256:<hex>"`; if absent, insert as first child of `accessibility:`; if `accessibility:` absent, append the two-line block at EOF. Keep it simple; fixture files are generated so only this shape must round-trip.

## 5. Do-not, reasons and exceptions

- Do not modify `contrast-core.ts` — import only; forking the contrast math duplicates the contract.
- Do not edit `verification-gates.json`, subroutines, templates, or `verification-gates.test.ts` — that is brief-2.
- Do not commit anything under `issues/` — lifecycle refuses it.
- Do not add dependencies — `js-yaml` is installed.
- Mismatch → return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write the script (arg parse → resolve first existing tokens path → load YAML → `parseContrastTokens` → digest compare or stamp). ~1 file.
2. Add `--self-test` generating fixtures under `.temp/token-contrast/` (write valid tokens.yaml text, stamp it via the script's own stamp function, then mutate copies for the fail cases).
3. Wire `package.json`.
4. Run `bun run test:token-contrast` and `tsc --noEmit -p tsconfig.skills.json` — both must exit 0.
5. Run the changed-test command from section 7.

Advisory size: ~2 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d` then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1–6 verified with pasted output. The self-test output is the end-to-end artifact.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
