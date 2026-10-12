# Plan: copy-rules

## Decisions

- D1: Edit only `.claude/skills/write-draft-landing-copy/SKILL.md`, Steps 7 and 8. Two textual additions, no executable behavior.
  - Step 7, `**Privacy Policy page:**` bullets: add one bullet requiring a line stating that a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries. This is the shared rule text (locked design Q1: 1a), not per-site text.
  - Step 8 field mapping table: add seven rows, one per hidden field, each mapping to a GHL custom field of the same name, noted as hidden auto-filled. Field names are fixed by the capture decision: `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`. GHL built-in attribution fields were not checked and stay out of scope.
- D2: No new tests. Locked standing design: instruction text only, no executable behavior; a test would only assert wording. Proof is the changed rule text itself plus the blocking `cheap` check.
- D3: Keep existing table columns (`Form Field | GHL Contact Field | Notes`). The seven new rows carry the hidden/auto-filled disclosure in the Notes column; no column reshaping.

## Read first

- `.claude/skills/write-draft-landing-copy/SKILL.md` lines 210–229 (Step 7 legal copy bullets, Step 8 field mapping table)
- `.claude/workflow/skill-shape-contract.md` (durable SKILL.md shape the scans enforce)
- `docs/reference-index.md` → `.claude/skills/AREA.md` (skill scan commands and scan-before-merge rule)

## Interfaces

None new. The edit touches prose bullets and one markdown table only.

## Checklist

### Wave 1

| Unit | Owned paths | Shared resources | Depends on | Criteria |
|------|-------------|------------------|------------|----------|
| U1: edit SKILL.md Steps 7 and 8 | `.claude/skills/write-draft-landing-copy/SKILL.md` | none | none | Done-criteria 1 and 2 |

Doc impact: `.claude/skills/write-draft-landing-copy/SKILL.md` is the only affected doc; no agent files, README, or AREA files describe this table or the privacy bullets.

## Verification

| Done-criterion | Proof command | Failure caught | Size | Rerun trigger |
|----------------|---------------|----------------|------|---------------|
| 1. Privacy rule requires the disclosure line | Reviewer diff of SKILL.md Step 7 against the locked Q1 wording; `cheap` check (`bun run framework:verify:cheap` via `akrogon run-check --name cheap`) proves the edited SKILL.md still passes skill scans | Rule missing or wrong; SKILL.md shape broken by the edit | minutes | Any edit to SKILL.md |
| 2. Step 8 table lists the seven hidden fields mapped to same-named GHL custom fields | Reviewer diff of SKILL.md Step 8 against the capture decision field list; `cheap` check | Row missing, wrong name, or wrong mapping; table shape broken | minutes | Any edit to SKILL.md |

Per standing design, proof of instruction-text change is the changed text itself; the checklist's `cheap` run is the blocking check that exercises the skill scans over the edited SKILL.md.

## Notes

- Brief vs design: consistent. Design Q2 (2a) means this change applies to future builds only; no per-client retrofit, nothing deployed.
- Credentials: design names none; `akrogon status copy-rules` shows no `Missing:` lines.
- Exclusions held: no form markup or validation (leaf source-fields), no edits to existing client privacy pages, no GHL built-in attribution fields.
