---
name: cast-broadcast-framework-update
version: "1.3.0"
_schema_version: "3.0.0"
description: |
  Posts framework updates to Discord so your team can see changes without reading code or commits. Uses a webhook (a special URL) to send formatted messages as one beginner-friendly bullet list.
model: sonnet
tools: Read, Write, Glob, Grep, Bash
output-type: log
workspace: broadcasting
inputs:
  required:
    - key: summary
      type: string
      description: "One or two sentence description of the update (under 200 chars)"
    - key: whats_new
      type: array
      items_type: string
      description: "List of beginner-friendly broadcast bullets (minimum 3 items, target 4-6)"
  optional:
    - key: webhook_url
      type: string
      description: "Discord webhook URL (defaults to env)"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/setup-guide.md
      default_load: true
      purpose: Discord webhook setup instructions
# CC2.x Skill Tool Configuration
context_loading:
  mode: legacy_full
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

# Broadcast Framework Update

## Purpose

Posts structured updates to Discord so your team stays informed about framework changes. Each message uses the test tube emoji (🧪) followed by a short summary and one unlabeled bullet list. Perfect for end-of-session announcements.

## Input

What this skill needs to start:

- **summary** (required): One or two sentence description of the update (under 200 characters). Make it easy to understand why the change matters.
- **whats_new** (required): Array of beginner-friendly broadcast bullets. Minimum 3 items. Target 4-6 items.
- **webhook_url** (optional): Discord webhook URL (defaults to .env value)

**Note:** `whats_new` must contain at least 3 items.

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `handoff.subroutines` is present and non-empty, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### 1. Validate Environment

Check that Discord webhook is configured:
- Read `DISCORD_WEBHOOK_URL` from `.claude/.env` (primary) or project root `.env` (fallback)
- If not set and not provided in input, fail with clear setup instructions from `libraries/setup-guide.md`
- Verify URL format: `https://discord.com/api/webhooks/...`

### 2. Validate Input

Verify required fields:
- summary is a non-empty string (under 200 characters)
- whats_new is an array with at least 3 items

### 3. Format Message

Load message template from `kit/framework-update.md` for format specification.

Build Discord-compatible markdown as one summary line followed by one unlabeled bullet list:

```
🧪 Framework update: Discord updates now read as one simple list

- You can now read every update in one place, so nothing feels like it was written for someone else
- Your update bullets now explain what changed for you, which makes the message easier to follow
- You no longer need to translate technical wording, because the format teaches the change in plain language
```

**Writing guidelines for broadcast bullets:**
- Lead with what the user can now do or what changed for them
- End with why it matters or what it replaces
- Do not name files, functions, or technical artifacts
- Use "you" language: "You can now...", "Your updates now..."
- Target 4-6 bullets; 3 is the minimum, 8 is a soft editorial ceiling

**Good:** "You can now see all updates in one simple list — no more picking which section is for you"
**Bad:** "Removed whats_new_nontechie array from discord-send.js"

### 4. Send to Discord

Execute the broadcast script:
```bash
bun .claude/skills/cast-broadcast-framework-update/scripts/discord-send.js
```

Pass message content via stdin as JSON:
```json
{
  "summary": "...",
  "whats_new": ["...", "...", "..."]
}
```

### 5. Handle Response

Check script exit code:
- Exit 0: Success - message delivered
- Exit 1: Failure - log error, continue workflow

### 6. Log Result

Write broadcast log to `/.spec/broadcasting/deliverables/discord/`:
- Filename: `{YYYY-MM-DD}-{topic-slug}.md`
- Include: timestamp, message content, success/failure status

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Use template from `/.claude/workflow/templates/skill-log-template.md`

Log must include:
- **Summary**: Message sent, delivery status
- **Deliverables Created**: Path to broadcast log
- **Decisions**: Message formatting choices
- **Handoff Notes**: Retry recommendations if failed

Return log path in Task output: `Log: /.spec/broadcasting/logs/broadcast-framework-update/[filename].md`

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `formatting/discord-message` | Format update content into Discord-compatible markdown message. | Invoke during Step 3 of cast-broadcast-framework-update. | yes | summary, whats_new | Returns formatted Discord message string. |
| `integration/external-service` | Send formatted message to Discord via webhook. | Invoke during Steps 4-5 of cast-broadcast-framework-update. | yes | message, webhook_url | Returns delivery status. |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When `handoff.subroutines` is non-empty, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When `handoff.subroutines` is omitted or empty, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Output

### Deliverable Location

`/.spec/broadcasting/deliverables/discord/{date}-{topic}.md`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/broadcasting/logs/broadcast-framework-update/[YYYY-MM-DD]-[topic].md`

### Format

```markdown
---
created: {YYYY-MM-DD}
skill: cast-broadcast-framework-update
status: sent|failed
---

# Discord Broadcast Log

## Message Sent

🧪 {summary}

- {bullet_item}

## Delivery Status

- Timestamp: {ISO8601}
- Status: {sent|failed}
- Error: {if failed}

## Handoff Notes

- Completed: Message broadcast to Discord
- Decisions: None required
- Open: None
```

## Validation Checklist

Before completing, verify:

### Execution Log
- [ ] Log exists at `/.spec/broadcasting/logs/broadcast-framework-update/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Task output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Context Files
- [ ] `kit/framework-update.md` loaded for message format
- [ ] `libraries/setup-guide.md` available for troubleshooting

### Broadcast Validation
- [ ] DISCORD_WEBHOOK_URL is set in .env or provided in input
- [ ] summary is under 200 characters
- [ ] `whats_new` has at least 3 items
- [ ] Message formatted with test tube emoji prefix
- [ ] Message uses one unlabeled bullet list
- [ ] Total message under 2000 characters
- [ ] Script executed without blocking errors
- [ ] Broadcast log written to deliverables
- [ ] No placeholder text in output

## Quality Criteria

**Good broadcasts:**
- Summary explains the update like you're telling a teammate (not writing docs)
- Bullets explain what changed for the user in plain language
- The message teaches why the change matters without code references
- The bullet list is scannable and concise
- Won't ping @everyone or @here, so updates are safe to share in busy channels
- Total message under 2000 characters (Discord limit)

**Bad broadcasts:**
- Vague summaries ("updated stuff", "framework improvements")
- Technical artifact names in final bullets
- Fewer than 3 bullets
- Section headers or audience labels
- Placeholder text
- Missing the test tube emoji (🧪)

## Handoff Requirements

The orchestrator needs:

- Path to broadcast log file
- Delivery status (sent/failed)
- Any errors encountered
- Whether retry is recommended
