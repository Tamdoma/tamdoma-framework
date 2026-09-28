# Brief 12 (repair): register new ledger enums in the vocabulary check

## 1. Goal

Repair the `test:satellite-vocabulary-enums` failure caused by this leaf's new ledger schema enums.
Plan D16 (fixture-network) requires every enum in the satellite schema set to map to an owner.
No plan decision changes.

## 2. Numbered acceptance criteria

1. `bun run test:satellite-vocabulary-enums` passes (`ENUM_CHECK` ok, no `ENUM_UNMAPPED`).
2. Each new mapping points at the true code owner, preferring `ts_literal` over `pinned`:
   - `/properties/_schema_version` → the `LedgerSchemaVersion` alias in `satellite-ledger.ts`.
   - `/$defs/cycle_site/properties/state` → the `CycleSite.state` member in `lib/update-cycle.ts`.
   - `/$defs/update_idea/oneOf/0/properties/page_kind` → subset of `PAGE_KINDS`.
   - `/$defs/idea_outcome/oneOf/2/properties/reason` → the `RejectReason` alias in
     `lib/update-cycle.ts`.
   - `/properties/tear_down_state` → the owning literal union in teardown-core if one exists,
     otherwise a pinned list; report which and why.
3. No schema, type, or test change beyond the mapping table (plus a type-alias export only if an
   owner literal is unresolvable — report it).
4. The check still fails on a planted drift (negative proof): temporarily change one mapped value,
   show the failure, revert.

Failing output (pasted):

```text
ENUM_CHECK FAIL
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json/properties/_schema_version values=["0.3.0","0.4.0"]
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json/properties/tear_down_state values=["none","stage_1_running","cooldown","stage_2_running","stage_2_failed","archived","aborted"]
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json/$defs/cycle_site/properties/state values=["open","deployed","discarded"]
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json/$defs/update_idea/oneOf/0/properties/page_kind values=["blog_post","article"]
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json/$defs/idea_outcome/oneOf/2/properties/reason values=["SOURCE_MISSING","SOURCE_CHANGED","TITLE_COLLISION","NO_REPLACEMENT_CHOSEN"]
```

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts` (mapping table, `L`/`SUB`/`P` helpers)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (new enum locations)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`LedgerSchemaVersion`)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`CycleSite`, `RejectReason`)
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` (teardown state owner?)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: `verify-satellite-vocabulary-enums.ts` (OWNER_TABLE additions, following the existing `L`/`SUB`/`P`
patterns). Nothing else unless criterion 3's exception triggers.

## 5. Do-not, reasons and exceptions

- Do not change schemas, producers, or the checker's discovery logic. Reason: mapping-only repair.
  Exception: a type-alias export if an owner literal is unresolvable, reported.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: only the mapping table changes because the enums are correct and just unregistered;
  `issues/` stays untouched because the lifecycle rejects it; scope changes come back as mismatches
  unless B revises this brief.

## 6. Ordered steps

1. Add the five mappings (criteria 1-2).
2. Run the enum check green; run the planted-drift negative proof (criteria 1, 4).
3. Run section 7.

Advisory size: about 1 file, under 8 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun run test:satellite-vocabulary-enums
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
