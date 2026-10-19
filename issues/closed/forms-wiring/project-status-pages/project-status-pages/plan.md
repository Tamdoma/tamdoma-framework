# Plan: project-status-pages

Slot A synthesis, `debate: no`. Integrates `brief.md` and `design.md` against the live surfaces:
`generate-status-pages.mjs`, `scan-helpers.js`, `page-assembly-finalize.md`, the lead-trigger
fixtures, and the `real-site-first-form-status` proof case (merged forms-capture-cases).

## Decisions

- **D1 Generated page bodies hold only components.** `INLINE_SECTION` is deleted; every generated
  page renders `src/components/StatusPanel.astro`. When no project `StatusPanel.astro` exists the
  generator writes one (props `{ data }`, renders `data.hero`, `data.block`, `data.home` fallback),
  reports it in `components_written`, and imports it. A project-authored `StatusPanel.astro` is
  used verbatim and never rewritten (criterion 3).
- **D2 Page data is keyed by full route.** The data path mirrors the page under `src/pages/`:
  `src/pages/<p>.astro` reads `src/data/pages/<p>.json` (`/thank-you` → `thank-you.json`,
  `/offers/a/thanks` → `offers/a/thanks.json`). This is the design's open question; it removes the
  basename collision that denied two offers their own copy (criterion 2) and also removes a latent
  Check 3 shared-data violation the flat key caused.
- **D3 Missing page data is produced, authored data is never touched.** When no file exists at the
  route-mirrored path the generator writes one (`meta.title`, `meta.description`, `hero`, `block`,
  `home`, plus one string slot per remaining required layout prop seeded `'TODO'`), reports it in
  `written_data` and emits `STATUS_DATA_SEEDED:<path>` findings listing every seeded prop.
  An existing file at that path is project-authored: it is left byte-identical and the current
  `STATUS_PROP_UNSATISFIED` skip still applies when it lacks a required prop (authored data wins;
  the finding names the deficit). Preserved page targets never get data or component writes.
- **D4 Report shape.** `written` stays page paths only (lead-trigger `assertSorted` contracts
  unchanged); data files land in `written_data[]`, components in `components_written[]`.
- **D5 The tag scanner strips non-markup text first.** One helper `stripNonMarkupText(body)` in
  `scan-helpers.js` removes self-closing `<script|style>`, bodied `<script>`/`<style>` blocks, and
  `<!-- -->` comments, replacing them with equal-length whitespace so reported line numbers stay
  accurate. `findFirstDisallowedHtmlTag`, `countAllDisallowedTags` and `findSuspiciousTags` scan the
  stripped body (criterion 4); `findLiteralTextContent` reuses the helper, replacing its three
  identical strip steps — order (self-closing, bodies, comments) is unchanged. Check 2's rule,
  allowed/denied lists and callers are untouched (design: Check 2 unchanged).
- **D6 Finalize doc names the produced assets.** `page-assembly-finalize.md` Step 8, the
  `outputs_written` frontmatter and the validation checklist record the produced
  `src/components/StatusPanel.astro`, the route-mirrored `src/data/pages/<path>.json` (produced
  when absent), and the seeded-copy findings; Step 11's "same-stem project data file" wording
  becomes "route-mirrored data file", which now also covers files Step 8 produced.
- **D7 Seeded copy is em-dash-free** so the emitted assets do not create work for the
  `emdash-forms` sibling leaf.
- **D8 No new credentials.** `akrogon status project-status-pages` shows no `Missing:` lines and
  `env_names` is empty; the wiring proof consumes `FORMSPARK_TOKEN`, `FORMSPARK_WORKSPACE_ID` and
  `BOTPOISON_PUBLIC_KEY` through
  `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env` (the holder merged
  forms-capture-cases runs used; verified present, values never printed), plus
  `--consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`.
- **D9 Proof rerun is one case.** Criterion 5 is the existing
  `--case real-site-first-form-status` case at this leaf's head: the planted site has no
  `StatusPanel`, no status page data and no status pages. Green requires `status-pages-emitted`
  plus a `post-build-gate-clean` whose rows do not fail on status assets.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` — emission loop `:268-340`,
  `INLINE_SECTION` `:30-39`, `pagePathOf`/propExpr/loadBindings, self-test fixtures
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — tag scanners
  `:77-140`, `findLiteralTextContent` strip steps `:142-152`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` — Check 2 `:39-68`,
  Check 3 page-data rules `:71-164`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 8
  `:208-250`, Step 11 `:298-315`, `outputs_written` `:40-56`, checklist `:355-371`
- `.claude/skills/dev-build-astro/test/lead-trigger/` — `run.js` report contracts,
  `projects/distinct-ga4` route-keyed fixture data, `projects/*/src/components/StatusPanel.astro`
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — `realCase('site-first-form-status')`
  `:2454-2537`, `finalizeGateFailures` `:2307-2343`
- `.claude/workflow/scripts/lib/blueprint-fixture.ts` — `statusPages:false` withholding `:226-235`,
  `STATUS_PAGE`/`STATUS_DATA` authored shapes
- `learnings/history/2026-10-08-manifest-determinism-rewrites-checksums.md` — rerun only what the
  leaf owns; report.json artifacts live under the leaf's implementation/evidence folder

## Interfaces used

- `generateStatusPages({project, entries, statusLeadPath})` report keys:
  `written`, `preserved`, `skipped`, `findings`, plus new `written_data`, `components_written`
- New finding token `STATUS_DATA_SEEDED:<data-path>:<props...>`; existing
  `STATUS_PROP_UNSATISFIED`, `STATUS_PAGE_REPAIR`, `STATUS_LAYOUT_MISSING`,
  `STATUS_LEAD_SCRIPT_MISSING`, `STATUS_MAIN_LANDMARK_MISSING` unchanged
- `stripNonMarkupText(body)` exported from `scan-helpers.js`; consumed by the three tag scanners
  and `findLiteralTextContent`
- `node generate-status-pages.mjs --project <dir> --forms <json>` CLI unchanged
- Proof runner: `bun --env-file=<holder>/.env run-formspark-build-wiring-proof.ts --consumer-root <pool root> --case real-<name>`

## Waves

Serial-solo: W2 consumes W1's landed behavior, and W1's three units share the generator file, so
each wave holds one unit and A implements the plan itself per the serial-solo rule.

| Wave | Unit | Owned paths | Shared test resource | Depends on |
|------|------|-------------|----------------------|------------|
| W1 | U1: generator + scanner + docs | `generate-status-pages.mjs`, `scan-helpers.js`, `page-assembly-finalize.md` | none | — |
| W2 | U2: live proof rerun | implementation evidence only (`report.json`, finalize/call logs) | trusted consumer pool root `proof-34b/consumer`, real provider GETs | U1 |

## Verification — criterion → observation map

| # | Criterion | Proof | Size | Rerun trigger |
|---|-----------|-------|------|---------------|
| 1 | First-form site with no status component or page data builds status pages that pass Check 2 | `akrogon run-check --name status-pages-generator -- node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` — fixture A has no StatusPanel and a no-data route; asserts `components_written`, `written_data`, `<StatusPanel data={data} />`, and `findFirstDisallowedHtmlTag` null on every generated page body. Criterion 5's live run is the end-to-end proof. | seconds | generator or scanner changes |
| 2 | Two offers with different thank-you routes get own page data | Same check: fixture G (`/offers/a/thanks` + `/offers/b/thanks`, same stem) asserts two distinct `written_data` files and per-route imports; lead-trigger `distinct-ga4` contract moved to `merci/contact.json` + `merci/devis.json` (`bun run test:lead-trigger` proves at e2e). | seconds (self-test); minutes (lead-trigger) | data keying changes |
| 3 | Project-authored status page or component kept unchanged | Same check: fixture A authored `form-error.astro` byte-identical + `STATUS_PAGE_REPAIR` findings; fixture B authored `StatusPanel` untouched (`components_written` empty); fixture H authored route-mirrored data byte-identical. | seconds | preservation logic changes |
| 4 | Tag in script/comment not reported; same tag in markup is | `akrogon run-check --name status-tag-scan -- bun test ./.claude/skills/dev-build-astro/test/scan-helpers-check2.test.js` — script, self-closing script, style, comment and mixed cases for denied and suspicious tags, line numbers asserted. | seconds | scanner changes |
| 5 | Real finalize session at leaf head produces missing status assets; built site admitted by Check 2 and post-build gate; recorded with revision, date, command | `akrogon run-check --name live-first-form-status -- bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer --case real-site-first-form-status` — report.json `status-pages-emitted` and `post-build-gate-clean` assertions, `consumer_revision`, `run_at_utc`; evidence saved under this leaf's `implementation/evidence/real-site-first-form-status/`. | hours | any U1 diff |

Restart boundaries (slow-run leaf): `--case site-first-form-status` is the single restartable unit;
the runner wipes and replants its consumer root itself. U1 suites rerun after any source edit.

## Doc checklist

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 8,
  `outputs_written`, Step 11 wording, validation checklist (D6).
- No agent doc is affected; `dev-build-astro/SKILL.md` does not describe status emission internals.

## Known limitations / notes

- `post-build-gate-clean` historically carries non-status fixture noise (Check 16/18 naming,
  `nav-closure` spec shape, `href-gate` `/about`, `schema-conformance` route form) produced by page
  assembly and planted fixtures — surfaces this leaf does not own. The rerun is judged on the
  status-relevant rows; any remaining noise is recorded verbatim in the report, not repaired here.
- A project data file that exists but lacks a required prop stays a `STATUS_PROP_UNSATISFIED` skip:
  authored data is never mutated. This preserves the override rule; the finding names the deficit
  and owner.
- `Test-Change` trailer: the test commit touches the existing generator self-test block and moves
  two committed lead-trigger fixture data files, so the trailer rule applies; the new
  `scan-helpers-check2.test.js` is additive.

## Red-run evidence (plan.synthesis, 2026-10-18)

`check status-pages-generator: 1` — `check-status-pages-generator-1792310363848-1271784.log`, 17
failures, intended red:

- no `written_data`/`components_written` report keys (D3, D4)
- `offers/x/thanks` skipped `STATUS_PROP_UNSATISFIED` (flat basename keying, D2)
- `offers/b/thanks` skipped instead of seeded (D3)
- `StatusPanel` neither produced nor used; `INLINE_SECTION` `<section>` fails Check 2 at line 6 (D1)
- fixture G routes share one flat data file; H page not emitted (D2)

`check status-tag-scan: 1` — `check-status-tag-scan-1792310368615-1276314.log`, 4 pass / 6 fail,
intended red: `<section>`/`<p>`/`<h1>` inside comments and script bodies still reported by
`findFirstDisallowedHtmlTag`/`countAllDisallowedTags`; `<svg>` inside script/comment flagged by
`findSuspiciousTags`. The four markup-resident tag tests already pass.
