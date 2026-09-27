# Brief 6: token-contrast self-test (failing pair + operator-tooling cases)

## 1. Goal

Extend the token-contrast self-test with a real failing-ratio case and a new-shape operator-tooling pass case per plan D3. No production logic change.

## 2. Numbered acceptance criteria

1. Self-test has a case where a failing contrast pair (ratio below 4.5 on a surface_foreground role) exits non-zero with `HALT: CONTRAST_SURFACE_FOREGROUND:`.
2. Self-test has an operator-tooling case: a full new-shape tokens file (no `motion:`, no `google_fonts_url`, `client_fonts` entry with `source: system`, `access.status: not-needed`, `embed_url: null`) that passes `--verify` after `--stamp`.
3. All pre-existing self-test cases still pass; `bun run test:token-contrast` exits 0.
4. Gate logic (`checkContract`, `verifyFile`, `stampFile`, digest) is unchanged except where the new cases require generalization; if no generalization is needed, those functions are byte-untouched.

## 3. Read-first list

- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts` (full file)
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` (brief-1 version: copy the new `client_fonts` shape for the criterion-2 fixture)
- Copy this existing pattern: the `validTokensYaml` + `missingRolePath` self-test case construction.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Single file: `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`, `selfTest()` only.
- Failing-pair fixture: derive from `validTokensYaml` by replacing one foreground color with a near-background value (e.g. `#ffffff` body on `#ffffff` base, or `#f5f5f5` on `#ffffff`) so `validateSchemeContrast` throws below-4.5. Expect exit 1 with `HALT: CONTRAST_SURFACE_FOREGROUND:`. Also assert `stampFile` refuses it (exit 1, same halt), mirroring the `stamp-refuses-broken` case.
- Operator-tooling fixture: full YAML string with `meta.theme_mode: light`, valid contrast colors copied from `validTokensYaml`, `primitive.typography.client_fonts` with `assets_root: "fonts"` and one system entry (all 10 fields; `files: []`, `embed_url: null`), `font_family` system stacks, no `motion:`, no `google_fonts_url`, plus an `accessibility:` block. Cases: stamp exits 0, verify exits 0.
- Digest covers only theme/colors/semantic, so the new typography shape must not affect the stamp; if it does, that is a mismatch, not a reason to change the digest.

## 5. Do-not, reasons and exceptions

- Do not change gate semantics (contract, digest inputs, halt codes); reason: locked behavior; exception: none.
- Do not touch the tokens template (brief 1 owns it); reason: avoid collisions; exception: none.
- Do not add new scripts or test files; reason: self-test is the established surface; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: gate semantics, the template, and new files are all out; scope or interface conflict means mismatch, fixed only by a revised brief from B.

## 6. Ordered steps

1. Add the failing-pair fixture + two cases (verify-refuses, stamp-refuses) (criterion 1). Red evidence: run `bun run test:token-contrast` before edits and paste the passing baseline, then show the new case failing-then-passing by construction (temporarily assert exit 0 to see it fail, or paste the halt output from a manual verify run).
2. Add the operator-tooling stamp+verify cases (criterion 2).
3. Run `bun run test:token-contrast`; expect exit 0 with all cases green (criterion 3). Confirm gate functions untouched via `git diff` (criterion 4).
4. Run section 7 command.

Advisory size: 1 file, under 8 turns.

## 7. Commands

In `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-facts-only`, with `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c`:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run this command plus the section 6 `test:token-contrast` evidence runs. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and both the self-test and the section 7 command pass. Paste the self-test output and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
