# Implementation report: section-field-authority

Base: `57cd18490cd43abcaa2ee140627725bfb8bbb7a1` (AKROGON_BASE; refresh after the last unit was a no-op — `origin/main` unchanged, no moves recorded).
Committed head: `b9f896ae70280bef39d815f88f47a57016c69053` on `section-field-authority`.

Resumed pass: the prior pass died after the test-first commit `a20d933064` and sub-briefs were written; all three workers ran in wave 1 (delegated mode, ≤3), each in its retained worktree.

## Commits landed on the lane

1. `a20d933064` — test: criterion fixtures (fail-first), runner `pageFiles` input (`Test-Change:` trailer).
2. `5295931568` — U1 product commit: `section-contract.js` (`outsidePropsOf`, bound/unbound split in `requiredSectionFieldErrors` and `propsOnlyFieldErrors`, hero-eyebrow check + `componentSource` param + `hero-render-scan` import deleted).
3. `850486d7a5` — U2 cherry-pick of worker commit `c504fb6f57`: gate lane + docs.
4. `b9f896ae70` — U3 cherry-pick of worker commit `c37ab35d5f`: 10 hero-eyebrow purity fixtures deleted as one batch, purity runner's component-materialization removed (`Test-Change:` trailer).

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `binding.shown` is the naming authority for bound sections (D1); new `outsidePropsOf(binding)` mirrors `candidate-binding.js:605-615` all-or-nothing validity, `shownFieldErrors` exempts declared-outside props (D2); `propsOnlyFieldErrors` returns shown-only when bound, `stats (count=0)` rename scoped to the unbound `role !== 'shown'` branch (D3); `HERO_H1_EYEBROW_DUPLICATION` machinery deleted outright (D4).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — anti-shadow block, `checkAliasShadowPatterns` import, `componentSourceFor`, `componentFileFor` import, `--component-root` plumbing, `componentSource:` call-site arg removed; header items reworded (D4).
- `.claude/skills/dev-build-astro/scripts/lib/composition/alias-shadow.js` — deleted (V2 P7; sole importer was the gate).
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — optional `fixture.pageFiles` map materializes `.astro` pages for the alias case (D5).
- `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` — component-materialization block and `--component-library-path`/`--component-root` forwarding removed; no surviving fixture uses `component` (D6).
- `test/section-required-fields/` — 8 new fixtures (the planned fail-first set). `test/section-content-purity/` — 10 hero-eyebrow fixture dirs deleted as one batch: all were proxies for the deleted `HERO_H1_EYEBROW_DUPLICATION` check; no kept check loses coverage (disclaimer fixtures, `fail-n1-duplicate-body-strict`, `fail-custom-shown-*` family remain).
- Docs (D7): `dev-build-astro/verification-gates.json`, `.claude/docs/validation.md`, `dev-build-astro/kit/contracts.md`, `write-content/kit/contracts.md` (gate clause dropped; H1-hygiene style rule kept verbatim), `content-extraction.md` (props-only bullet + Step 3c), `_shared/schemas/section-shape-contract.md` (`required_fields` gates unbound sections only).
- `extract-template-family.ts` — no edits needed; it calls the two `*FieldErrors` functions and inherits the bound/unbound split, as plan D8/Interfaces predicted.

## Commands run, results, artifacts

| Command | Result | Wall time | Artifact |
|---|---|---|---|
| `node …/verify-section-required-fields-fixtures.js` (U1 worktree, post-U1) | exit 1 — only `pass-custom-alias-fallback` red on the alias lane (U2 not yet landed) | seconds | `check-section-required-fields-1794940132157-3758321.log` |
| `node …/verify-section-content-purity-fixtures.js` (U1 worktree) | exit 1 — expected: hero fixtures no longer emit the deleted code (U3 deletes them) | seconds | `check-section-content-purity-1794940138894-3760503.log` |
| `bun run test:extract-template-family` (U1) | green | seconds | `check-extract-template-family-1794940165320-3767286.log` |
| `bun test ./.claude/hooks/tests/heading-only-extraction.test.ts` (U1) | 3 pass 0 fail | seconds | `check-heading-only-extraction-1794940168088-3771379.log` |
| required-fields runner (U2 worktree, pre-U1) | exit 1 — no `Alias-chain` violations; `pass-custom-alias-fallback` passed; other reds were pre-U1 semantics | seconds | `check-section-required-fields-1794940202640-3783638.log` |
| `bun run test:section-content-purity` (U3) | green, 6 surviving fixtures | seconds | `check-purity-fixtures-1794940073265-3729784.log` |
| required-fields runner (U3 worktree) | exit 1 — only the fail-first fixtures red (expected) | seconds | `check-required-fields-1794940078808-3731024.log` |
| required-fields runner on lane after U1+U2 | **green — all 34 fixtures pass** | seconds | `check-land-u2-required-fields-1794940269533-3806207.log` |
| purity runner on lane after U3 | green — 6 fixtures | seconds | `check-land-u3-purity-1794940275637-3807050.log` |
| `test:n1-content-source` + `test:composition-rules` + `test:extract-template-family` + heading-only test | all green (`fail-n1-duplicate-body-strict`, `props-only-item-field-negative`, `shown-unbound-negative` pass) | ~1 min | `check-support-suites-1794940291401-3807810.log` |
| `akrogon verify` (fresh checkout, committed head `b9f896ae70`, base `57cd18490c`) | `verify leaf b9f896ae70…: green` | ~7 min (19:24→19:31; setup log `check-setup-1794940302113-3809978.log`) | receipt `/home/ivan/.akrogon/verify-passes/9ae855dd-b863-43c1-ae98-7b2ecf3dbd34/record.yaml` |

Pre-implementation red evidence: `check-plan-red-section-required-fields-1794939745189-3487663.log` (recorded in plan.md); recheck on lane `check-u1-red-recheck-1794940010207-3708105.log`.

## Done-criterion proof

- **C1** (shown props = authority; missing shown prop still fails): `pass-custom-shown-props-authority` red at base (`SECTION_FIELD_EMPTY:...:hero:heading`), green on head. Fail arms green: `fail-custom-shown-unbound`, `fail-custom-shown-props-authority-missing`, plus `fail-custom-hero-empty` (unbound role-required kept).
- **C2** (outside-declared empty list passes; undeclared fails): `pass-custom-outside-empty-list`, `pass-custom-outside-ref-empty` red at base, green on head. Fail arms: `fail-custom-outside-undeclared-empty`, `fail-custom-outside-malformed-empty` green.
- **C3** (alias `||` and eyebrow-prefixed H1 pass; N1 kept): `pass-custom-alias-fallback` red at base (`Alias-chain shadow`), green on head; `pass-custom-hero-eyebrow-prefix` red at base (`HERO_H1_EYEBROW_DUPLICATION`), green on head. Kept check deliberate break: `fail-n1-duplicate-body-strict` still fails strict — green fixture in `test:n1-content-source`.

## Grants / costs

Paid-call grants: 0 used — design grants no paid call; all three workers ran on the `pi` harness (`devin/swe-2-max`), no paid session reached. Model-facing inputs changed: none — all edits are mechanical gate code, fixtures and doc text; no recording replayed (plan Notes).

## Known limitations and unverified criteria

- Bound props-only sections no longer verify stats item `value`/`label` names — that was a name pin dropped under locked design 4a; the writer's component contract owns item shape (carried from plan.md Notes).
- During the U1-only window `fail-custom-hero-custom-title-impure` reported `SECTION_FIELD_EMPTY` instead of the deleted code; moot after U3 deleted that fixture.
- Unverified criteria: none — all three criteria proved on the committed head; `checks.cheap` green via `akrogon verify`.
