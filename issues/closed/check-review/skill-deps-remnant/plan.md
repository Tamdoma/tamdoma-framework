# Plan: skill-deps-remnant

Leaf: delete `.claude/hooks/validation/validate-skill-deps.ts` (unimported, unregistered) and correct `.claude/skills/AREA.md` line 33, which claims hooks block skill invocations on `skill-dependencies.yaml` or the shape contract. Serial-solo: every wave holds one unit, A implements.

## Read-first paths

- `docs/reference-index.md` — grounding index.
- `.claude/skills/AREA.md` — the line being corrected (line 33 under `## Non-obvious patterns`).
- `.claude/hooks/index.ts` — imports each validation module by name (lines 27-43); `validateSkillDeps` is absent.
- `.claude/settings.json` — registers `index.ts` plus named pretool/posttool/userprompt files only.
- `.claude/workflow/AREA.md` — line 14: `skill-dependencies.yaml` is generated, never hand-edited.
- `package.json` — `skills:scan` and `sections:scan` inside `framework:verify:cheap` (line 182); `generate:deps` regenerates the yaml.
- `learnings/LESSONS.md` — no active lesson matches this leaf's mechanism (unreached guard deletion + doc correction).

## Decisions

- D1: Delete `.claude/hooks/validation/validate-skill-deps.ts` outright. Verified at HEAD `cafcde7`: no import in `.claude/hooks/index.ts`, no registration in `.claude/settings.json`, no `package.json` script or test names it; `grep -rlnE "validate-skill-deps|validateSkillDeps" --exclude-dir=issues .` returns only the file itself. No folder-based loading exists.
- D2 (corrected 2026-11-13, operator decision on review-B F1): Replace AREA.md line 33 with: "- `bun run skills:scan` and `bun run sections:scan` run inside `framework:verify:cheap`; `bun run generate:deps` regenerates `.claude/workflow/skill-dependencies.yaml`, and `contracts:verify` inside `framework:verify:cheap` checks that it is current." This names as checks only commands that run, and names the existing freshness check. It must not name `check-skill-deps-sync.ts` — that file is named by no `package.json` script or other file (design, confirmed at HEAD). Previous D2 claimed "nothing checks that it is current", which review-B F1 proved false: `contracts-verify.ts` compares the committed yaml against the regenerated expected yaml and exits 1 when stale.
- D3: Add no test file (design: no vanity tests). Criterion 1 proves by repo search plus `bun run hooks:typecheck`; `tsconfig.hooks.json` includes `.claude/hooks/**/*.ts`, so the typecheck still runs over the validation folder after deletion. Criterion 2 proves by the corrected line's stable fragments and the `package.json` scripts they name. Both proof commands are direct invocations needing no new machinery.
- D4 (corrected 2026-11-13, review-B F1): What still catches the failure the deleted validator was written for (a stale or hand-edited `skill-dependencies.yaml`): `contracts:verify` inside `framework:verify:cheap` — `contracts-verify.ts:1289-1307` regenerates the expected yaml from live skill contracts, normalizes, compares, and exits 1 printing `Run: bun run generate:deps` when stale. `.claude/workflow/AREA.md:14` records the file is generated, never hand-edited; the new AREA.md line names the check. Signpost "a guard goes with the part it guarded" is satisfied — the freshness check lives in `contracts:verify`, not the deleted validator.

No `Open for the plan:` questions in the design. No credentials named (`akrogon status` env_names: [], no Missing lines). Brief/design agree; no conflicts.

## Interfaces needed

None new. No code added; no exports consumed.

## Wave checklist

### Wave 1 — serial-solo

- U1: Delete `.claude/hooks/validation/validate-skill-deps.ts`; replace `.claude/skills/AREA.md` line 33 per D2.
  - Owns: `.claude/hooks/validation/validate-skill-deps.ts` (delete), `.claude/skills/AREA.md` (one line).
  - Shared test resources: none. Prerequisites: none.

Docs: `.claude/skills/AREA.md` is the leaf's own change. No other agent or human doc is affected — `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` repeat neither the false claim nor the filename (verified by search).

## Verification

### Criterion 1: `validate-skill-deps.ts` is gone and no file outside `issues/` names it

- Proof command: `akrogon run-check --name c1-deps-remnant -- sh -c 'test ! -f .claude/hooks/validation/validate-skill-deps.ts && ! grep -rlnE "validate-skill-deps|validateSkillDeps" --exclude-dir=issues .'`
- Validation (design-named): `akrogon run-check --name c1-typecheck -- bun run hooks:typecheck` — the typecheck still covers `.claude/hooks/**/*.ts` after deletion.
- Observes: real boundary — filesystem state and full-repo reference set, before (file exists, AREA.md references it by concept) and after (file absent, zero references). Catches: deletion left incomplete or a stale reference added elsewhere in the diff.
- Red at planning: `check c1-deps-remnant: 1 .../check-c1-deps-remnant-1794602141505-3315040.log` (silent refusal: file still exists).
- Size: seconds. Rerun trigger: any change under `.claude/` in the leaf diff.

### Criterion 2 (amended 2026-11-13, operator decision on review-B F1): AREA.md no longer says hooks block skill invocations, names as checks only scans that run, and names `contracts:verify` inside `framework:verify:cheap` as the check that `skill-dependencies.yaml` is current

- Proof command correction under the `plan.synthesis` proof-command rule:
  - Old command: `sh -c '! grep -q "block skill invocations" .claude/skills/AREA.md && grep -qF "run inside \`framework:verify:cheap\`" .claude/skills/AREA.md && grep -qF "nothing checks that it is current" .claude/skills/AREA.md && grep "\"framework:verify:cheap\"" package.json | grep -q "skills:scan" && grep "\"framework:verify:cheap\"" package.json | grep -q "sections:scan"'`
  - New command: `akrogon run-check --name c2-area-line -- sh -c '! grep -q "block skill invocations" .claude/skills/AREA.md && grep -qF "run inside \`framework:verify:cheap\`" .claude/skills/AREA.md && grep -qF "contracts:verify" .claude/skills/AREA.md && grep "\"framework:verify:cheap\"" package.json | grep -q "skills:scan" && grep "\"framework:verify:cheap\"" package.json | grep -q "sections:scan" && grep "\"framework:verify:cheap\"" package.json | grep -q "contracts:verify"'`
  - Reason: the criterion's observable result was amended by operator decision; the old command enforced the false "nothing checks" phrase, which cannot appear in a true line.
  - Equivalence guard evidence: same observation surface (AREA.md plus the `framework:verify:cheap` entry in `package.json`); a deliberate break still fails — removing `contracts:verify` from AREA.md fails the third clause, removing it from cheap fails the last clause, restoring "block skill invocations" fails the first; the new command runs strictly more of the same kind of assertions (adds two greps, drops one).
- Observes: the rendered AREA.md text (old claim absent, scan claim and `contracts:verify` naming present) and that `framework:verify:cheap` in `package.json` really contains `skills:scan`, `sections:scan` and `contracts:verify`, so the line names only checks that run. Catches: a rewrite that keeps the false claim, drops the freshness-check naming, or names a check that does not run.
- Red at planning: `check c2-area-line: 1 .../check-c2-area-line-1794602148505-3315346.log` (old line still present, new fragments absent).
- Size: seconds. Rerun trigger: any change to `.claude/skills/AREA.md` or `package.json` in the leaf diff.

### Condition checks (decision vs. done-criterion)

- D1 vs. C1 "no file outside issues/ names it": reachable break if the diff added a comment or doc naming `validate-skill-deps.ts`. Case: the C1 proof command itself greps the whole tree minus `issues/` — a new naming anywhere fails it. Recorded red above.
- D2 vs. C2 "names as a check only commands that run" (amended): reachable break if the new line names `check-skill-deps-sync.ts` or another non-running file as a check. Case: the C2 command requires the literal fragments `run inside \`framework:verify:cheap\`` and `contracts:verify` plus package.json containing `skills:scan`, `sections:scan` and `contracts:verify` inside cheap; a line naming an extra check while dropping the required fragments fails it, and a stale `contracts:verify` claim fails the last clause. Traced: no further condition — the criterion locks observable text, and the command observes exactly that text's key claims.
- D2 vs. C2 "names contracts:verify as the freshness check" (amended): the `grep -qF "contracts:verify"` clause on AREA.md is the direct observation; `contracts-verify.ts:1289-1307` is the live mechanism the named check runs.
- D3 vs. C1 "typecheck still runs": `hooks:typecheck` glob-includes `.claude/hooks/**/*.ts`; deletion cannot empty it (26 sibling validators remain). No condition D3 can break; the c1-typecheck run observes it.
- `generate:deps` regeneration claim: verified at HEAD — `package.json:188` maps `generate:deps` to `generate-skill-deps.ts`, and `.claude/workflow/AREA.md:14` states the generated-never-hand-edited fact. No new condition.

## Open limitation

`contracts:verify` already checks that `skill-dependencies.yaml` is current — the earlier "gap" recorded here was wrong (review-B F1, operator-amended 2026-11-13). Remaining limitation: `check-skill-deps-sync.ts` stays unregistered and unreached (design: recorded, out of scope). The `skill-size` mismatch (contract text vs. `checkSize` 500 refusal) stays Off route per CHART.md.

## Cost lines

No paid or live launches this pass. Criterion proof runs are local commands only.
