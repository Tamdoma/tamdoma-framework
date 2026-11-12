# Plan: display-design-rule-owner

One owner per rule text; the context builder prints each once for the writers that need it. No model session, no paid run. All proofs are free. Worktree `/home/ivan/.akrogon/worktrees/framework/display-design-rule-owner`, base `d41fd0ce3f`.

## Decisions

- D1. Display rule owner file: `write-satellite-content/subroutines/shared/display-copy-rule.md` — same owner-file pattern as `cross-site-copy-rule.md`. Both `targeted/display-copy.md` and `targeted/repair-display.md` drop their word-for-word paragraph; each keeps one pointer line naming the owner file. `DISPLAY_COPY_RULE` in `home-display.ts` is deleted.
- D2. Builder append for the display rule: inside `buildContext`, after the subroutine sections and the forms/formspark append, one guarded append — skill `write-satellite-content` or `write-satellite-batch` AND `selected` containing `targeted/display-copy` or `targeted/repair-display` — pushes `## Rule: display copy\n\n<file contents>` read from `join(emitDir, 'subroutines/shared/display-copy-rule.md')` through the existing `section()` helper (missing file fails like any section). `emitDir` is the batch parent for `write-satellite-batch`.
- D3. Builder append for the package rules: same location, guarded on `skillName === 'design-satellite-homepage' && selected.includes('units/site-design') && selected.includes('repairs/site-design-repair')`, pushing `## Rule: site package\n\n${SITE_PACKAGE_RULES}` imported from `../libraries/site-design`. Printing the live export answers the brief's "printed from `sitePackageRules`" (the constant is `sitePackageRules()` evaluated once at module load) and guarantees the printed values are the same export the check reads.
- D4. `network-plan` route keeps no package list: it selects only `units/network-plan`, which never carried the block. The guard names both selected docs, so any route selecting only one gets no append.
- D5. Both docs lose their `## The rules` heading plus fenced block. The `pinning` field description in `units/site-design.md` is reworded "SITE_PACKAGE_PINNING below" → "the SITE_PACKAGE_PINNING rule" (it binds the appended section, not the deleted block). No other pointer needed: the appended `## Rule:` section is self-evident.
- D6. `check-design-instructions.ts`: `checkRuleBlock` and its call go; the header comment and `--check-subroutines` help text stop promising a verbatim rule block. All other checks untouched. The two deleted tests are the verbatim-block test and the staged-rule-block agreement test in `design-instructions.test.ts`.
- D7. Byte-equality (criterion 3) is proven by a base-vs-head one-off diff in the verification step, plus a committed test asserting no unaffected route contains either rule text. "Byte for byte" against the base cannot be a committed test (nothing in-repo to diff against); the committed test pins absence, the run command pins equality.
- D8. New owner file carries the paragraph verbatim from `DISPLAY_COPY_RULE` (single-quoted → plain prose, no code quoting). Its heading style matches sibling shared files.

## Read-first

- `.claude/skills/_shared/scripts/context-build.ts` (`buildContext`, `selected`, `emitDir`, `section()`)
- `.claude/skills/_shared/scripts/context-pages.ts` (`checkFit`, `paginate`, `PAGE_USABLE`)
- `.claude/skills/_shared/scripts/inject-context.ts` (`--page` emit path)
- `.claude/skills/write-satellite-content/scripts/home-display.ts` (`DISPLAY_COPY_RULE`, `FIELD_CHECK_CODES`)
- `.claude/skills/write-satellite-content/subroutines/{targeted/display-copy.md,targeted/repair-display.md,shared/cross-site-copy-rule.md}`
- `.claude/skills/write-satellite-content/test/{home-display.test.ts,cross-site-copy-rule.test.ts}` (handoff-fixture pattern via `TEST_SPEC_ROOT_ENV`)
- `.claude/skills/write-satellite-batch/SKILL.md` (`batch.repairs.display → targeted/repair-display`, `batch.reads.repair`)
- `.claude/skills/_shared/libraries/site-design.ts` (`sitePackageRules`, `SITE_PACKAGE_RULES`, `MANIFEST_VERSION`, `validateSitePackage`)
- `.claude/skills/design-satellite-homepage/{SKILL.md,subroutines/units/site-design.md,subroutines/repairs/site-design-repair.md,scripts/check-design-instructions.ts,test/design-instructions.test.ts}`
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (`displayCopyHandoff`, `route: 'display-copy'`, `spec_path: ''`)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (`REPAIR_OWNERS` — no `display` entry)
- `.claude/hooks/tests/context-paging-walk.test.ts` (route enumeration; fit safety net)

## Needed interfaces (all existing)

- `buildContext({skillName, handoffPath, routeArg?})` → `BuildResult{text}` — the append target.
- `SITE_PACKAGE_RULES`, `sitePackageRules(overrides)`, `MANIFEST_VERSION` from `../libraries/site-design`.
- `TEST_SPEC_ROOT_ENV` (`resolveRepoPathWithOps`) for handoff paths in tests.
- `checkSubroutines(dir?)` keeps its signature; callers unchanged.

## Answered `Open for the plan:`

- Display create dispatch: `design-prep.ts` `displayCopyHandoff` → `mode: direct`, `skill: write-satellite-content`, `route: display-copy` → `selected = ['targeted/display-copy']`, `spec_path: ''`. Display repair: `write-satellite-batch` batch unit `repair.kind: 'display'` → `selected` gets `targeted/repair-display`. A non-batch repair handoff to `write-satellite-content` fails `cross-owner-write` (`REPAIR_OWNERS` has no `display`), so no third dispatch path exists.
- Owner file (D1): a new shared file both routes' `buildContext` reads, since `targeted/display-copy.md` is create-route-only and cannot serve the repair dispatch.
- `network-plan` route: never shows the package list today; unchanged (D4).
- Paging: `paginate` slices `result.text` at line breaks ≤ `PAGE_USABLE`; one append lands once across pages. Each context section's own longest line stays a rule-sentence line already inside `PAGE_USABLE` (the `SITE_PACKAGE_BINDING` sentence is ~1 KB).

## File/criterion checklist

### Wave 1 — product

- **U1 (display rule delivery + deletions)** — owns:
  - `write-satellite-content/subroutines/shared/display-copy-rule.md` (new)
  - `write-satellite-content/subroutines/targeted/display-copy.md`, `targeted/repair-display.md` (paragraph out, pointer in)
  - `write-satellite-content/scripts/home-display.ts` (`DISPLAY_COPY_RULE` deleted)
  - `write-satellite-content/test/home-display.test.ts` (`DISPLAY_COPY_RULE` describe + import deleted)
  - `_shared/scripts/context-build.ts` (both D2 and D3 appends — shared with U2; U1 lands first or the worker owns the file's whole diff)
- **U2 (design rule delivery + deletions)** — owns:
  - `design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` (rules section deleted, pinning wording)
  - `design-satellite-homepage/scripts/check-design-instructions.ts` (`checkRuleBlock` + call + comments)
  - `design-satellite-homepage/test/design-instructions.test.ts` (two tests deleted, comment touch-ups)

U1 and U2 both touch `context-build.ts`; the diff is one contiguous block, so a single worker (or serial-solo) owns it. If run as workers, wave 1 = U1 alone, wave 2 = U2 (U2's test-green depends on the same builder diff). Doc lines: `display-copy.md`, `repair-display.md`, `site-design.md`, `site-design-repair.md`, `display-copy-rule.md` (new) — no agent doc, README, AREA or guide affected.

### Wave 2 — tests (commit before product code)

- `write-satellite-content/test/display-copy-rule-context.test.ts` (new): T1 create, T2 repair, T3 unaffected-skill absence + no `DISPLAY_COPY_RULE` export + both docs lack the paragraph.
- `design-satellite-homepage/test/site-package-rules-context.test.ts` (new): T4 default, T5 repair-input, T6 moved-together/network-plan absence + docs absence.

## Criterion → test/proof map

Each case runs `buildContext` on a handoff written under a `TEST_SPEC_ROOT_ENV` tmp dir, resolved via `'/.spec/<name>.json'` (cross-site-copy-rule.test.ts pattern). `occurs(text, s)` counts non-overlapping occurrences.

**C1** — display rule owned once, delivered once per dispatch, no constant/copy.
- T1 `write-satellite-content` + handoff `{route: 'display-copy'}` (the shape `displayCopyHandoff` writes, `spec_path: ''`): `occurs(text, readFileSync(ruleFile)) === 1` and `text` contains `## Rule: display copy`. State before: today the rule text rides inside the subroutine doc. Failure caught: owner file dropped from the append or included twice.
- T2 `write-satellite-batch` + `work.items: [{unit_id, repair: {kind: 'display', items: [...]}, path, spec_path}]` (repair reads keys `path`, `spec_path` present): same once-assertions.
- T3 sibling assertions: `import('../scripts/home-display')` has no `DISPLAY_COPY_RULE` key; both targeted docs do not contain the rule paragraph; `write-satellite-content` `prep`-route context contains zero occurrences (also covers C3 absence for the sibling skill); a `write-satellite-batch` handoff with a `paragraphs`-repair item contains zero occurrences (batch non-display unit). Boundary: real builder. Size: seconds. Rerun: `bun run test:satellite-content`. Red shown now: no append exists → T1/T2 fail on `occurs === 0`.

**C2** — package rules printed once from `sitePackageRules`, values move with the check's export, no doc copy.
- T4 `design-satellite-homepage` + handoff `{route: 'default'}`: `occurs(text, SITE_PACKAGE_RULES) === 1`, contains `## Rule: site package`. Before: twice (both subroutine docs). After: once.
- T5 repair-input handoff `{route: 'default', inputs: {repair: {kind: 'design'}}}` (REPAIR_OWNERS `design → design-satellite-homepage/default`): `occurs === 1`.
- T6 same-build assertions: `text` contains `` `manifest_version is ${MANIFEST_VERSION}` `` — printed value is the same export `parseSitePackage` refuses on (D3 makes them literally the same object); `text` does not contain `sitePackageRules({manifestVersion: 999})` (a stale literal copy fails); `network-plan` route context contains zero occurrences of `SITE_PACKAGE_RULES`; both design docs do not contain `SITE_PACKAGE_RULES` verbatim. Boundary: real builder. Size: seconds. Rerun: `bun run test:homepage-design`. Red shown now: no append → `occurs === 0` (the doc copies carry it twice today, so `occurs === 2` also fails the `=== 1` assertion at red-time — recording whichever count the run prints).
- Deliberate break recorded at red time: temporarily changing the append to a stale literal (or `sitePackageRules({manifestVersion: 3})`) must turn T6's contains-assertion red — the builder printing anything but the live export is caught. Discarded before the test commit; recorded output below the run log line.

**C3** — unaffected routes byte-identical; added text is fit-measured.
- Committed pin (in T3/T6): per-route absence assertions for `prep`, `paragraphs`-repair batch and `network-plan`.
- Proof (one-off, run at implement verification): `tools/context-hash.ts`-free — a `bun -e` script that enumerates route cases exactly like `context-paging-walk.test.ts` (`routeCases` over `fm.routes`, `routeArg: route`), writes the same minimal direct handoffs, prints `skill/route<TAB>sha256(text)`, run under `git worktree` checkouts of `d41fd0ce` and HEAD, then `diff` — equal except `write-satellite-content/display-copy` and `design-satellite-homepage/default`. Boundary: real builder over every routed skill. Size: minutes (two checkouts, one build each). Rerun trigger: any edit to `context-build.ts`, skill frontmatter, or injected docs.
- Fit-measured: `checkFit`/`paginate` run inside `inject-context.ts --page` and `batch-size-fit.ts` on `result.text` which now includes both appends; `context-paging-walk.test.ts` (hooks:selftest) stays green as the standing proof no route exceeds `PAGE_COUNT`.

**C4** — display check and package check accept/refuse unchanged.
- Proof: `home-display.test.ts` gate describe and the `check-site-design*.test.ts` suites — unchanged cases, still green. `bun run test:satellite-content` and `bun run test:homepage-design`. Size: minutes. Rerun: same commands; no new machinery.

**C5** — no doc↔rule word-for-word comparison remains; other `checkSubroutines` checks unchanged.
- Proof: `grep -rn 'DISPLAY_COPY_RULE\|checkRuleBlock' .claude/` → zero hits outside deleted-line history; `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` exits 0 on the edited docs; `design-instructions.test.ts` remaining cases (vendored skill, constraint rule/override, spread rules, FORBIDDEN_TOKENS, `--spec` accept+refuse) stay green under `bun run test:homepage-design`. Size: seconds/minutes.

## Red-at-planning record

- `check display-rule-red: 1` — `implementation/check-display-rule-red-1794402407312-582384.log`: 3 fail (owner file missing → `occurs` 0 on create and repair; `DISPLAY_COPY_RULE` still exported; docs still hold the paragraph), 1 pass (unaffected-route absence, already green). First run also recorded a setup gap — no `node_modules`; `bun install --frozen-lockfile --backend=copyfile` resolved it (`check-display-rule-red-1794402402671-577851.log`).
- `check site-rules-red: 1` — `implementation/check-site-rules-red-1794402408948-584149.log`: 3 fail (`occurs` is 2 not 1 on both default and repair contexts — the today's-double-list defect itself; docs hold the list verbatim), 2 pass (moved-together trivially green on doc copies; network-plan absence green).
- Deliberate break for criterion 2, recorded and discarded: temp append printing `SITE_PACKAGE_RULES` in `context-build.ts` gave `APPENDED_EQUALS_LIVE_EXPORT=true` (`check-probe-live-export`, `implementation/check-probe-live-export-1794402469685-645308.log`); changing one `sitePackageRules` sentence to `DELIBERATE_BREAK_SENTINEL` moved the appended section (`APPENDED_HAS_SENTINEL=true`, `check-probe-break-moves`, `implementation/check-probe-break-moves-1794402476814-652522.log`). A stale literal in place of the export leaves `occurs(live) === 0` → T4/T6 fail (`check-site-rules-break-1794402418357-593409.log` showed the live-export count stays 2 only from doc copies, which T6's sentinel check separately refuses). Both temp edits reverted; `git diff` clean.
- Criterion 1's break (owner file missing from the include): T1's `existsSync` + `occurs === 1` fails identically — shown by the display-rule-red run itself, where the file does not exist yet.

## Merge-check note

The brief names no whole-suite requirement; proofs are the leaf's own `bun run test:satellite-content`, `bun run test:homepage-design`, plus `hooks:selftest` for `context-paging-walk`. `akrogon verify` merge gate covers the rest.
