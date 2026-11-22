# Sub-brief U1: open-event-items script + ACC skill wiring + removals

## 1. Goal

Implement plan decisions D1-D6 and D10 in the leaf `open-event-items`: a new script `scripts/open-event-items.ts` in `arch-create-analytics-config` that writes dated open-event items into three final artifacts on the plan route, plus the doc/template edits and removals that stop the skill promising events nobody builds.

## 2. Acceptance criteria

- `bun .claude/skills/arch-create-analytics-config/scripts/open-event-items.ts --deliverable-dir <dir> --handoff <path> --log <path>` exits 0 on each committed fixture in `.claude/skills/arch-create-analytics-config/test/fixtures/open-event-items/` (run against a copy).
- `bun test ./.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` passes all five tests (planned tests are already committed; do not edit them).
- `client-side-tracking.md` gets the whole events section generated between `<!-- open-items-start -->`/`<!-- open-items-end -->` markers: config rows then open-item lines. `notes.md` gets the dated open-item block appended inside `## Follow-up Required` (writer's other lines preserved; rerun replaces only the block, leaving exactly one marker pair). The log file gets the same block appended inside `## Handoff Notes`.
- Open items (plan D2): on `container.type: gtm` = every `arg1` of `customEvent` trigger `customEventFilter` equals conditions whose `arg0` is `{{_event}}`, minus `GTM_BUILDER_EVENTS = ['page_view', 'cta_click']`. On `container.type: ga4-direct` = every `goals[].ga4_event` minus `GA4_DIRECT_BUILDER_EVENTS = ['page_view', 'generate_lead', 'cta_click']` minus `name` of `tracking.custom_events` rows with `on: 'click'` only. One additional `storefront funnel` item iff `inputs.ecommerce_platform` is present in the raw handoff JSON (before load-handoff's `OR "custom"` default).
- Literal lines (plan D3), date `YYYY-MM-DD` (`new Date().toISOString().slice(0,10)`, or `--date` override):
  `- **{name}** — open item: no framework builder sends this event; closes when a builder pushes it to the site dataLayer (run date {YYYY-MM-DD}).`
  `- **storefront funnel** — open item: platform \`{platform}\`; owner: none established; closes with an operator-approved storefront event build (run date {YYYY-MM-DD}).`
- The script exports `GTM_BUILDER_EVENTS` and `GA4_DIRECT_BUILDER_EVENTS`.
- Removals land: `container.load`/`load_strategy`/`load_inject` gone from `kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, `subroutines/decisions/container-type.md`; free slots `{datalayer_events_section}` `{platform_implementation_section}` `{platform_code_examples}` `{ecommerce_events_section}` `{developer_notes}` (and `{platform_section_title}`) gone from `kit/templates/client-side-tracking.md.j2` with the marker pair kept under `## DataLayer Events Required`; `### Shopify Example`, `### WooCommerce Example`, `### Custom Implementation Example` gone from `libraries/goal-event-mapping.md` and its `custom` platform hint row reworded to the open-item rule; `## GTM Installation` head snippet copy and the `- [ ] GTM container loading in head` checklist line gone from `kit/templates/implementation-guide.md.j2` with the `## Loading gtm-container-import.json` offer-import section untouched.
- `SKILL.md` `### Final: Write Log and Return` states: on the plan route only, after writing the log, run `bun .claude/skills/arch-create-analytics-config/scripts/open-event-items.ts --deliverable-dir "<deliverable_dir>" --handoff "$ARGUMENTS" --log "<log_path>"` and insert the dated block into the log's Handoff Notes. `context_loading` drops `libraries/goal-event-mapping.md` from `output/write-deliverables` and the subroutine table's `container.load.*` key inputs.
- `subroutines/output/write-deliverables.md` Step 5 loses the "Platform-specific code examples from libraries/goal-event-mapping.md" bullet and states the events section is script-owned; Step 9 states the writer keeps its own Follow-up lines and the script's dated block is separate.
- `.claude/docs/analytics-tracking.md` keeps only the open-item rule where it claims platform-specific code generation (lines ~449 and ~987).

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` + `test/fixtures/open-event-items/` (committed expected behavior; copy fixture `deliverables/` + `log.md` to a temp dir before invoking).
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts` (bun `.ts` script style), `scripts/serialize-gtm-import.js` (`js-yaml` use).
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`, `kit/templates/client-side-tracking.md.j2`, `kit/templates/implementation-guide.md.j2`, `kit/templates/analytics-config.yaml.j2`, `kit/config-schema.yaml`, `subroutines/decisions/container-type.md`, `libraries/goal-event-mapping.md`, `subroutines/prep/load-handoff.md`, `SKILL.md` `### Final: Write Log and Return`.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` + `ga4-direct.md` (builder components; read-only, never edit).
- `.claude/hooks/tests/analytics-config-contracts.test.ts` (contract pins to keep green; the `## Loading gtm-container-import.json` section must keep `{offer_slug}` and `{analytics_public_id_value}`).
- `.claude/docs/analytics-tracking.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/arch-create-analytics-config/`): `scripts/open-event-items.ts` (new), `SKILL.md`, `subroutines/output/write-deliverables.md`, `kit/templates/client-side-tracking.md.j2`, `kit/templates/implementation-guide.md.j2`, `kit/templates/analytics-config.yaml.j2`, `kit/config-schema.yaml`, `subroutines/decisions/container-type.md`, `libraries/goal-event-mapping.md`; plus `.claude/docs/analytics-tracking.md`. Dependencies: `js-yaml` is installed; use it for `analytics-config.yaml`. Handoff is JSON (`inputs` object read raw). No `goals-schema.yaml` join, no Markdown parsing for the open set. Block replace rule: if both markers exist replace between them; else append under the section heading (`## DataLayer Events Required` / `## Follow-up Required` / `## Handoff Notes`), appending the heading at EOF when absent. Wave: 1, shares it with U2 (ecommerce blueprint); disjoint paths, no shared test resource. Creation commit: b9a3fdac5ce54e36a1e5fae82ad90b2b9fafa11b.

## 5. Do-not, reasons and exceptions

- Do not edit the planned tests or fixtures — a red planned test is a mismatch returned to A with evidence.
- Do not edit `dev-build-astro` files — gtm.md/ga4-direct.md are only read by the agreement test.
- Do not run `akrogon verify` or any `checks` command — A owns those.
- Do not touch `offer-import*` subroutines, `outputs.json.j2`, `gtm-desired-state.json.j2`, `goals-schema.yaml` or `kit/contracts.md` — outside the plan's owned set.
- Never run `git stash`; commit work-in-progress instead, and before returning `git reset --soft <creation commit>` and make one commit.
- Restated: scope changes return as a mismatch; only a revised brief from A authorizes them.

## 6. Ordered steps

1. Read the test file and fixtures; write `scripts/open-event-items.ts` (criteria: the five tests green).
2. Edit the two templates and the schema/container-type doc for `container.load` removal (criterion: the plan's grep check).
3. Rewrite `client-side-tracking.md.j2` without free slots, keeping the marker pair under `## DataLayer Events Required` (criterion: tests + contracts green).
4. Trim `implementation-guide.md.j2` (head snippet + checklist line out; offer-import section byte-touched nowhere).
5. Trim `goal-event-mapping.md` (three example sections out; `custom` hint row reworded; keep `{{dlv - ecommerce.transaction_id}}` and `__TRIGGER_REF__{trigger_ref}__` literals).
6. Edit `SKILL.md` Final step + context_loading + subroutine-table `container.load` key inputs.
7. Edit `write-deliverables.md` Steps 5 and 9.
8. Edit `.claude/docs/analytics-tracking.md` platform-generation claims to the open-item rule.
9. Run the commands in section 7; commit the unit.

Advisory size: about 10 files and under 45 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts`
- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`
- `bun test ./.claude/hooks/tests/csp-spine.test.ts -t "stage 1"`

Install deps first if `node_modules` is absent: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

All three commands exit 0 with pasted results; the script runs green on each fixture copy; each planned criterion test passes; no planned test or fixture edited.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
