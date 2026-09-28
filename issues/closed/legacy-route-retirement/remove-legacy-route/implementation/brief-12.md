# Brief 12 (repair): selftest fallout from deleted v1 manifest/skill

## 1. Goal

Repair the 10 `hooks:selftest` failures caused by deleting
`seo/blueprints/satellite-network.md` and the `dev-anonymize-dom`
skill. All 6 files pass at base `c52e78ff5`; all failures are
expectation/fixture references to the deleted manifest or skill.

## 2. Numbered acceptance criteria

1. `blueprint-checkpoint-cadence.test.ts` 2/2 pass:
   `production blueprint checkpoint cadence matches the reviewed exact
   sets`, `checkpoint audit accounts for every blueprint source
   including non-production fixtures`. Pasted failure:
   `blueprint source inventory drift` — live sources no longer include
   the v1 manifest while `EXPECTED_CHECKPOINTS` still does.
2. `blueprint-phase-split.test.ts` 5/5 pass: `(c)`, `(d)`, `(e)`.
   Pasted failure: `Expected seo/satellite-network to resolve` from
   `ENUMERATED_BLUEPRINTS`.
3. `blueprint-resolution.test.ts` 9/9 pass:
   `shipped blueprint scope partitions remain explicit`. Pasted
   failure: `named-scope blueprint population changed` —
   `seo/satellite-network` missing from live
   `EXPECTED_NAMED_BLUEPRINTS`.
4. `handoff-resolver.test.ts` 51/51 pass:
   `CLI carries satellite blueprint phase inputs into deploy handoff`.
   Pasted failure: `Should carry satellite deploy_mode / Expected:
   "satellite" / Received: undefined` (the v1 `per-site-deploy`
   inputs are gone; v2 `network-deploy` carries
   `deploy_mode: satellite-network`).
5. `skill-effort-pins.test.ts` 4/4 pass: `live pins match the design
   table`. Pasted failure: `Expected: 88 / Received: 87` (one skill
   deleted; drop its design-table row too if present).
6. `resolve-gate.test.ts` checkpoint-rule cases pass:
   `pending gate blocks domain purchase spawn`
   (`expected checkpoint-gate block`) and
   `invalid extension selection blocks before checkpoint warning
   demotion` (`expected invalid selection checkpoint block`). Both
   fixtures set `blueprint: 'satellite-network'` with
   `phaseIndex: 15`; the rule resolves phases from the manifest.
   Repoint at `satellite-network-v2` (gate index 11) or equivalent;
   do not change rule behavior.
7. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (D4, D13, D15)
- The six test files above plus
  `.claude/workspaces/seo/blueprints/satellite-network-v2.md`
  (frontmatter phases: gate `network-human-gate` at index 11,
  `network-deploy` inputs `deploy_mode: satellite-network`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the adjacent passing cases in each file (pitch
  blueprint handoff case, v2 approve cases in resolve-gate.test.ts).

## 4. Change list and needed interfaces

- Edit only the six test files. Expected shape of each fix: drop the
  deleted blueprint/skill from an enumerated expectation, or repoint
  a fixture at `satellite-network-v2` with matching phase/index/
  inputs. No production code changes.
- `enter-blueprint` / gate index facts: v2 manifest
  `network-human-gate` is index 11, skill `manual`.
- Chunks that must land first: none (lane already holds units
  1-11). Owned paths: the six files. Shared test resource: the
  changed-tests command only. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not change production code or rule behavior: test
  expectations/fixtures only.
- Do not weaken assertions (counts must match the new population
  exactly; block expectations must still assert the block).
- Do not touch other files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: production edits risk the whole suite;
  weakened assertions hide regressions; scope changes need B.
  Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 7 setup).
2. Fix the three blueprint-enumeration files (criteria 1-3); run
   each file.
3. Fix the handoff-resolver satellite case (criterion 4); run it.
4. Fix the effort-pins count/table (criterion 5); run it.
5. Fix the two resolve-gate fixtures (criterion 6); run the file.
6. Section 7 command (criterion 7).

Advisory: about 6 files, under 28 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted per-file results. Commit
only this chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
