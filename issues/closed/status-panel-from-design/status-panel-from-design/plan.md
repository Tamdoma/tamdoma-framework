# Plan: status-panel-from-design

Slot A synthesis, 2026-11-21. Port of lock #775 D1–D3 from Buffalo Exterminators commit `f772a0b07`, per-mechanism (the #752 generator hunk from `61909e327` precedes it in Buffalo and is not on main — it is `status-page-schema-graph`'s leaf — so the port applies the #775 mechanism onto main's generator shape, not the literal diff).

Scope locked by brief + design: `.claude/skills/dev-build-astro/` only — `scripts/generate-status-pages.mjs`, `subroutines/finalize/page-assembly-finalize.md`, `scripts/verify-astro-architecture.js` (one self-test case), `test/lead-trigger/projects/{owned-none,shared-gtm}/src/components/StatusPanel.astro` (new fixtures). No `--schema-facts` porting (#752, sibling leaf). No consumer-repo edits (signpost 6a). No other agent or human doc names the removed behavior: the only other references to `StatusPanel`/`components_written` in the tree are `verify-astro-architecture.js:1092` (`<StatusPanel` assertion on the emitted page, unchanged), `test/scan-helpers-check2.test.js` (emitted-page body strings, unchanged), and `distinct-ga4`'s already-present panel.

## Decisions

- **D1** (lock, verbatim): remove `STATUS_PANEL_SOURCE`, its write and `components_written` from the generator. At the start of `generateStatusPages` throw `Error('STATUS_PANEL_MISSING: ' + <abs path> + ' does not exist; author it from the design\'s opening hero component before generating status pages')` when `src/components/StatusPanel.astro` is absent — before `resolveLayout`, so no write can precede it.
- **D2** (lock, verbatim): `page-assembly-finalize.md` Step 8 authors `src/components/StatusPanel.astro` before running the generator when the project ships none — on the opening hero component of the site's plainest pages (privacy or terms), never a generic light panel; one `data` prop rendering `data.hero` (`eyebrow`, `title`, `lead`), `data.block` (`heading`, `body`) and `data.home`; defined tokens and existing components only. Panel authoring is a model design choice: no test holds an expected panel (design interpretation line); the reviewing seat reads Step 8.
- **D3** (lock, verbatim): generator self-test fixtures carry a panel by default (`buildFixture` option default flips `false → true`; fixture C gets an explicit panel since it calls `write` directly); new fixture P (no panel) halts and writes nothing; `verify-astro-architecture.js` not-found self-test writes a minimal panel before spawning the generator; `test/lead-trigger` projects `owned-none` and `shared-gtm` gain the minimal `StatusPanel.astro` from Buffalo verbatim (English copy).
- **D4** (port adaptation): the throw lives at the top of `generateStatusPages` (same position as Buffalo's), so both the `--self-test` path and the CLI halt through the uncaught `Error` — message text `STATUS_PANEL_MISSING: <abs> does not exist; …` on stderr, exit 1. No `.catch` added.
- **D5** (port adaptation): drop Buffalo's co-landed #752 hunks — `routeKey`, `schemaFacts`, `--schema-facts` CLI/Step-8 text, fixture S — and the #769 forms-declaration Step-6/Step-8-adjacent text (already diverged on main). Port only: header doc, panel removal, `components_written` removal, preflight throw, self-test changes, `outputs_written` description, Step 8 paragraphs/list item 2/item 3.
- **D6** (dated correction, signpost 2a): Buffalo's own file left two stale claims of the removed behavior — the Step 8 adjacent sentence "When a route's data file or the StatusPanel is absent the generator produces it" (fixed by the Buffalo diff: "a route's data file is absent") and the validation checklist's "(the `StatusPanel` component is produced when the project has none)" (still stale in Buffalo after f772a0b07). On main both exist. Plan corrects both: intro becomes "When a route's data file is absent the generator produces it", list item 2 becomes "They render `src/components/StatusPanel.astro` fed by the data file's `meta`, `hero`, `block` and optional `home` copy", and the checklist parenthetical becomes "(`StatusPanel.astro` must exist before the generator runs; Step 8 authors it when the project ships none)". Dated 2026-11-21.
- **D7** (self-test additions, this leaf's own): beyond Buffalo's P, the self-test gains (a) `report contains no 'components_written'` (proves the report contract, criterion 2), (b) own-source check: `readFileSync(import.meta.url)` contains no `STATUS_PANEL_SOURCE` and no `components_written` (proves "generator holds no panel source", criterion 2), (c) fixture K — Korvat shape per contracts pick 1: a project with empty forms, an authored `src/pages/404.astro` and no panel; run 1 spawns the real CLI (proves exit ≠ 0 + `STATUS_PANEL_MISSING` on stderr + nothing written, criterion 1), run 2 writes a panel, reruns the CLI and asserts exit 0, `written` empty, authored 404 byte-identical and `StatusPanel.astro` present (criterion 3). P proves the halt for the library path at `generateStatusPages` entry; K proves it at the real CLI boundary.
- **D8**: single test commit before product code carries every test-side change (self-test edits in `generate-status-pages.mjs`, the one self-test write in `verify-astro-architecture.js`, the two new fixture panels). Commit message names the additions and that no existing expectation changed for `generate-status-pages.mjs` / `verify-astro-architecture.js`; a `Test-Change:` trailer names the new `test/lead-trigger/…` fixture paths. None of the three edited files is matched by `src/test-files.ts`; the new fixtures are.
- **D9**: no env, grant, or external stage. `akrogon status` shows no `Missing:` lines and `env_names: []`. The Step-8-authored panel is a model choice (D2) — unproven by construction; the reviewer reads the doc.

## Read-first

- `/.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (worktree) — mechanism source and self-test home
- `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` — the #775 diff being ported
- `git -C "…/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — the doc diff (contains non-#775 hunks; D5 drops them)
- `git -C "…/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js .claude/skills/dev-build-astro/test/lead-trigger` — the two caller fixes and fixture panels
- `/.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 8 + `outputs_written` + validation checklist
- `/.claude/skills/dev-build-astro/test/lead-trigger/run.js` and `projects/` — runner + fixtures
- `learnings/LESSONS.md` — grounding (no `grounding.index` configured: `akrogon.yaml` holds only `issues_repo`; gap, not a blocker)

## Interfaces

- `generateStatusPages({project, entries, statusLeadPath})` → `{written, written_data, preserved, skipped, findings, layout, lang, main_landmark, transport}` — `components_written` removed; throws `Error` `STATUS_PANEL_MISSING:` before any write.
- CLI: `generate-status-pages.mjs --project <dir> --forms <json> [--status-lead <path>]`; `--self-test`. Missing panel → exit 1, stderr carries the `STATUS_PANEL_MISSING:` message.
- `StatusPanel.astro` data-prop contract (unchanged): `data.hero.{eyebrow,title,lead}`, `data.block.{heading,body}`, `data.home`.
- Callers of the generator (all owned): finalize Step 8 (doc), `verify-astro-architecture.js` not-found self-test (panel write added), `test/lead-trigger/run.js` (fixtures supply the panel). No other consumer reads `components_written` (grepped repo-wide).
- Unchanged consumers: `.claude/hooks/infrastructure/deliverable-verification.ts` `collectRouteObligations` still requires `StatusPanel.astro` in `outputs_written` (entry stays, description changes).

## Acceptance criteria → tests

| # | Criterion (brief) | Observation that proves it | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | No panel ⇒ non-zero exit + `STATUS_PANEL_MISSING` + nothing written (fixture P and Korvat shape) | `generateStatusPages` throws at entry; CLI exits 1 with message on stderr; no `src/pages` created, no `src/data/pages/404.json`, authored 404 untouched | `akrogon run-check --name gen-self-test -- node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` | seconds | generator or its fixtures change |
| 2 | Generator holds no panel source; report has no `components_written`; Step 8 says lock D2 | self-test own-source check (no `STATUS_PANEL_SOURCE`, no `components_written`) + report-key check; Step 8 read by reviewing seat (model choice, no case) | same self-test; review read | seconds | generator or Step 8 changes |
| 3 | Korvat shape after Step 8: authored panel + no forms + project 404 ⇒ exit 0, 404 byte-identical, `StatusPanel.astro` exists | self-test K run 2: `report.written` empty, 404 content `===` authored bytes, panel present | same self-test | seconds | generator or fixtures change |
| 4 | Not-found self-test + lead-trigger `owned-none`/`shared-gtm` pass with minimal panels | `404-emitted-passes` case PASS; `lead-trigger: ok` | `akrogon run-check --name sb-arch-source-checks -- npm run -s test:sb-arch-source-checks`; `akrogon run-check --name lead-trigger -- npm run -s test:lead-trigger` | seconds / minutes (playwright e2e) | architecture verifier or lead-trigger fixtures change |

The generator `--self-test` is not a package script; the leaf's report names its run (design interpretation).

## Implementation notes

- 2026-11-21 (check.fix, B's F2 handoff): extend each fixture's no-write assertion to cover the panel path itself — P asserts `!existsSync(src/components/StatusPanel.astro)` after the halt, K run 1 asserts the panel stays absent before run 2 writes it. Rule: a "writes nothing" case must name every write site the product could touch, the panel included, or a write-before-throw passes green (B's probe: a mutated generator writing the panel before throwing left both checks green). Executable check: replay the write-before-throw mutation; both P and K run-1 checks go red.

### Condition checks on decisions (skill rule)

- **D1 halt must precede every write (criterion 1 "writes nothing", incl. seeded data).** Reachable violation: a write before the throw. Cases: P (no `src/pages`, no `src/data/pages/404.json` after call), K1 (authored 404 byte-identical, no `form-error.astro`). The throw sits at function entry before `resolveLayout` — no write exists on main before that point, so D1's placement is the only reachable violation and P/K1 catch it.
- **D1 must halt even when no page would be written (criterion 1's Korvat shape: preserved 404 + empty forms).** K1: the authored-404 project. Pre-change the generator exits 0 writing nothing — shown red.
- **D4's exit status at the CLI boundary.** K1 spawns `process.execPath` on the real file (same pattern as `verify-astro-architecture.js`'s generator spawn) — a library-only check could not observe the CLI's exit code.
- **K2's byte-identical + panel-exists conditions.** K2 passes pre-change (preservation already holds) → red shown via temporary edit: `generateStatusPages` writes `404.astro` unconditionally, K2's `=== authored404` and `written` checks fail; edit discarded before commit. Recorded below.
- **D3 fixture defaults.** `buildFixture` `statusPanel: true` default change is test-only; cannot violate a criterion.
- **D2 Step 8 wording.** Model choice per design; no case. Reviewer reads.
- **D6 checklist/intro corrections.** Doc claims only; the self-test's criterion-1 checks hold the behavior.

## Waves

Every wave holds one unit → serial-solo? No: U1 and U2 edit disjoint paths (code vs doc), share no test resource, and neither depends on the other to verify.

- **Wave 1** (2 workers):
  - **U1** — `scripts/generate-status-pages.mjs`: remove `STATUS_PANEL_SOURCE` + its write + `components_written` (report key, JSDoc, header doc); add preflight throw at `generateStatusPages` entry. Proof: `gen-self-test` green.
  - **U2** — `subroutines/finalize/page-assembly-finalize.md`: `outputs_written` StatusPanel description → "authored in Step 8 from the design's opening hero component when the project ships none; generated page bodies render it exclusively"; Step 8 intro (`a route's data file is absent`; "StatusPanel" without `when present`), new panel-authoring paragraph per D2, list item 2, item 3 drop `components_written`, checklist parenthetical per D6. Proof: reviewer read; no command.

## Test-side changes in the test commit (before product code)

1. `generate-status-pages.mjs` selfTest: `buildFixture` default `{ statusPanel = true }`; drop 'A: missing component produced' and 'A: produced panel renders data' checks; add own-source check + report-shape check; add fixture P (library throw); add fixture K (CLI spawn, two runs); fixture C gains explicit panel write; 'B: authored component kept' drops `components_written` assertion.
2. `verify-astro-architecture.js` `runSourceChecksSelfTest` not-found case: write minimal `StatusPanel.astro` into the materialized project before `spawnSync`.
3. New files: `test/lead-trigger/projects/owned-none/src/components/StatusPanel.astro`, `test/lead-trigger/projects/shared-gtm/src/components/StatusPanel.astro` (Buffalo's 12-line fixture verbatim).

## Red evidence (recorded at planning)

`akrogon run-check --name gen-self-test -- node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` → exit 1, log `implementation/check-gen-self-test-1795216311456-2449718.log`. Intended reds (pre-change state, all caused by the missing #775 mechanism):

- `[FAIL] A: report has no components_written — written,written_data,components_written,...` (criterion 2)
- `[FAIL] A: no panel source in generator` (criterion 2)
- `[FAIL] P: missing panel halts` (criterion 1)
- `[FAIL] P: nothing written` (criterion 1)
- `[FAIL] K: missing panel exits non-zero — status 0` (criterion 1, Korvat shape: exit 0 writing nothing on authored-404 + empty forms)
- `[FAIL] K: missing panel message` (criterion 1, report JSON instead of STATUS_PANEL_MISSING)

Violation edit for K2 (`if (false && fs.existsSync(abs))` bypass of the preserved branch), run `gen-self-test-violation`, log `implementation/check-gen-self-test-violation-1795216317187-2451711.log`: `[FAIL] K: nothing written with authored 404 — ["src/pages/404.astro"]`, `[FAIL] K: 404 byte-identical`, `[FAIL] K: nothing written` (proves K2's byte-identical and nothing-written conditions fail on the violation). Edit discarded; the same run also crashed on a downstream A check that assumed `preserved[0]` — expected fallout of the violation, not a test defect.

Post-change greens still owed at implement end: `gen-self-test`, `sb-arch-source-checks` (`npm run -s test:sb-arch-source-checks`), `lead-trigger` (`npm run -s test:lead-trigger`).
