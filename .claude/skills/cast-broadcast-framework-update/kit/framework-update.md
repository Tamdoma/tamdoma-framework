# Framework Update Message Template

This template defines the structure for Discord broadcast messages about framework updates.

## Message Format

```
🧪 {one_sentence_summary}

- {beginner_friendly_item_1}
- {beginner_friendly_item_2}
- ...
```

## Field Definitions

### summary (required)
One or two sentences describing the update. Should:
- Be under 200 characters
- Start with a verb (Added, Updated, Fixed, Improved)
- Focus on the main change

**Examples:**
- "Added broadcasting skill for external notifications"
- "Updated correction pipeline with automatic distillation"
- "Fixed batch handling for large deliverables"

### whats_new (required)
Array of beginner-friendly broadcast bullets. Minimum 3 items. Target 4-6 items.

**Writing guidelines for broadcast bullets:**
- Lead with what the user can now do or what changed for them
- End with why it matters or what it replaces
- Do not name files, functions, or technical artifacts
- Use "you" language: "You can now...", "Your updates now..."
- Target 4-6 bullets; 3 is the minimum, 8 is a soft editorial ceiling

**Good:** "You can now see all updates in one simple list — no more picking which section is for you"
**Bad:** "Removed whats_new_nontechie array from discord-send.js"

## JSON Input Format

```json
{
  "summary": "Added broadcasting skill for external notifications",
  "whats_new": [
    "You can now see every framework update in one simple list, so nothing feels written for someone else",
    "Your update bullets now explain the change in plain language, which makes new behavior easier to understand",
    "You no longer need to read code or commits to follow framework progress, because the message teaches what changed"
  ]
}
```

## Example Output

```
🧪 Added broadcasting skill for external notifications

- You can now see every framework update in one simple list, so nothing feels written for someone else
- Your update bullets now explain the change in plain language, which makes new behavior easier to understand
- You no longer need to read code or commits to follow framework progress, because the message teaches what changed
```

## Constraints

- Total message must be under 2000 characters (Discord limit)
- Summary must be under 200 characters
- `whats_new` must contain at least 3 items
- Target 4-6 items; 8 is a soft editorial ceiling
- Test tube emoji (🧪) is automatically prepended
