# Review A: sanctioned-register

Base: f64ac900b7534813c950a98f776d4aea72f36696
Reviewed head: b764ed163 (sanctioned-register: per-workspace sanctions.yaml downgrades gated findings to WARN)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected.

## Scope reviewed

9 files: new `sanctions.md` schema doc, new `sanctions-register/index.js` resolver + `scripts/verify-fixtures.js`, `verify-composition-coverage.js` sanctions pass, `test-verify/SKILL.md` step, `anti-ai-design-smell.md` step 9 + checklists, `test-audit-design-impeccable/SKILL.md` checklist line, `verification.md` Sanctions section, `package.json` script. No AREA.md in the diff — area check vacuous.

## Criteria verification

1. **Schema doc (criterion 1):** `.claude/skills/_shared/schemas/sanctions.md` has `name: sanctions-v1`, `type: schema`, version, description; documents canonical `.spec/workspaces/<workspace>/sanctions.yaml` + root fallback, `$schema`, `sanctions[]`, all five required fields, exact-or-`*` matching, downgrade-never-suppress, hand-written only. Format matches `team-data.md`/`forms-config.md`.
2. **Resolver + consumers (criterion 2):** `index.js` is plain CommonJS, `js-yaml` is an installed dep (4.1.1). `loadSanctions` resolves spec root per brief-1 spec (env override → cwd walk-up for `.claude/workflow/orchestrator.md` → `.spec`), reads `workspace:` from `state.md` frontmatter, missing file → empty register, malformed → `SANCTIONS_REGISTER_INVALID`. `matchSanction` = exact rule_id + exact/`*` scope. CLI prints `{matched, entry}`, exit 2 on malformed. Gate partitions coded+scoped violations only; sanctioned move to warnings with `[SANCTIONED <rule_id> <scope> — <authority>: <justification>]` prefix and land in `sanctions.applied[]`; malformed register pushes a violation (fail-closed). test-verify Step 3 and anti-ai-design-smell step 9 instruct the CLI consult with correct rule_id/scope, never-downgrade list, and malformed-register halt. No suppression path anywhere.
3. **Precedence doc (criterion 3):** `verification.md` "Sanctions" section covers all five required points in 6 lines.
4. **Fixtures (criterion 4):** ran `verify-fixtures.js` — all three cases pass (matched → exit 0 + SANCTIONED/authority/justification; absent → non-zero + COMPOSITION_CONTRACT; malformed → non-zero + SANCTIONS_REGISTER_INVALID). Fixture's `conditional: true` section correctly isolates the single COMPOSITION_CONTRACT violation (verified against `customSectionExpectsStructuredEntry`).

## Checks run

- `node .claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` → PASS
- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → ok (pre-existing warnings only)
- `bun run skills:scan` → compliant=78, failures=0
- `bun run hooks:selftest` → 1455 pass, 0 fail
- Sibling fixture suites (brief-2 step 5): section-content-purity, n1-content-source, canonical-dataSource → all PASS

## Notes (non-blocking)

- Spec-root resolution omits `repo-paths`' `CLAUDE_PROJECT_DIR`/`__dirname` fallbacks — brief-1 specifies env-override + cwd walk-up exactly, so this is spec-faithful, not a defect.
- `codePattern` takes the first `UPPER_SNAKE_CASE` token; with the required scope-prefix anchor, no current violation format puts a non-code uppercase token first. Speculative only.

## Findings

None.

## Verdict

ready

## Merge rebase conflict (2026-09-13)

Rebase target: `origin/main` = `98560a552554c4b1e9525dedce96a326aa27b787`

Conflicting files:
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — content conflict (UU)
- `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` — modify/delete (DU): upstream commit `247b6640f` ("impeccable-pass-two: remove pass-2 subroutine and halt from design audit") deleted the file; this leaf modified step 9 + checklists + HALT conditions.

Unfinished rebase preserved in the leaf worktree for B. The sanctions consult in step 9 was anchored to a subroutine upstream removed; repair must decide where the impeccable-audit sanctions consult now lives (or whether it is dropped) and re-apply the SKILL.md checklist line against the new upstream file.

## Re-check after check.fix (round 1)

Rebase baseline: `98560a552` (origin/main). New reviewed head: `aadfaff6f`.

Repair delta vs prior head `b764ed163`: `anti-ai-design-smell.md` dropped (upstream deleted it in `247b6640f`); the sanctions consult moved into `test-audit-design-impeccable/SKILL.md` step 8 where upstream inlined the subroutine's procedure. Never-downgrade list correctly updated — pass-2 HALTs removed (pass 2 no longer exists upstream), `RULE_SCHEMA_MISMATCH` and `MISSING_INPUT` retained. Checklist line and `VALIDATION_BLOCKED: ... sanctions register invalid` HALT added. All other 7 leaf files byte-identical to the reviewed head.

Earlier findings: none to confirm (initial verdict was ready).

Checks on rebased head: `verify-fixtures.js` PASS; `hooks:parity` 36/0; `contracts:verify` ok (pre-existing warnings); `skills:scan` 78 compliant, 0 failures; `hooks:selftest` 1461/0.

No defects introduced by the repair. Verdict: ready.
