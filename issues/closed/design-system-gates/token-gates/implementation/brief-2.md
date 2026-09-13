# Brief 2: gate registration, subroutine docs, hook test update

## 1. Goal

Register the gate, instruct the subroutines, update templates, and fix the hook test that the new gate affects (plan D3, D4, D5, D7). Depends on brief-1's script existing at `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`.

## 2. Acceptance criteria

1. `verification-gates.json` contains a blocking gate `token-contrast` with `phases: ["*"]`, `type: "script"`, `script: "scripts/verify-token-contrast.ts"`, `args: ["--verify", "${deliverable_dir}/tokens.yaml", "${output_path}/05-design-system/tokens.yaml", "${design_system_path}"]`, `timeout_ms: 15000`.
2. `finalize/brand-tokens.md` Process gains a step: after writing `tokens.yaml`, run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --stamp <output_path>/tokens.yaml`; non-zero exit fails the subroutine. `finalize/satellite-tokens.md` gains the same step against `[output_path]/05-design-system/tokens.yaml`.
3. `targeted/apply-change.md` Domain Notes gains: when the bounded edit changes any color token, re-run the script with `--stamp` against the tokens file and include it in `affected_files`.
4. `kit/pattern-tokens-template.yaml` gains `contrast_verified` under `accessibility` with a comment naming the stamp writer; `kit/design-system-template.md` and `kit/quickref.md` each get one line naming the requirement.
5. `bun run hooks:selftest` exits 0 — `verification-gates.test.ts` updated per D7: `runDesignSystemGatePhase`'s `validTokens` fixture is a complete stamped tokens.yaml (write a valid file, then stamp it by spawning the script's `--stamp`); the phase-matching test asserts on `satellite-tokens-schema`-specific behavior, not the absence of any `verification-gate-*` event (the new gate emits pass events in `design-system` and `direct-mode`).

## 3. Read-first list

- `issues/open/design-system-gates/token-gates/plan.md` D3, D4, D5, D7
- `.claude/skills/design-create-design-system/verification-gates.json` (existing gate shape)
- `.claude/hooks/posttool/posttool-skill.ts` lines ~160–200 (`resolveTemplateValue`, phase matching) — confirm arg resolution and `phases` semantics before editing the test.
- `.claude/hooks/tests/verification-gates.test.ts` lines ~39–78 (`runDesignSystemGatePhase`) and ~320–335 (phase-matching test) and ~657+ (satellite verifier block).
- The three subroutine files and three kit files listed in section 4.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/skills/design-create-design-system/verification-gates.json` — append gate object.
- `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` — one Process step + one Validation checkbox.
- `.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md` — same.
- `.claude/skills/design-create-design-system/subroutines/targeted/apply-change.md` — one Domain Notes bullet.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` — `contrast_verified: ""` line under `accessibility:` with comment.
- `.claude/skills/design-create-design-system/kit/design-system-template.md`, `kit/quickref.md` — one line each.
- `.claude/hooks/tests/verification-gates.test.ts` — fixture + assertions per criterion 5. The fixture tokens.yaml must satisfy `parseContrastTokens`: `meta.theme_mode`, `semantic.colors.<scheme>.{surface,surface_foreground}` complete, ratios ≥ 4.5. Copy the shape from `schemeYaml` in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (~line 344). Stamp it by `spawnSync(process.execPath, [scriptPath, '--stamp', tokensPath])` inside the helper before running the hook.

## 5. Do-not, reasons and exceptions

- Do not rename or restructure `verification-gates.test.ts` — a sibling leaf owns the file's fold; only the minimal fixture/assertion edits.
- Do not add blueprint Phase Contracts rows or edit `docs/validation.md` — out of leaf scope.
- Do not edit `verify-token-contrast.ts` — brief-1 owns it; a defect there is a mismatch return.
- Do not commit anything under `issues/`.
- Mismatch → return evidence to B; exception is a revised brief from B.

## 6. Ordered steps

1. `verification-gates.json` gate entry (criterion 1).
2. Three subroutine edits (criteria 2–3).
3. Three kit edits (criterion 4).
4. `verification-gates.test.ts` fixture + assertion update (criterion 5).
5. Run `bun run hooks:selftest` — must exit 0.
6. Run the changed-test command from section 7.

Advisory size: ~7 files, under 30 turns.

## 7. Commands

`AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d` then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1–5 verified with pasted output; `bun run hooks:selftest` output is the key evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
