---
name: admin-select-extensions
model: claude-opus-4-8
effort: medium
description: |
  Adds or removes one allowed extension from the active blueprint's selected extensions before that extension's attach point has passed. Validates the requested id against the blueprint's extension_points allowlist, re-checks the attach-point boundary against fresh state immediately before writing, appends exactly one selection-log row per applied change, and refuses terminally after the boundary, pointing at /admin-design-mini-blueprint for post-attach upgrades.
lane: script
user-invocable: true
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-select-extensions "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-select-extensions

Add or remove one extension from the active blueprint's selected extensions
before that extension's attach point has passed. This command changes only
workspace runtime extension-selection state.

## Ownership

Owns:
- `selected_extension_ids` in `specPath('orchestrator', 'state.md')`
- `extension_selection_log` rows for pre-attach add/remove deltas

Does not write:
- `/.spec/schema.md`
- `/.spec/config.md`
- `/.spec/orchestrator/state.md`
- Blueprint phase, current phase index, checkpoint gates, or handoff files

## Arguments

```text
/admin-select-extensions add <extension-id>
/admin-select-extensions remove <extension-id>
```

## Step 0: Require Active Blueprint Runtime

1. Check that a workspace is active.
2. Read `specPath('orchestrator', 'state.md')`.
3. If no workspace is active, stop with:
   "No workspace is active. Run `/admin-activate-workspace <name>` first."
4. If no blueprint is bound in workspace runtime state, stop with:
   "No blueprint is active. Run `/admin-select-blueprint <blueprint>` first."
5. If the action is not `add` or `remove`, stop with:
   "Use `/admin-select-extensions add <extension-id>` or `/admin-select-extensions remove <extension-id>`."

## Selection Resolution

Read `/.claude/skills/_shared/subroutines/mapping/extension-selection.md` and
run its common resolution procedure.

The requested id must appear in the active blueprint's `extension_points[]`
allowlist. Do not offer, add, remove, or log an id absent from that allowlist.

## Boundary Check

Immediately before writing, re-read workspace runtime `state.md`, re-resolve
the active blueprint, and evaluate the attach-point boundary against fresh
state.

Use this predicate exactly:

> An attach point is passed when its `after_phase` is phase-complete under the normal phase lifecycle: execution log registered, deterministic deliverable verification passed, required shared-output promotion done, and checkpoint-gate approved when the anchor phase carries `checkpoint: true`.

If the attach point has passed, stop with:

"This attach point has already passed. Use `/admin-design-mini-blueprint` to plan the post-attach-point upgrade."

This refusal is terminal. Do not write `selected_extension_ids`, do not append
`extension_selection_log`, and do not partially apply a requested change.

## Add

1. Confirm the id is absent from `selected_extension_ids`.
2. Append the id to `selected_extension_ids`.
3. Get the real current UTC timestamp from the runtime clock at write time and
   format it as ISO8601.
4. Append exactly one log row:
   ```yaml
   action: add
   extension_id: <extension-id>
   recorded_at: <current-utc-iso8601>
   ```
5. Write the state through the shared state write recipe.

If the id is already selected, stop with:
"Extension `<extension-id>` is already selected."

Do not append a log row when no change is applied.

## Remove

1. Confirm the id is present in `selected_extension_ids`.
2. Remove the id from `selected_extension_ids`.
3. Get the real current UTC timestamp from the runtime clock at write time and
   format it as ISO8601.
4. Append exactly one log row:
   ```yaml
   action: remove
   extension_id: <extension-id>
   recorded_at: <current-utc-iso8601>
   ```
5. Write the state through the shared state write recipe.

If the id is not selected, stop with:
"Extension `<extension-id>` is not selected."

Do not append a log row when no change is applied.

## Must Not

- Copy a blueprint.
- Write `/.spec/schema.md`.
- Flip `/.spec/config.md` mode.
- Move the active phase or current phase index.
- Write extension ids absent from the active blueprint's `extension_points[]`.
- Remove or add after the attach-point boundary has passed.
- Use a timestamp invented from conversation context.

## Acceptance Criteria

- [ ] Blocks when no workspace is active.
- [ ] Blocks when no blueprint is bound.
- [ ] Never offers or writes an id absent from `extension_points[]`.
- [ ] Add before the attach point appends one id and exactly one add log row.
- [ ] Remove before the attach point removes one id and exactly one remove log row.
- [ ] At or after the attach point, refuses terminally and names `/admin-design-mini-blueprint`.
- [ ] Does not mutate blueprint binding, config mode, schema copy, phase index, checkpoint gates, or handoff files.

