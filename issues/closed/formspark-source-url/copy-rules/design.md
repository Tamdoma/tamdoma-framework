# Design: copy-rules

## Binding decisions, verbatim

### reach (issues/chart/formspark-source-url/forks/reach.md)
Operator 2026-10-11: "1a, 2a, 3a,"
- Q1 1a: `write-draft-landing-copy` privacy copy rule requires one line stating that a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries. Shared rule, not per-site text.
- Q2 2a: future builds only.
- Q3 3a: the Step 8 field mapping table lists `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` as hidden auto-filled fields, each mapped to a GoHighLevel custom field of the same name. GHL built-in attribution fields were not checked.
Foreclosed: 1b (undisclosed collection), 2b (per-client retrofit with live deploys), 3b (fields never wired into the CRM).

### capture (issues/chart/formspark-source-url/forks/capture.md)
Only the field names apply here: `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`. Wiring and fill behavior belong to leaf source-fields.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Instruction text only, no executable behavior, so no new test: a test here would only assert wording (no vanity tests). Proof is the changed rule text itself plus the blocking `cheap` check, which runs the skill scans over the edited SKILL.md.

## Leaf architecture
Owned surface: `.claude/skills/write-draft-landing-copy/SKILL.md` Step 7 (Privacy Policy page bullets) and Step 8 (field mapping table).
Exclusions: form markup and validation (leaf source-fields); existing client privacy pages; GHL built-in attribution fields.
Dependencies: none. Field names are fixed by the capture decision, not by source-fields output.
