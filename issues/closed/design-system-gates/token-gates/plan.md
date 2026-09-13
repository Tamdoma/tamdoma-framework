# Plan: token-gates

## Decisions

- **D1 — One gate script, two modes.** New `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts` (TypeScript, run by the gate runner via `process.execPath`, same as `check-rendered-contrast.ts`). It imports `parseContrastTokens` from `../../test-audit-satellite-network/scripts/contrast-core` (cross-skill import precedent: `dev-anonymize-dom/test/carrier-reservation.test.ts`), which already enforces the full `semantic.colors.<scheme>.surface_foreground` contract — every scheme implied by `meta.theme_mode`, all three surfaces, all five roles, resolvable references, opaque surfaces, 4.5:1 minimum. No duplicated contrast math.
  - `--verify <tokens.yaml>`: parse + contract check + digest check. Exit 1 with `HALT: CONTRAST_SURFACE_FOREGROUND: <detail>` on contract failure, `HALT: CONTRAST_VERIFIED_STALE: <path>` on missing/mismatched digest.
  - `--stamp <tokens.yaml>`: same contract check first (refuses to stamp a failing file), then writes the digest into `accessibility.contrast_verified`.
  - `--self-test`: fixture run (D6).

- **D2 — `contrast_verified` becomes a digest stamp.** `accessibility.contrast_verified` is `sha256:<hex>` of the canonical JSON (sorted keys) of `{ theme_mode, primitive.colors, semantic.colors }`. Resolved values are covered because `semantic.colors` holds the surface/foreground references and `primitive.colors` holds the values they resolve to; any color-token change invalidates the stamp. The legacy list-of-pairs form (seen in consumer repos, e.g. dr-maintenance) is replaced on next stamp — nothing in the repo reads it as a list.

- **D3 — Gate registration.** Add one blocking script gate to `.claude/skills/design-create-design-system/verification-gates.json`:
  - `id: "token-contrast"`, `phases: ["*"]`, `type: "script"`, `script: "scripts/verify-token-contrast.ts"`, `args: ["--verify", "${deliverable_dir}/tokens.yaml", "${output_path}/05-design-system/tokens.yaml", "${design_system_path}"]`, `timeout_ms: 15000`.
  - The script resolves the first existing path among the args (covers brand-tokens `deliverable_dir`, satellite `[output_path]/05-design-system`, and targeted `design_system_path` as file or directory). If no arg resolves to an existing file, exit 0 (non-token dispatches like `tokens/color-system` alone are not gated). `phases: ["*"]` makes a stale `contrast_verified` fail at the dispatch that caused it, including targeted repair runs.

- **D4 — Subroutine instructions.** `finalize/brand-tokens.md` gains a Process step: after writing `tokens.yaml`, run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --stamp <output_path>/tokens.yaml`; a non-zero exit fails the subroutine. `finalize/satellite-tokens.md` gets the same step against `[output_path]/05-design-system/tokens.yaml` — required because the `per-site-design-system` phase dispatches satellite-tokens and the gate would otherwise fail every satellite run on a missing stamp (the original A85 defect site). `targeted/apply-change.md` Domain Notes gains: when the bounded edit changes any color token, re-run the script with `--stamp` against the tokens file and include it in `affected_files`.

- **D5 — Template and doc updates.** `kit/pattern-tokens-template.yaml` gains `contrast_verified: ""  # sha256 stamp written by verify-token-contrast.ts --stamp` under `accessibility`. `kit/design-system-template.md` and `kit/quickref.md` each get one line naming the stamp requirement so generated docs describe it.

- **D6 — Fixtures via `--self-test`.** The script's `--self-test` writes generated `tokens.yaml` fixtures under `.temp/token-contrast/` (generated, not stored — stored digests would drift). Cases: (a) complete stamped file → verify exits 0; (b) `surface_foreground` missing a role → verify exits 1 with `CONTRAST_SURFACE_FOREGROUND`; (c) palette edited after stamping → verify exits 1 with `CONTRAST_VERIFIED_STALE`; (d) `--stamp` on (b) refuses; `--stamp` on (c) then `--verify` passes. Wired as `test:token-contrast` in `package.json` and appended to `framework:verify:core`.

- **D7 — Hook test update.** `.claude/hooks/tests/verification-gates.test.ts` `runDesignSystemGatePhase` writes a minimal `tokens.yaml` that the new gate will reject in every phase. Update: the `validTokens` fixture becomes a complete stamped `tokens.yaml` (helper writes the file then runs the script's `--stamp`), and the phase-matching assertions become gate-id-specific — assert `satellite-tokens-schema` pass/fail events, not the absence of any `verification-gate-*` event, since `token-contrast` now emits pass events in `design-system` and `direct-mode`. `verification-gates.test.ts` is the owner file per the `remaining-module-tests` plan (keeps its name); the sibling leaf is in `implement` on a diverged branch, so this edit lands in the shared file and the sibling's fold applies on top at its merge.

## Read-first paths

- `issues/open/design-system-gates/token-gates/{brief,design}.md`
- `.claude/skills/design-create-design-system/subroutines/finalize/{brand-tokens,satellite-tokens}.md`
- `.claude/skills/design-create-design-system/subroutines/targeted/apply-change.md` and `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md` (contrast rule source)
- `.claude/skills/design-create-design-system/{verification-gates.json,kit/pattern-tokens-template.yaml,kit/design-system-template.md,kit/quickref.md}`
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (`parseContrastTokens`, `SchemeTokens`)
- `.claude/hooks/posttool/posttool-skill.ts` (`runVerificationGates`, `resolveTemplateValue`)
- `.claude/hooks/tests/verification-gates.test.ts` (`runDesignSystemGatePhase`, satellite gate block)
- `package.json` (`test:*` script conventions, `framework:verify:core`)

## Needed interfaces

- `parseContrastTokens(yaml.load(text))` → `ContrastTokenModel`; throws `Error` with the contract detail. Already exported.
- `js-yaml` `load` — already a dependency.
- `node:crypto` `createHash`, `node:fs` — stdlib.
- Gate arg templating: `${deliverable_dir}`, `${output_path}`, `${design_system_path}` resolve from handoff inputs/outputs; empty values are filtered by the runner.

## Ordered checklist

1. Write `scripts/verify-token-contrast.ts` with `--verify`, `--stamp`, `--self-test` (D1, D2, D6).
2. Add the `token-contrast` gate to `verification-gates.json` (D3).
3. Edit `finalize/brand-tokens.md`, `finalize/satellite-tokens.md`, `targeted/apply-change.md` (D4).
4. Edit `kit/pattern-tokens-template.yaml`, `kit/design-system-template.md`, `kit/quickref.md` (D5).
5. Update `verification-gates.test.ts` fixture + assertions (D7).
6. Add `test:token-contrast` to `package.json` and `framework:verify:core` (D6).
7. Run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test`, `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run skills:typecheck`-equivalent (`tsc -p tsconfig.skills.json` covers the new `.ts`).

## Verification

- `bun run hooks:parity` and `bun run contracts:verify` exit 0 (leaf checks).
- `bun run hooks:selftest` exits 0 — proves the updated gate-phase test passes with the new gate live.
- `bun run test:token-contrast` exits 0 — covers done-criteria 1–3 fixtures: missing foreground fails, stale-after-palette-change fails, corrected passes.
- `tsc --noEmit -p tsconfig.skills.json` exits 0 for the new script.
- Manual probe: `bun scripts/verify-token-contrast.ts --verify` on a fixture missing `surface_foreground.elevated` exits 1 naming the path; `--stamp` then `--verify` on a valid file round-trips.

## Open limitation

The stamp step in the three subroutines is an instruction an agent executes, not a hook-enforced write; an agent that skips `--stamp` is caught by the post-skill `--verify` gate (missing digest fails), so the failure is detected but reported at gate time rather than prevented inside the subroutine.

## Dependencies

None. `blocked-by: []`; no sibling leaf owns these files.
