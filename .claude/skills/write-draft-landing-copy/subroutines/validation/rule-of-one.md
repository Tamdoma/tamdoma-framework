# Subroutine: validation/rule-of-one

## Purpose

Validate the finished landing-page draft against one audience, one offer, one CTA action, and one controlling idea without repeating the full methodology.

## When to Use

Invoke during Phase 2b after the main page draft and approved variants exist. Use `.claude/skills/write-draft-landing-copy/subroutines/framework/rule-of-one.md` as the methodology reference and keep this file validation-only.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `landing_page` | file | Yes | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page.md` under validation. |
| `landing_variants` | file | No | `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/landing-page-variants.md` with approved headline or CTA variants. |
| `conversion_goal` | file | Yes | `/.spec/shared/business/goals/conversion.md` with the defined primary offer and CTA action. |

## Process

### Step 1: Check the Hard Rule-of-One Criteria

Verify:
- one CTA action throughout the page
- one offer with no competing secondary offer
- one target audience rather than multiple reader types

### Step 2: Check the Advisory Idea Layer

Assess whether one controlling idea runs through the page. If judgment is mixed, mark it as advisory instead of failing the subroutine outright.

### Step 3: Record Exact Drift Locations

For every fail or warning, cite the section where the drift appears and point back to the framework file for the full standard.

## Output

Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/validation/rule-of-one.md` as a short validation record with hard-check results, advisory idea notes, and exact correction locations.

## Validation

- [ ] References `framework/rule-of-one.md` for methodology
- [ ] Uses hard checks for CTA action, offer, and audience
- [ ] Treats the controlling idea as advisory judgment
- [ ] Preserves output path `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/validation/rule-of-one.md`
