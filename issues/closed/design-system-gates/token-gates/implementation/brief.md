# Implementation brief: token-gates

## 1. Goal

Gate `surface_foreground` in the design-system token contract and re-run the contrast gate on targeted palette changes. Implements plan.md D1–D7.

## 2. Acceptance criteria

1. `finalize/brand-tokens.md` fails when any surface token lacks a paired foreground meeting the contrast rule in `tokens/color-system.md` — enforced by `scripts/verify-token-contrast.ts --verify` registered as a blocking gate in `verification-gates.json`.
2. `targeted/apply-change.md` re-runs the contrast gate and rewrites `accessibility.contrast_verified` whenever a color token changes — the stamp is a sha256 digest of `{ theme_mode, primitive.colors, semantic.colors }`; a stale or missing stamp fails `--verify` with `CONTRAST_VERIFIED_STALE`.
3. Fixtures: a token set missing a foreground fails; a targeted palette change without re-verification fails; both pass when corrected — covered by the script's `--self-test` wired as `test:token-contrast`.
4. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0; `tsc --noEmit -p tsconfig.skills.json` exits 0.

## 3. Read-first list

- `issues/open/design-system-gates/token-gates/plan.md` (D1–D7 are binding)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — reuse `parseContrastTokens`
- `.claude/skills/design-create-design-system/verification-gates.json`, `scripts/verify-satellite-tokens.mjs` (gate + script conventions)
- `.claude/hooks/posttool/posttool-skill.ts` `runVerificationGates`/`resolveTemplateValue`
- `.claude/hooks/tests/verification-gates.test.ts` (`runDesignSystemGatePhase`, satellite gate block ~line 320–335 and ~657+)
- `.claude/skills/design-create-design-system/subroutines/finalize/{brand-tokens,satellite-tokens}.md`, `subroutines/targeted/apply-change.md`, `kit/{pattern-tokens-template.yaml,design-system-template.md,quickref.md}`
- `package.json` test-script conventions
- This skill folder's `ponytail.md`

## 4. Units

- `brief-1.md`: the gate script `scripts/verify-token-contrast.ts` (`--verify`, `--stamp`, `--self-test`) + `test:token-contrast` wiring in `package.json` (D1, D2, D6).
- `brief-2.md`: `verification-gates.json` gate entry, subroutine/template edits, `verification-gates.test.ts` fixture/assertion update (D3, D4, D5, D7). Depends on brief-1 (test fixture stamps via the script).

## 5. Do-not

- Do not modify `contrast-core.ts` or `audit-core.ts` — import, don't fork.
- Do not add blueprint contract rows or edit `docs/validation.md` — not required by the brief.
- Do not touch `issues/` files on the leaf branch — artifacts live in the registered checkout only.
- Do not weaken `verification-gates.test.ts` assertions; make them gate-id-specific per D7.
- Mismatch → return evidence to B, don't change scope.

## 6. Order

brief-1, then brief-2, then B runs the full suite.

## 7. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d`.

## 8. Done-when

All four acceptance criteria verified with pasted command output; code committed on the leaf branch; no `issues/` files committed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
