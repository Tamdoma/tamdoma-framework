# Report: client-skill-verify

Serial-solo implement (single unit, no workers). Mode: `implement: subagents` + one unit per plan → A implemented.

## Base and head

- `AKROGON_BASE`: `d96cde15e4dd56df4be5aad6db93b954631658f8`
- Prior reviewed head: `a3de967fb0` — `chore: remove framework self-test commands from client skill text`
- Committed head (check.fix F1): `4f6e0e841d` — `chore: remove residual framework self-test lines (check.fix F1)`
- Refreshes: `git fetch origin` + `git rebase origin/main` after each commit → already up to date; branch did not move. Prior base `d96cde15e4`, handed-off base `d96cde15e4`, handed-off head `4f6e0e841d`.

## Report-head grep (criterion 1 proof P1)

`find .claude/skills -type f \( -name "SKILL.md" -o -path "*/kit/*.md" -o -path "*/references/*.md" \) -print0 | xargs -0 grep -nE "bun run test:|bun test |hooks:typecheck|hooks:verify|framework:verify|skills:scan"` at `a3de967fb0` — exactly the five framework-scoped lines, all ending "from the framework repository":

```
.claude/skills/design-create-components/SKILL.md:203: ... `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.
.claude/skills/design-create-mockup/SKILL.md:232: ... `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.
.claude/skills/dev-build-astro/SKILL.md:494: ... `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.
.claude/skills/meta-create-skill/SKILL.md:154: ... `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.
.claude/skills/test-audit-technical-seo/SKILL.md:455: ... `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.
```

`check skill-verify-grep-p1: 0 implementation/check-skill-verify-grep-p1-1794997769963-1500794.log`

## Bun-executed test sweep (proof P2)

`find .claude/skills -type f \( -name "SKILL.md" -o -path "*/kit/*.md" -o -path "*/references/*.md" \) -print0 | xargs -0 grep -nE "bun (run test:|test |[^ ]*\.test\.|[^ ]*/test/|[^ ]*run-fixtures)"` at `a3de967fb0` — one hit, the recorded limitation:

```
.claude/skills/dev-cf-domain-purchase/SKILL.md:146:- [ ] Library self-test passes: `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` exits 0.
```

`check skill-verify-grep-bun2: 0 implementation/check-skill-verify-grep-bun2-1794997769963-1500796.log`

Superseded on `4f6e0e841d`: the corrected P2 (`skill-verify-grep-bun3`, `/tests?/` plural included) returns zero hits — the domain-purchase line above and `meta-create-extension:122,153` are removed. See check.fix section.

## Changed files

| File | Change |
|---|---|
| `.claude/skills/write-satellite-content/SKILL.md` | `## Verification` reduced to the `run-verification-gates.ts --handoff $ARGUMENTS` line (criterion's gates step kept). |
| `.claude/skills/design-bootstrap-image-slots/kit/quickref.md` | `## Verification` section deleted (commands + `pipeline-contract.test.js` sentence). |
| `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` | `Verification:` intro + 5-line bash block deleted. |
| `.claude/skills/cast-satellite-status-report/SKILL.md` | Checklist line `bun run test:cast-satellite-status-report` deleted. |
| `.claude/skills/cast-draft-changelog/SKILL.md` | Checklist line `bun run test:cast-draft-changelog` deleted. |
| `.claude/skills/test-audit-satellite-network/SKILL.md` | Checklist line `bun run test:audit-satellite-network` deleted. |
| `.claude/skills/test-audit-satellite-network/kit/quickref.md` | `## Test Harness` renamed `## Fixture Coverage`; bash block + fixture-description prose removed; halt-code table kept. |
| `.claude/skills/arch-define-entity/kit/quickref.md` | `bun test ./.claude/skills/arch-define-entity/test` paragraph+block removed; Leaf 9 dependency check kept (schema probe, not a framework self-test). |

No test files changed; no `Test-Change:` trailer required. Human docs: none affected (no doc references the removed commands).

## Commands run

| Command | Commit | Result |
|---|---|---|
| `git fetch origin` + `git rebase origin/main` | pre-edit | up to date; `AKROGON_BASE=d96cde15e4` |
| `akrogon run-check --name skill-verify-grep-p1 -- <P1>` | `a3de967fb0` | 0; 5 expected hits (above) |
| `akrogon run-check --name skill-verify-grep-bun2 -- <P2>` | `a3de967fb0` | 0; 1 expected hit (above) |
| `akrogon run-check --name skills-scan -- bun run skills:scan --json` | `a3de967fb0` | 0; empty violations/findings/regressions/orphans/errors (`implementation/check-skills-scan-1794997772717-1501213.log`) |
| `akrogon verify` | `a3de967fb0` | `verify leaf a3de967fb0ac7fe6bc267ae1083de2dd34acc426: green` |

Planning-era base evidence (kept): `check-skill-verify-grep-p1-1794997684314-1475020.log` (21 hits), `check-skill-verify-grep-bun2-1794997676736-1472046.log` (9 hits). An earlier loose P2 variant (`check-skill-verify-grep-bun-1794997671630-1471106.log`) matched `test-*` skill-name prefixes; the plan's tightened pattern is the recorded command.

## Done-criteria

1. **Pass** — on `4f6e0e841d`: P1 shows only the five framework-scoped lines; corrected P2 shows zero bun-executed test invocations; `skills:scan` green; `write-satellite-content` `## Verification` ends with the `run-verification-gates.ts` step. Reviewing seat reads the changed sections in the diff (8 files at `a3de967fb0` + 2 at `4f6e0e841d`).

## check.fix F1 repair (2026-11-18)

B's F1: criterion 1's named file classes cover `dev-cf-domain-purchase/SKILL.md` and `meta-create-extension/SKILL.md`, which still told runs to execute `test/run-fixtures.ts` and `hooks/tests/test-extension-verify-gates.ts` (the latter nonexistent); B also corrected P2's `/test/` pattern to `/tests?/` for the `bun .../tests/test-*.ts` spelling.

- Plan correction first: `plan.md` D9 and C2 revised — a criterion's named file classes are the leaf's owned surface when the criterion demands a change there, and the design's E-correction supplies the design-side rule putting a skill's own test-file line in scope; the Owned list omission was a design authoring gap. P2's pattern corrected to `/tests?/` with expectation zero hits. `subroutines/finalize/write-definition.md:58` stays outside the criterion's classes.
- Repair commit `4f6e0e841d`: `dev-cf-domain-purchase/SKILL.md` −1 line (fixture checklist item); `meta-create-extension/SKILL.md` −11 lines (`## Inline Verification` section + its checklist item).
- Proof on `4f6e0e841d`:
  - `akrogon run-check --name skill-verify-grep-bun3 -- <corrected P2>` → no output (zero hits; run-check exit 123 = xargs-propagated grep exit 1). `check skill-verify-grep-bun3: 123 implementation/check-skill-verify-grep-bun3-1794998066832-1671064.log`
  - `akrogon run-check --name skill-verify-grep-p1 -- <P1>` → 0; same five framework-scoped lines. `check skill-verify-grep-p1: 0 implementation/check-skill-verify-grep-p1-1794998070350-1675134.log`
  - `akrogon run-check --name skills-scan -- bun run skills:scan --json` → 0, empty findings. `check skills-scan: 0 implementation/check-skills-scan-1794998070482-1675136.log`
  - `akrogon verify` → `verify leaf 4f6e0e841de39e7d9a1140eb4ab41c91333dcbcd: green`

## Limitations / notes for review

- ~~`dev-cf-domain-purchase/SKILL.md:146`~~ removed in `4f6e0e841d` under F1; corrected P2 shows zero hits.
- `meta-create-extension/subroutines/finalize/write-definition.md:58` still references the nonexistent `test-extension-verify-gates.ts`. Subroutine files are outside criterion 1's named classes; real follow-on material.
- Brief proof said "only the two framework-scoped lines"; head carries five (plan C1 — the brief's two plus `design-create-components:203`, `design-create-mockup:232`, `dev-build-astro:494`, all design-locked). Proof asserts five.
- Framework-defect backstop unchanged: `akrogon verify` green on this head; merge verify runs `framework:verify` on every framework commit.
