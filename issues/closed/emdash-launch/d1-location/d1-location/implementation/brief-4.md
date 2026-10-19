# Sub-brief 4: repair F2 — declare `emdash_location` in the dev-cf-workers-deploy manifest

Worktree: `/home/ivan/.akrogon/worktrees/framework/d1-location-u4` (detached at `f90ad9bdc`, dependencies installed).

## 1. Goal

Merge finding F2: the leaf adds a `handoff.inputs.emdash_location` read in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` but the owning skill's manifest does not declare it, so `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` fails with `New runner input reads undeclared by the owning skill manifest: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:emdash_location`. Declare the optional input consistently with the handoff schema and the prep docs. Refines plan decision D5 (handoff `emdash_location` declared as an optional input).

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/SKILL.md` frontmatter `inputs:` declares `emdash_location` as an optional key, in the same shape the prep subroutine doc already uses: `type: enum`, `values: [wnam, enam, weur, eeur, apac, oc]`, prep-only, description consistent with `emit-deploy-config.md`.
2. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live runner scripts carry no unlisted undeclared input reads'` passes.
3. No runner script, schema, doc or test changes beyond the SKILL.md frontmatter entry.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — frontmatter `inputs:` block; existing optional enum entries to copy style from (`runtime`, `join_stage`).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` lines ~44-55 — the `emdash_location` declaration already used by prep docs; copy its wording.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` line 99 — `"emdash_location": { "enum": [...] }`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-cf-workers-deploy/SKILL.md` only.
- Add one entry to the top-level `inputs.optional:` list in the frontmatter (the same list that holds `dry_run`, `runtime`, `emdash_placement`, `emdash_alert_inbox`, `join_stage`). Match the entry `emit-deploy-config.md` uses:

```yaml
    - key: emdash_location
      type: enum
      values: [wnam, enam, weur, eeur, apac, oc]
      description: "Prep-only D1 location hint recorded as `worker.emdash.location`. Required when bring-up must create the D1 database; reuse needs none."
```

Use the doc's description text (fold it to one line or wrap to match neighbouring entries' style). Frontmatter indentation inside `optional:` matches the existing `- key:` entries.

- Prerequisites: none. No preceding worker output is consumed.

## 5. Do-not, reasons and exceptions

- Do not edit `deploy-core.ts`, any schema, `emit-deploy-config.md`, or any test — the finding asks only for the manifest declaration. A wider diff re-diverges the two declared-input lists the verify test compares.
- Do not add `emdash_location` to `KNOWN_RUNNER_KEY_DEFECTS` or any allowlist — the review explicitly forbids allowlisting; the defect must disappear by declaring the input.
- Do not touch `inputs.required` or any `variants` arm — the handoff schema keeps the key optional; making it required contradicts the design (absence stays legal until a new-create path needs it).
- Restated: declaration only, no allowlist, no required-promotion. The exception to any of these is a revised brief from A.

## 6. Ordered steps

1. Read the SKILL.md frontmatter `inputs.optional:` block and `emit-deploy-config.md` lines ~44-55 (criteria 1).
2. Add the `emdash_location` entry to `inputs.optional:` (criteria 1).
3. Run the command in section 7 (criteria 2). Red after a correct declaration is a mismatch, not a code change: return the output.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Targeted test:

```sh
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live runner scripts carry no unlisted undeclared input reads'
```

Keep its output via `akrogon run-check --name f2-manifest -- <cmd>` from the worktree root and cite the `check f2-manifest: <exit> <path>` line. No other suite runs.

## 8. Done-when, evidence and report

Done when criterion 2 passes on the worktree head with only SKILL.md changed. Commit with a message like `fix(d1-location): declare emdash_location input in deploy manifest` and return the commit id plus the report lines below. No `Test-Change:` trailer is needed (SKILL.md matches no test path rule).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
