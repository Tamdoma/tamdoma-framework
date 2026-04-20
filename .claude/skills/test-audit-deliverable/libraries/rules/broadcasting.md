# Broadcasting Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = cast-broadcast-framework-update`

### Required Input Fields
- **Rule:** Broadcast must have summary, whats_new, and features
- **Check:** Verify all three input fields present in broadcast log
- **Severity:** High if any missing

### Summary Length
- **Rule:** Summary should be under 100 characters
- **Check:** Count characters in summary field
- **Severity:** Medium if exceeded

### What's New Section
- **Rule:** whats_new must have at least 1 item
- **Check:** Count items in What's New section
- **Severity:** High if empty

### Features Section
- **Rule:** features must have at least 1 item
- **Check:** Count items in Features section
- **Severity:** High if empty

### Test Tube Emoji
- **Rule:** Message must start with 🧪 emoji
- **Check:** Verify first character is test tube emoji
- **Severity:** Low if missing (formatting)

### Discord Character Limit
- **Rule:** Total message must be under 2000 characters (Discord limit)
- **Check:** Calculate total message length
- **Severity:** High if exceeded (message will be truncated)

### Delivery Status Logged
- **Rule:** Broadcast log must include delivery status (sent/failed)
- **Check:** Search for Status: field in log
- **Severity:** High if status missing

### Timestamp Present
- **Rule:** Broadcast log must include ISO 8601 timestamp
- **Check:** Verify timestamp field present
- **Severity:** Medium if missing

### Webhook Configured
- **Rule:** DISCORD_WEBHOOK_URL must be set (in .env or input)
- **Check:** Verify webhook URL documented or error logged
- **Severity:** Critical if webhook missing and no error explanation

### Concrete Deliverable Names
- **Rule:** What's New items should be specific (agent names, skill names)
- **Check:** Verify items are concrete, not vague ("updated stuff")
- **Severity:** Medium if vague items

### User-Facing Features
- **Rule:** Features describe capabilities users benefit from
- **Check:** Verify features are user-facing, not internal
- **Severity:** Low if too technical

---

## Universal Broadcasting Rules

### Broadcast Log File
- **Rule:** Broadcast log exists at `/.spec/broadcasting/deliverables/discord/`
- **Check:** Verify file exists with YYYY-MM-DD-[topic].md naming
- **Severity:** High if log missing

### Execution Log
- **Rule:** Execution log exists at expected path
- **Check:** Verify `/.spec/broadcasting/logs/broadcast-framework-update/` has log file
- **Severity:** High if log missing

### Handoff Notes
- **Rule:** Broadcast log includes Handoff Notes section
- **Check:** Search for "Handoff Notes" heading
- **Severity:** Medium if missing

### No Placeholder Text
- **Rule:** No [TODO], [INSERT], placeholder content in broadcast
- **Check:** Scan for placeholder patterns
- **Severity:** Critical if found
