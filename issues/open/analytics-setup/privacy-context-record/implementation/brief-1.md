# Sub-brief 1 — Blueprints + shared discovery doc (Unit U1)

## 1. Goal

Implement plan.md decisions D1 (record shape, discovery doc), D2 (info-gathering collects the record
in all four blueprints), D3 (`privacy_context_path` declared phase input on `analytics-config`).
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-setup/privacy-context-record/plan.md`.

## 2. Acceptance criteria

1. Each of the four blueprints' info-gathering phase section names
   `/.spec/shared/business/legal/privacy-context.yaml` as a collected/required item.
2. Each of the four blueprints' `analytics-config` phase (route `plan`) declares
   `inputs.privacy_context_path: /.spec/shared/business/legal/privacy-context.yaml` in YAML
   frontmatter.
3. `advertising-landing-page.md` Phase 0 folder listing shows `legal/privacy-context.yaml` under
   `/.spec/shared/business/`.
4. `_shared/business-data-discovery.md` structural table gains a row for the record and states it is
   the authority for consent regions and Clarity.
5. No blueprint claim still says analytics asks interactive prompts for consent/heatmaps
   (local-business-website.md ~:932 "User preferences via interactive prompts" must go).

## 3. Read-first list

- `plan.md` (above) — D1, D2, D3 verbatim shapes.
- `.claude/skills/_shared/business-data-discovery.md` — existing "Legal text" row is the pattern.
- `.claude/workspaces/website/blueprints/local-business-website.md` :15-18 (phases frontmatter),
  :124-128 (`analytics-config` phase), :627-637 (Phase 1 info-gathering section), :925-940 (Phase 4e
  prose with stale "interactive prompts" line).
- `.claude/workspaces/website/blueprints/national-brand-website.md` :14-16, :122-126, :614-623,
  :930-945.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` :14-16, :122-126, :607-628.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` :18-21, :94-98,
  :379-432 (Phase 0/Phase 1), :698-714.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/skills/_shared/business-data-discovery.md`

Record shape (write it into the discovery doc and the info-gathering sections verbatim):

```yaml
territories:
  operating: [ ... ]   # where the business operates
  targeted: [ ... ]    # where the site targets visitors
legal_jurisdiction: "..."   # optional; jurisdiction named on legal pages
consent_scope:
  regions: [us|us_ca|eu|uk|br, ...]  # confirmed consent regions; [] = global/unknown, deny-first
governing_law: "..."  # governing law for terms
clarity: on | off     # client's explicit Clarity choice
source: "..."
confirmed_by: "..."
confirmed_at: "YYYY-MM-DD"
```

Per blueprint changes:

- `local-business-website.md`: Phase 1 info-gathering "Actions"/purpose adds the record as required
  info; `analytics-config` phase YAML gains `inputs.privacy_context_path`; Phase 4e prose replaces
  "User preferences via interactive prompts (consent regions, heatmaps)" with the privacy-context
  record as input.
- `national-brand-website.md`: same two changes to its Phase 1 section and `analytics-config` phase;
  its Phase 4e prose names the record as the consent/Clarity source (add "Privacy consent scope and
  Clarity choice from `/ .spec/shared/business/legal/privacy-context.yaml`" to the Input list).
- `ecommerce-website.md`: same; add record to the Phase 1 "Required information" list and
  `analytics-config` phase inputs.
- `advertising-landing-page.md`: Phase 0 project-init folder tree gains a `legal/` folder containing
  `privacy-context.yaml` (alphabetically consistent placement in the ASCII tree); Phase 1
  "Required Files" gains `/.spec/shared/business/legal/privacy-context.yaml`; `analytics-config`
  phase gains `inputs.privacy_context_path`; Phase "Analytics Configuration" prose (~:698-714)
  names the record in Input.
- `business-data-discovery.md`: add a table row
  `| Privacy/consent record | `<business_data_path>/legal/privacy-context.yaml` | Read |` and one
  line stating it is the authority for consent regions and the Clarity on/off choice.

No shared test resource; nothing depends on this unit except U4's assertions.

## 5. Do-not, reasons and exceptions

- Do NOT touch `technical-seo-fix.md` — design explicitly excludes it (no analytics/info-gathering).
- Do NOT touch any skill file under `.claude/skills/` other than `_shared/business-data-discovery.md`
  — U2 owns `arch-create-analytics-config`, U3 owns `write-content`.
- Do NOT add `inputs:` to `analytics-apply-preflight`/`analytics-apply-execute` phases — they consume
  the written `analytics-config.yaml`, not the record.
- Do NOT invent a prompt/AskUserQuestion replacement — the skill reads the record; missing record is
  a `MISSING_INPUT` halt, never a prompt.
- If a blueprint's structure makes any of the above impossible to place cleanly, return a mismatch
  with the file/line evidence instead of improvising a different mechanism.

Restated: these exclusions protect the locked design scope and the parallel units' owned paths; the
exception is a revised brief from A.

## 6. Ordered steps

1. Edit `business-data-discovery.md`: add the table row + authority line (criterion 4).
2. Edit `local-business-website.md`: `analytics-config` inputs; Phase 1 info-gathering; Phase 4e
   prose prompt-removal (criteria 1, 2, 5).
3. Edit `national-brand-website.md`: same three edits at its own sections (criteria 1, 2).
4. Edit `ecommerce-website.md`: same (criteria 1, 2).
5. Edit `advertising-landing-page.md`: Phase 0 tree, Phase 1 required files, `analytics-config`
   inputs, analytics phase prose (criteria 1, 2, 3).
6. `grep -n "prompt\|AskUser\|interactive" <each blueprint>` on touched files to confirm no stale
   prompt claims remain about analytics (criterion 5).
7. Verify the four YAML frontmatter edits parse: each `analytics-config` phase block reads cleanly
   as YAML.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062` exported.

## 8. Done-when, evidence and report

- All five files committed in one commit on your worktree branch; return the commit ID.
- Paste the `git diff --stat` plus the grep outputs from step 6 and the command results.
- Report the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
