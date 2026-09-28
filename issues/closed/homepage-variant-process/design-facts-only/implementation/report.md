# Implementation report: design-facts-only

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c` (commit `661df5789`)
Head: `64843ba83` ("design-facts-only: cut design system to client facts, advisory taste rules")
Mode: delegated, 6 sequential workers (briefs 1-6), plus one direct B edit (INDEX severity prose).

## Changed files and reasons

Design-system kit (worker 1):
- `kit/pattern-tokens-template.yaml`: deleted `motion:` block and `google_fonts_url`; added `client_fonts {assets_root, fonts[]}` with commented 10-field entry; `font_family` heading/body only for client-supplied roles; photo block client-rules-only, no example values.
- `subroutines/tokens/typography-scale.md`: rewrite to record client fonts from any source + operator-tooling system mode.
- `kit/quickref.md`: typography + photo lines match.
- `kit/design-system-template.md`: 3.2 client-font delivery facts; 4.5 motion table deleted (`data-animate` paragraph kept, not a token).

SKILL.md (worker 2):
- `design-create-design-system/SKILL.md`: aesthetic prose deleted; DNA/motion references gone; Step 4 records from brand guidelines + assets, none when none supplied; Step 4.5/media_path/checklists client-rules-only.

Contract + audit surfaces (worker 3) + B edit:
- `_principles/principles-design.md`: function-only rewrite; Fidelity section byte-identical.
- `impeccable-design-contract/INDEX.md`: five rules advisory in table + YAML; B added one advisory line to Severity Contract prose.
- `rules/{side-tab,gradient-text,ai-color-palette,overused-font,gray-on-color}.md`: advisory frontmatter; overused-font body exempts `client_fonts` families.
- `test-audit-design-impeccable/SKILL.md`: advisory row = loaded, reported, never blocks.
- `test-audit-deliverable/libraries/rules/design.md`: Google rules rewritten to client-font delivery checks.
- Both `visual-validation.md`: typography rows say design-system client fonts.

Runner (worker 4):
- `test/run-fixtures.ts`: `Severity` gains `advisory`; `client-fonts.json` exemption for overused-font; `schemaDriftBlocks` replaces `hardFailBlocks`; smoke uses stem-named content-verify; smoke list adds single-phase + phase-triple; in-memory misnamed-triple inverted case; smoke result renamed `smoke-<family>-audit`.

Fixtures (worker 5):
- `fixtures/{02,07,08,09,11}/expected.json`: `blocking: false`, ids kept; `fixtures/INDEX.md` purpose lines updated.
- New `fixtures/15-client-font-exempted/` (Inter listed, no finding) and `16-client-font-unlisted/` (advisory finding).
- New `test/blueprint-fixtures/single-phase.md` and `phase-triple.md`.

Contrast gate (worker 6):
- `scripts/verify-token-contrast.ts` self-test only: failing-pair verify+stamp refusal cases, operator-tooling stamp+verify pass cases; gate functions byte-untouched.

## Commands run with results

- `bun run test:audit-design-impeccable` → 30/30 PASS, exit 0. Log: `.temp/homepage-variant-process/design-facts-only/audit-fixtures.log` (in worktree).
- `bun run test:token-contrast` → `[PASS] token-contrast fixtures verified`, exit 0.
- `bun run skills:scan` → compliant=82, failures=0, exit 0.
- `bun run contracts:verify` → `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` outputs_written warnings, untouched by this leaf).
- `bun run hooks:verify` → all scans PASS including image-prop-wiring, exit 0.
- Owned-files Google grep (7-pattern brief list over design-system skill, deliverable design.md, both visual-validations, principles) → zero matches, exit 1.
- `git diff` on the three density-capped rule files → empty.
- `grep motion:` on tokens template → only `reduced_motion:` remains.

## Known limitations

- L1 (plan): photo instruction wording verified by reading owned lines, not by script.
- Fixture dirs keep historical `hard-fail-*` names; expectations are now advisory non-blocking.
- Brief-1 `photo_treatment` shape is a `rules[]` list (`name`, `value`, `source`); no downstream consumer of the block exists in owned files.

## Unverified criteria

None. All 18 brief criteria verified: C1-C11 per plan mapping, including edge cases (Inter listed/unlisted, operator-tooling tokens pass, no-rules-no-block by read-check) and negative cases (failing contrast pair, schema drift, misnamed triple).
