# Brief 1 (U1): working_title name order, init refusal, plan-log reason

## 1. Goal

A planned satellite site takes its brand name from config `working_title` unless `business_name_override` is set or the site already has a recorded persona. Init refuses bad titles on fresh networks. A cycle-free legacy ledger draws for a bad title and logs why. Update cycles fail. Ledger-less previews never halt on a name. Plan decisions D1-D7 and D13 (SKILL.md part).

## 2. Numbered acceptance criteria

Planned tests already on the branch (you run them, you never edit them):

1. `init.test.ts` "working-title-name C3" (5 cases) green: fresh-path refusal `HALT: WORKING_TITLE_INVALID: …` / `HALT: WORKING_TITLE_CLASH: …` naming the site(s) and title, before any hosting-ledger `assign` or file write. An overridden site's title is never checked. The existing-ledger branch is unchanged.
2. `network-plan.test.ts` describe "working-title-name" (10 cases) green: C1 title through persona/sitemap/schema; C2 override wins; C4 recorded name kept on a pre-cycle replan and on an update-cycle site with an artifact persona and no snapshot; C5 cycle-free legacy draw plus a `network-plan-name-draw` phase_log entry, title reservation before draws, update-cycle `WORKING_TITLE_INVALID`/`WORKING_TITLE_CLASH` failure, ledger-less preview all `drawn`.
3. `bun run hooks:typecheck` and `bun run skills:typecheck` exit 0.

Other existing tests in these files and other suites WILL go red: their fixture titles (`'site-1 Fixture'`, `'site-1 Fixture Guide'`) fail the new init rule, and some assert drawn names. That is expected. A fixes those test files after your commit. Do not touch them and do not report them as mismatches.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/site-identity/working-title-name/plan.md` (Decisions D1-D7, Interfaces).
- `.claude/skills/_shared/scripts/site-draws.ts:185-225, 539-1089` (name block about line 864-920; reservedNames about 700-718; kept-persona scan about 597-631).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:185` (`BUSINESS_NAME_PATTERN`), `:623-635` (`businessNamesClash`), `:733-760` (`allocateBusinessName`, the pattern to copy for a result union).
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts:179-230`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:404-406, 527-605, 762-780, 903-955`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/_shared/scripts/site-draws.ts`, `.claude/skills/arch-define-entity/scripts/generate-persona.ts`, `.claude/skills/arch-plan-satellite-network/scripts/init.ts`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/skills/arch-plan-satellite-network/SKILL.md`. Prerequisites: none. Shared test resource: none.

- **generate-persona.ts.** Export `BUSINESS_NAME_PATTERN`. Add `export function workingTitleRefusal(siteId: string, title: string, fixed: ReadonlyArray<{ name: string; site_id: string }>): { code: 'WORKING_TITLE_INVALID' | 'WORKING_TITLE_CLASH'; detail: string } | null`. It returns INVALID when the title fails `BUSINESS_NAME_PATTERN`, with detail `<site>: working_title "<title>" fails the persona name rule <BUSINESS_NAME_PATTERN.source>`. It returns CLASH when `businessNamesClash` hits an entry whose `site_id !== siteId`, with detail `<site>: working_title "<title>" clashes with <other site_id> name "<name>"`. Otherwise it returns null. This is the only rule definition; never copy the regex.
- **init.ts (D5).** On the fresh path only: after the existing-ledger branch returns and before the effective-domain loop (`PLANNED_DOMAIN_UNBUILDABLE`). Build fixed names, one per site: `business_name_override ?? working_title`. For each site with no override, call `workingTitleRefusal(site_id, working_title, fixed)` and throw `new Error('HALT: ' + code + ': ' + detail)` on the first refusal. Never read an overridden site's title.
- **site-draws.ts (D1, D2, D6, D7).**
  - `EffectiveSite` gains `working_title: string`, filled by `effectivePreviewSite`. `SiteDrawResult` gains `name_reason?: string`.
  - Recorded names: for every affected site that is not a kept persona (the existing snapshot scan), read `<artifact_root>/<site>/01-persona/persona.json` when it exists, through `loadPersona`, in every mode (ledger null, no cycles, cycles). Treat an `ArtifactLoadStop` the way the kept scan does (`runFailure`). Only the name is used: the site does not become kept, and its cell and identity still draw as today.
  - Reservation before the site loop: push artifact-recorded names into `reservedNames` (beside peers, kept and overrides). Then one pass over affected sites in config order: a site with no override, no kept persona and no recorded name gets `workingTitleRefusal(site, title, reservedNames)`, where `reservedNames` by then includes titles accepted earlier in this pass. Null means accept: push `{ name: title, site_id }` into `reservedNames`. Otherwise keep the refusal for that site.
  - Name block order: (1) override (existing branch, including its clash failure); (2) kept name; (3) artifact-recorded name; (4) accepted title; (5) refusal. For (5): when the ledger is non-null and has `update_cycles.length > 0` (the existing `updateMode`), mark the site `failed` with `previewFailure(new Error('HALT: ' + code + ': ' + detail), code, detail, true)`, the same shape as the existing name failures, set `blocked = true` and `continue`. Otherwise run today's `allocateBusinessName` draw and set `name_reason = code + ': ' + detail` on the drawn result.
- **network-plan.ts (D6).** `planSites` returns the drawing sites as `{ site_id, reason, name }` (from `draw.name_reason` and `draw.business_name`). On success, one `updateNetworkLedger` call appends, in order, one entry per drawing site and then the completed `network-plan` entry. Each drawing-site entry is `{ phase: 'network-plan-name-draw', site_id, started_at: now, completed_at: now, status: 'skipped', input_hash: inputHash, output_hash: '', deliverables: [], error: reason + '; drew "' + name + '"' }`. The failed-entry path is unchanged. No ledger schema change.
- **SKILL.md (D13).** One sentence in the `scripts/init.ts` paragraph (the fresh-path title refusal and its two codes) and one in the `scripts/network-plan.ts` paragraph (name order; the cycle-free draw with its `network-plan-name-draw` skipped entry; the update-cycle failure).

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture file (anything under a `test/`, `tests/` or `fixtures/` path, or `*.test.ts`). A owns test alignment, and the leaf rule forbids worker test edits. Exception: none. A planned test that stays red once your code is right is a mismatch you return.
- Do not change `build-pools.ts`, `dilutor-fit.ts`, the ledger schema or the config schema. D8 keeps the consumers unchanged, and a schema change forces version bumps. Exception: a revised brief.
- Do not change identity, cell or contact-pair reuse for artifact-recorded sites. D1 limits step 2 to the name. Exception: a revised brief.
- Do not stop processes by pattern. Return a mismatch with evidence instead of changing scope or an interface.

Reasons restated: tests are A's; consumers and schemas stay unchanged by design; artifact-recorded sites change only the name; any scope change goes back to A as a mismatch.

## 6. Ordered steps

1. `generate-persona.ts`: export and add `workingTitleRefusal`.
2. `init.ts`: the refusal (criterion 1). Run the C3 command until green.
3. `site-draws.ts`: recorded names, reservation pass, name block, `name_reason`.
4. `network-plan.ts`: reason entries. Run the network-plan command until green (criterion 2).
5. SKILL.md sentences.
6. Typechecks (criterion 3). Commit once, with a message `feat(working-title-name): …`, no co-author line.

Advisory size: 5 files, under 30 turns.

## 7. Commands

Run from your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

- `akrogon run-check --name u1-c3 -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/init.test.ts -t "working-title-name C3"`
- `akrogon run-check --name u1-plan -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "working-title-name"`
- `akrogon run-check --name u1-hooks-tc -- bun run hooks:typecheck`
- `akrogon run-check --name u1-skills-tc -- bun run skills:typecheck`

## 8. Done-when, evidence and report

All four commands exit 0, cited by their `check <label>: <exit> <path>` lines. Return your commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
