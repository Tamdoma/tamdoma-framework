---
name: validation/message-match
type: shared
version: "1.0.0"
description: |
  Checks whether the primary keyword or phrase from campaign ad copy
  appears in the landing-page hero with exact, stem, or semantic alignment.
---

# Message Match

## Purpose

Verify keyword-level message match between the campaign brief's ad copy and the hero section of the built landing page.

## Process

### Step 1: Extract the Primary Keyword

Read `/.spec/shared/business/campaigns/brief.md` and isolate the main keyword or phrase from the ad copy that the page must honor.

### Step 2: Inspect the Hero Section

Read the built page or rendered hero content under review and search only the hero section for that keyword promise.

### Step 3: Resolve the Match Level

Use this scale:
- exact match -> `PASS`
- stem match -> `PASS` with a note
- semantic match -> `WARN`
- no match -> `FAIL`

Report the matched text, where it appeared in the hero, and confidence in the judgment.

## Output

Write `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-message-match.md` with:
- primary keyword
- match level
- matched text
- hero location
- confidence
- repair note when needed

## Return Values

- **PASS** - the hero contains an exact or stem-level match to the primary keyword
- **WARN** - the hero uses only a semantic approximation of the keyword
- **FAIL** - no meaningful hero match exists for the campaign keyword
- **SKIP** - campaign ad copy or hero content is unavailable

## Usage from Skills

```markdown
Invoke subroutine: validation/message-match
- campaign_brief: `/.spec/shared/business/campaigns/brief.md`
- page_target: [preview URL or built file]
- output_path: `/.spec/workspaces/[workspace]/deliverables/testing/landing-validation/[YYYY-MM-DD]-[project]-message-match.md`
```

## Notes

Keep this check at keyword level only. Do not broaden it to full promise or intent analysis for this issue.
