# Brief U2: supplied_facts config schema

## 1. Goal

Implement plan D5 (checklist 5): optional `supplied_facts` on the satellite network config site entries, config version unchanged.

## 2. Numbered acceptance criteria

- UC1 `$defs/site` in `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` gains optional `supplied_facts` with shape `{author_name?: string(min1), narrator_headcount?: string(min1), background?: string(min1)}` and `additionalProperties: false`.
- UC2 Top-level `_schema_version` const stays `0.5.0`; existing configs without the field validate byte-identical (no migration, no new required key).
- UC3 A config with `supplied_facts` on one site validates; unknown sub-keys and empty-string values fail validation.
- UC4 Any existing test asserting the `$defs/site` shape is updated to the new shape, not weakened (grep for `supplied_facts`-adjacent assertions and `additionalProperties` site tests; if none exist, state that in the report).

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (the `$defs/site` block; copy the `entity_intake` optional-object pattern)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: the config schema file above plus any test file that asserts the site shape (find via grep for `satellite-network-config.schema` in tests; likely under `.claude/skills/arch-plan-satellite-network/test/` or workspace tests).

Prerequisites landed: none. Consumed output: none. Shared test resource: none.

```ts
interface SuppliedFacts {
  author_name?: string;
  narrator_headcount?: string;
  background?: string;
}
```

Missing or empty fields infer nothing; this unit adds schema only, no readers (readers belong to U4/U6).

## 5. Do-not, reasons and exceptions

- Do not bump `_schema_version` or add any required key: brief criterion 4 requires existing configs to stay valid and byte-identical. Exception: none.
- Do not add readers of `supplied_facts` in scripts: U4 and U6 own those to keep picks independent. Exception: none.
- Do not change plan scope or the interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: version stays fixed so old configs validate; reads stay out so units stay independent; scope changes go back to B.

## 6. Ordered steps

1. UC1/UC2: add the optional `supplied_facts` property to `$defs/site`; verify an existing fixture config still validates (find one via grep, or validate a minimal site object with ajv in a scratch test).
2. UC3: add or extend a schema test covering present-valid, unknown-subkey-invalid, empty-string-invalid (red first where a test file exists).
3. UC4: grep tests for site-shape assertions; update hits to the new shape.
4. Run section 7 commands.

Advisory size: about 2 files and under 8 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test` on the touched test file(s) with `./` prefixes (if no test file exists for this schema, run a one-off `bun --env-file=/dev/null -e` ajv validation script and paste its output instead; name the gap in the report).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC4 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u2: supplied_facts config schema`. Return the commit id, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
