# Subroutine: definition/section-skeleton

## Purpose

Defines the sections of a stem that has no read with a `sections` call, from the pattern libraries alone. Every section is tier `default`.

## When to Use

Called from `finalize/pool-stems` Step 2 for a stem none of whose pages has a read with a `sections` call: read-less CUSTOM pages (about, contact, legal) and stems whose every page is facts-only.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `stem` | string | Yes | Stem being defined |
| `template_type` | string | Yes | Template type from route facts |
| `routes` | array | Yes | Routes of the stem from route facts |
| `locations/<office>/geo-areas.md` | file | For a stem whose pages hold `area` | The `local-area` client-fact source of the stem's office (`kit/contracts.md` §Local Area) |

## Process

1. A `home` stem takes the fixed homepage list in `libraries/section-patterns.md` §Fixed homepage list, in that order.
2. Any other stem picks its sections from the loaded pattern libraries by what a page of its template type must do. The first section is a hero pattern.
3. Each section is `source_tier: default`, `source_name: <its pattern id>`. The section id equals the pattern id.
4. Route facts still apply: host the stem's offered locks by key in a section's `topics`, waive not-offered locks (`kit/contracts.md` §Locks), and add `local-area` when the stem holds a `city_service` page or a page with an area (`kit/contracts.md` §Local Area). For a stem whose pages hold `area`, weigh that office's `locations/<office>/geo-areas.md` area facts for `local-area`.
5. Write a `resolution_brief` per section and an empty `omission_waivers` list unless step 4 adds waivers.

## Output

The stem's sidecar entries for `finalize/pool-stems`:

```yaml
sections:
  - id: [pattern id]
    source_tier: default
    source_name: [pattern id]
    topics: []
    resolution_brief: [first-sentence answer, then what the section resolves]
```

## Validation

- [ ] Every section id is a pattern-library id
- [ ] Every section is tier `default`, apart from the `local-area` client fact
- [ ] `home` follows the fixed homepage list
- [ ] Locks hosted or waived per `kit/contracts.md` §Locks
