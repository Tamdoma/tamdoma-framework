# Return — Sub-brief 1 (U1): Blueprints + shared discovery doc

Commit: `dea554db5eed97a1b1d0890aed490775cfababf6` (detached HEAD, one commit)

## Diff stat

```text
 .claude/skills/_shared/business-data-discovery.md       | 17 +++++++++++++++++
 .../blueprints/advertising-landing-page.md              |  7 ++++++-
 .../workspaces/website/blueprints/ecommerce-website.md  |  4 ++++
 .../website/blueprints/local-business-website.md        |  6 ++++--
 .../website/blueprints/national-brand-website.md        |  5 ++++-
 5 files changed, 35 insertions(+), 4 deletions(-)
```

## Step 6 grep — stale prompt claims

```text
$ grep -n "prompt\|AskUser\|interactive" <4 blueprints>
.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:299:One advertising-landing-page walk is bound to one offer through the `offer_slug` binding. To build a landing package for a later offer, run `/admin-select-blueprint advertising-landing-page` again and answer the binding prompt with the new `offer_slug`, or enter directly with `bun .claude/workflow/scripts/enter-blueprint.ts advertising-landing-page --bind offer_slug=<slug>`.
```

Only remaining "prompt" hit is the `offer_slug` blueprint-binding prompt — unrelated to analytics. local-business :932 "User preferences via interactive prompts" removed; the landing "Optional consent or heatmap preferences collected during execution" line replaced with the record.

## Step 7 — YAML frontmatter verification

Each blueprint frontmatter was parsed with js-yaml; every `analytics-config` phase now reports `inputs = {"privacy_context_path":"/.spec/shared/business/legal/privacy-context.yaml"}`.

## Commands (section 7)

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062` exported.

- `bun run hooks:parity` — 17 pass, 0 fail (enforcement-parity.test.ts)
- `bun run contracts:verify` — `contracts: ok`. Warnings emitted are pre-existing `outputs_written` malformations in `.claude/skills/test-audit-backlink-portfolio/`, unrelated to this unit's paths.

## Report lines

Changed files and reasons:
- `.claude/skills/_shared/business-data-discovery.md` — added Privacy/consent record table row, authority line, and the D1 record shape verbatim.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `analytics-config` phase gains `inputs.privacy_context_path`; Phase 1 validates the record as required; Phase 4e Input drops the interactive-prompts line and names the record.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same frontmatter input; Phase 1 names the record; Phase 4e Input gains the record line.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same frontmatter input; Phase 1 "Required information" list gains the record; Phase 4h Input gains the record line.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — Phase 0 tree gains `legal/privacy-context.yaml`; Phase 1 "Required Files" gains the record path; `analytics-config` phase gains `inputs.privacy_context_path`; Phase 3e Input names the record instead of execution-time preferences.

Tests run: `bun run hooks:parity` (17 pass), `bun run contracts:verify` (ok); js-yaml parse of all four frontmatter `analytics-config` blocks confirms the declared input.

Known limitations:
- `legal/` was added to the Phase 0 skeleton only in `advertising-landing-page.md`, per plan D2. The three website blueprints' Phase 0 folder trees still omit `legal/`; the record is collected at Phase 1 there.
- The discovery doc's fallback chain and zero-hit handling are unchanged for the new row; skills decide halt-vs-proceed themselves (missing record = MISSING_INPUT halt per the analytics skill contract).

Unverified criteria: none — criteria 1-5 all covered by the diff + grep + YAML parse evidence above. Criterion 3's "alphabetically consistent" tree placement: placed `legal/` after `brand/` and before `voc/` (existing tree order is non-alphabetical; this spot is alphabetically correct on both neighbors).
