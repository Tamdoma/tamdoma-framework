# Review A: copy-rules

Base `9a3e8312d`, reviewed head `24375747c`. Diff: one commit, `.claude/skills/write-draft-landing-copy/SKILL.md` +8 lines.

## Evidence

- `git diff 9a3e8312d...HEAD` inspected in full (quoted below per finding area).
- `implementation/report.md`: `test_changed`, `parity`, `contracts`, `test`, `selftest` (3667 pass / 0 fail), `cheap` — all exit 0 on head `24375747c`. `merge_checks` (`verify`) correctly not run before merge.
- No rerun needed: no red check, no missing evidence, no specific concern; SKILL.md shape is covered by the `cheap`/contracts scans A ran.

## Findings

### Criterion 1 — privacy disclosure line

Diff Step 7 `**Privacy Policy page:**` adds:
`- Disclosure line: a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries`

Matches locked design Q1 (1a) verbatim in substance: sending page, first page of visit, campaign tags, purpose "to know which ads bring inquiries". Shared rule in the skill's legal-copy step, not per-site text, per locked Q2 (future builds only). Passes.

### Criterion 2 — Step 8 field mapping table

Seven rows added: `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, each mapping to a same-named GHL contact/custom field with `Hidden, auto-filled` in Notes. Field names verbatim to the capture decision; table keeps existing `Form Field | GHL Contact Field | Notes` shape per plan D3. Passes.

### Scope and tests

- Single file touched; exclusions held (no form markup, no validation, no client privacy pages, no GHL built-in attribution fields).
- No test added — correct under the locked standing design (instruction text only; proof is the changed text plus `cheap`). No `src/test-files.ts`-matched path changed, so no `Test-Change:` trailer owed.
- No doc/index pointers made stale: `.claude/skills/AREA.md` does not enumerate this skill's step content; no documented behavior claim changed.
- `plan.md` matches execution: one unit U1 owned exactly this file; report links both criteria to the diff.

## Verdict

ready — no Fix, no Nit.
