# Subroutine: formatting/discord-message

## Purpose

Format update content into Discord-compatible markdown message.

## When to Use

Invoke during Step 3 of cast-broadcast-framework-update.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `summary` | string | Yes | One-sentence description (under 200 chars) |
| `whats_new` | array | Yes | Beginner-friendly broadcast bullets |

**Note:** `whats_new` must contain at least 3 items.

## Process

### Message Structure

Build Discord-compatible markdown:

```
🧪 {one_sentence_summary}

- {beginner_friendly_item_1}
- {beginner_friendly_item_2}
```

### Writing Guidelines

**Writing guidelines for broadcast bullets:**
- Lead with what the user can now do or what changed for them
- End with why it matters or what it replaces
- Do not name files, functions, or technical artifacts
- Use "you" language: "You can now...", "Your updates now..."
- Target 4-6 bullets; 3 is the minimum, 8 is a soft editorial ceiling

**Good:** "You can now see all updates in one simple list — no more picking which section is for you"
**Bad:** "Removed whats_new_nontechie array from discord-send.js"

### Summary Requirements

- Under 200 characters
- Plain language, not marketing speak
- Explains the update benefit

### Bullet Requirements

- Each bullet should explain what changed and why it matters
- `whats_new` must contain at least 3 items
- Target 4-6 items; 8 is a soft editorial ceiling

### Character Limit

Discord message limit: 2000 characters

If total message exceeds limit:
1. Prioritize most important items
2. Combine similar items
3. Shorten descriptions

### Emoji Rules

- Only use 🧪 at start of summary
- No other emojis in body
- No @everyone or @here mentions

## Output

Returns formatted Discord message string.

## Validation

- [ ] Message starts with 🧪
- [ ] Summary under 200 characters
- [ ] `whats_new` has at least 3 items
- [ ] Message uses one unlabeled bullet list
- [ ] Total under 2000 characters
- [ ] No @everyone or @here mentions
