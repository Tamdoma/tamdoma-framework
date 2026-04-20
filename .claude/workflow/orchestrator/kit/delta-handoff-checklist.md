# Delta Handoff Inclusion Checklist

## Scope

**Read this when:** Deciding whether to use a delta handoff vs full handoff.
**Skip this when:** First-time skill invocation (always full).

## When to Use Delta

Use a delta handoff when **all** conditions are true:

1. **Prior output exists** - The skill has already produced output in a previous run
2. **Subset of items changed** - The user request affects <50% of the original items
3. **Schema unchanged** - No structural changes to the deliverable format
4. **Reason is clear** - Fits one of: `revision`, `followup`, `retry`

| Reason | When |
|--------|------|
| `revision` | User wants changes to specific previously-produced items |
| `followup` | New items to add after initial run completed |
| `retry` | Previously failed items need re-execution |

## When to Use Full Handoff

Use a full handoff when **any** condition is true:

- First-time setup (no prior output exists)
- >50% of items are changing
- Structural/schema changes to the deliverable
- User explicitly requests "redo everything" or "start fresh"
- Ambiguous scope after asking user for clarification

## Field-by-Field Checklist

When composing a delta handoff, fill every field:

- [ ] `delta.enabled`: Set to `true`
- [ ] `delta.reason`: Choose `revision` | `followup` | `retry`
- [ ] `delta.base_handoff_id`: ID of the original handoff being modified
- [ ] `delta.revision_id`: From `state.md` revision block, or `null` if ad-hoc
- [ ] `delta.items_in_scope`: List exactly which items the skill should process
- [ ] `delta.items_excluded`: List items from the original run NOT being processed
- [ ] `delta.apply_to`: Target field mapping (e.g., `work.items`, `inputs.page_to_write`)
- [ ] `delta.selection_reason`: Plain-language explanation of why these items were selected
- [ ] `delta.generated_at`: Current ISO timestamp
- [ ] `delta.context_sources` (optional): Paths to artifacts that informed this delta (e.g., base handoff log, prior deliverables, state file)

## Mapping User Request to items_in_scope

| User says | items_in_scope | Reason |
|-----------|---------------|--------|
| "update pricing and FAQ" | `["pricing", "faq"]` | `revision` |
| "add a testimonials page" | `["testimonials"]` | `followup` |
| "the about page failed, try again" | `["about"]` | `retry` |
| "redo all the content" | Use full handoff | >50% changed |

## When Ambiguous

If it's unclear which items the user wants changed:

1. **Ask the user** before proceeding
2. Present the list of items from the original handoff
3. Have the user confirm which items to include
4. **Do not guess** - delta scope errors are worse than a round-trip question

## Context Sufficiency Protocol

Before spawning a delta-scoped skill, verify these 5 points:

1. **Manifest inputs present** - All required inputs from the skill manifest are still available after delta scoping
2. **Local context sufficient** - The skill has enough context to execute without guessing (base deliverables, referenced artifacts exist and are current)
3. **Base handoff readable** - The original handoff at `delta.base_handoff_id` path can be read and is valid
4. **Referenced artifacts current** - Logs, deliverables, and context files from the base run are not stale or deleted
5. **No missing pieces** - If any required context is missing, do not spawn; ask the user for the missing information

If any point fails: **do not spawn**. Report what's missing and ask the user how to proceed.

## Example Decision Flow

```
User: "update the pricing page copy"

1. Check: does prior content output exist?
   → Yes: /.spec/workspaces/[workspace]/deliverables/writing/local-business-content/pricing.md
2. Is this <50% of items?
   → Yes: 1 of 6 pages
3. Schema unchanged?
   → Yes: same content format
4. Reason?
   → revision (modifying existing output)
5. Context sufficient?
   → Check manifest inputs, base handoff, referenced artifacts
   → All present → proceed with delta

Result: Delta handoff with items_in_scope: ["pricing"]
```

## Related

- [../handoff-schema.md](../handoff-schema.md) - Full schema reference including delta fields
- [../invoke-contract.md](../invoke-contract.md) - Spawn protocol and verification order
- [../input-resolution.md](../input-resolution.md) - Input resolution before spawn
