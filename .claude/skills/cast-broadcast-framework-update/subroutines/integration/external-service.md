# Subroutine: integration/external-service

## Purpose

Send formatted message to Discord via webhook.

## When to Use

Invoke during Steps 4-5 of cast-broadcast-framework-update.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `message` | string | Yes | Formatted Discord message |
| `webhook_url` | string | Yes | Discord webhook URL |

## Process

### Validate Webhook URL

Verify URL format:
```
https://discord.com/api/webhooks/[id]/[token]
```

If invalid, fail with setup instructions.

### Execute Send Script

Run the broadcast script:

```bash
bun .claude/skills/cast-broadcast-framework-update/scripts/discord-send.js
```

Pass message content via stdin:
```json
{
  "summary": "...",
  "whats_new": ["...", "...", "..."]
}
```

**Writing guidelines for broadcast bullets:**
- Lead with what the user can now do or what changed for them
- End with why it matters or what it replaces
- Do not name files, functions, or technical artifacts
- Use "you" language: "You can now...", "Your updates now..."
- Target 4-6 bullets; 3 is the minimum, 8 is a soft editorial ceiling

**Good:** "You can now see all updates in one simple list — no more picking which section is for you"
**Bad:** "Removed whats_new_nontechie array from discord-send.js"

### Handle Response

| Exit Code | Meaning | Action |
|-----------|---------|--------|
| 0 | Success | Log success |
| 1 | Failure | Log error, note retry |

### Error Handling

Common errors and responses:

| Error | Cause | Response |
|-------|-------|----------|
| 404 | Invalid webhook | Check URL |
| 429 | Rate limited | Wait and retry |
| 500 | Discord down | Retry later |
| Network error | Connectivity | Check connection |

### Retry Logic

If rate limited (429):
1. Wait for `Retry-After` header duration
2. Retry once
3. If still failing, log and continue

### Success Verification

On success:
1. Log timestamp
2. Log message content
3. Mark delivery as complete

## Output

Returns delivery status.

## Validation

- [ ] Webhook URL validated
- [ ] Script executed
- [ ] Response checked
- [ ] Errors handled gracefully
- [ ] Delivery status logged
