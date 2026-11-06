# Worker brief 1 — home-rebind-repair U1: design-prep behavior

## 1. Goal

Implement plan decisions D2–D7 in `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: the home-rebind trigger and unit values (D2/D3/D4), the keep-outstanding spec rule (D5), state-derived `renderer-upgrade.json` admission (D6), and the sidecar halts (D7). Plan: `issues/open/renderer-home-bindings/home-rebind-repair/plan.md`.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` goes fully green (currently 14 intentional failures committed at HEAD `edc51b5bb2`).
2. A built (`07-build/build-record.json` exists) package (`readPackage` non-null) site whose home template lacks `{{{display.lines}}}` or carries a text node equal to the parsed sidecar's headline or a line gets one rebind unit even when `repairs_used >= DESIGN_REPAIR_ALLOWANCE` or a review request is pending.
3. Every configured site with `readPackage !== null` + build record + `versionLt(record.renderer_version, RENDERER_VERSION)` lands in `renderer-upgrade.json` `site_ids` in `config.sites` order; pooled, unbuilt, and at-version sites stay out.
4. A built package site whose sitemap routes `/` and lacks `04-content/home-display.json` halts `INPUT_MISSING` naming that path; an invalid sidecar propagates `HOME_DISPLAY_INVALID`.
5. A rerun before the save emits the identical handoff and leaves the spec byte-identical; a rebind at the same `c<cycle>-r<rev>` id as an outstanding ordinary handoff never overwrites the outstanding spec.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the site loop around lines 520–665 (request routing, allowance block, unit emit, spec write) and the upgrade block at ~681–720.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — committed criterion tests; `design-prep home rebind` describe at the bottom pins the target behavior. Read it end to end.
- `.claude/skills/write-satellite-content/scripts/home-display-contract.ts` — `parseHomeDisplay(value, siteId) → HomeDisplay`, `HomeDisplayHalt`. Pure module; import it.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` lines ~302–320 — the render-side `INPUT_MISSING`/`HOME_DISPLAY_INVALID` contract the prep read mirrors (package + `url_path === '/'`).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `versionLt`, `resolveRendererVersion` (all already imported by prep).
- `.claude/skills/_shared/libraries/build-record.ts` — `parseBuildRecord(siteRoot)` (already imported).
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_DIR` (already imported).
- `node-html-parser` (`parse`, `NodeType.TEXT_NODE`) — installed dependency, used by `site-design.ts`; use it for the literal text-node arm.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Only file you own: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`. Do not touch test files, instruction docs, or any other script.

Binding facts (current head):

- `SiteUnit` (~line 300): `{ siteId, revision, cycle, repairsUsed, repair }` where `repair: { reasons: string[]; revision: number; repairs_used: number } | null`. `siteHandoff` writes `inputs.repair = { kind: 'design', items: unit.repair.reasons }` — **that literal `'design'` stays**; `kind: 'rebind'` on inputs would trip context-build's cross-owner-write (no `rebind` in `REPAIR_OWNERS`).
- `readPackage` (~line 497) loosely reads `manifest.json` (`manifest_version === 2`, numeric `cycle`/`revision`/`repairs_used`). It currently discards `templates`; extend the loose read to also return the `templates.home` string when present — keep the loose contract (absent/non-string = the trigger fires later).
- Site loop (~520): `pkg`, `bindingRepair`, `reviewRequest`, `hasDisplayCopy`, `operatorRedesign` reads, then the routing `if/else if` at ~538, `operatorRedesign` override at ~560, D6 allowance block at ~567, `!hasDisplayCopy` display-copy gate at ~581, unit emit/spec write at ~590–660, `requestPath`/`operatorRedesign` consumes at ~654–660.
- Upgrade block (~681): currently builds candidates as `[...priorUpgrade, ...designUnits]`; the prior file is read only for its `site_ids`. `RENDERER_UPGRADE_INVALID` halt must stay.
- `loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'))` is already imported and called later for `contactPage` (~line 612).

Implement:

- **Trigger (D2/D3):** inside the per-site loop, after the `pkg`/request reads, **before** the routing `if` chain and the allowance block. Eligible = `pkg !== null` && `existsSync(join(siteRoot, '07-build', 'build-record.json'))`. For an eligible site: when `loadSitemap` parses and routes `url_path === '/'`, read `04-content/home-display.json` — absent → write `INPUT_MISSING` naming `04-content/home-display.json` to stderr and exit non-zero (match the file's existing halt style); present → `parseHomeDisplay`, letting `HomeDisplayHalt` propagate. Read the package manifest's `templates.home` loosely; absent/non-string/unreadable file → rebind fires. Template present → `!template.includes('{{{display.lines}}}')` fires. Otherwise the literal arm: walk the template's `TEXT_NODE`s (entity-decoded, whitespace-trimmed); fire iff any node equals trimmed `headline.text` or a trimmed `lines[].text` (needs the parsed sidecar; a `/`-less site or unparsed sidecar just skips this arm). Reuse the loaded sitemap for the later `contactPage` lookup instead of loading twice.
- **Preemption (D2):** a fired trigger sets `repair`/`repairCycle` itself and **skips** the `bindingRepair`/`reviewRequest`/`operatorRedesign` routing — every request file stays unconsumed (`requestPath` stays null for the rebind; the trailing `operatorRedesign` consume block must not run on a rebind).
- **Unit values (D4):** `repair = { kind: 'rebind', reasons: [<trigger evidence>], revision: pkg.revision + 1, repairs_used: pkg.repairs_used }`; `unit.cycle = pkg.cycle`; `unit.repairsUsed = pkg.repairs_used`; `unit.revision = pkg.revision + 1`. Extend the `repair` type with `kind?: 'rebind'`; `spec.repair` carries all four keys (`if (unit.repair !== null) spec.repair = unit.repair` already copies the whole object). Reasons: short factual evidence strings, e.g. `home template lacks {{{display.lines}}}` / `home template holds literal sidecar headline copy`.
- **Allowance skip (D4/D2):** the D6 block skips when `repair.kind === 'rebind'`.
- **Keep-outstanding (D5):** call `writeSpec(siteId, spec)` only when the handoff file was (re)written (i.e., inside the `previousHandoff === null || previousHandoff.id !== handoff.id` branch). Byte-identical rerun and no re-tasking of an outstanding ordinary-repair spec.
- **Admission (D6):** replace the `[...priorUpgrade, ...designUnits]` candidate union and its loop with: iterate `config.sites` in order; list the site iff `readPackage(siteRoot) !== null` && `existsSync(07-build/build-record.json)` && `versionLt(record.renderer_version, RENDERER_VERSION)`. Keep the malformed-file read + `RENDERER_UPGRADE_INVALID` halt exactly as-is (the read stays so a bad file still halts; only its selection role ends).
- **Operator-consume guard:** the `if (operatorRedesign)` trailing block consumes `bindingRepairPath`/`reviewRequestPath` — it must only run for the operator-redesign unit (guard it so a rebind emitted while `operatorNamed` is pending leaves those files unconsumed).

## 5. Do-not, reasons and exceptions

- Do not edit `design-prep.test.ts` or any test file — a planned test that is wrong or stays red returns a mismatch, never a worker test fix. Exception: a revised brief from me.
- Do not touch `check-design-instructions.ts`, the subroutine md files, `site-design.ts`, or `SITE_PACKAGE_RULES` — U2 owns those; the fenced rule blocks are leaf-1 verbatim. Exception: none.
- Do not change `inputs.repair`'s `kind: 'design'` — context-build refuses unknown owner kinds. Exception: none.
- Do not add `rebind` to `REPAIR_OWNERS`, context-build, or gate-repairs — outside the leaf. Return a mismatch if you believe a cross-owner surface is required.
- Do not consume request files on a rebind run — criterion 2's "stays pending" depends on it. Exception: none.
- Do not weaken or reorder the `RENDERER_UPGRADE_INVALID` malformed-file halt — existing test pins it. Exception: none.
- Return a mismatch with evidence for any conflicting requirement, wrong interface, or wrong planned test instead of changing scope.

## 6. Ordered steps

1. Read the test file's `design-prep home rebind` describe and the updated upgrade-intent/rerun-sequence tests; then read `design-prep.ts` site loop + upgrade block.
2. Extend `readPackage`'s loose manifest read to surface `templates.home` (step toward D3).
3. Add the trigger evaluation + preemption + allowance skip (D2/D3/D4): rebind reasons, eligibility, sitemap reuse, template read, literal arm, sidecar halts.
4. Add the `kind` field to the `SiteUnit` repair type (D4) and verify `spec.repair` carries it.
5. Move `writeSpec` under the handoff-written condition (D5); guard the operator-consume block.
6. Replace admission with the state rule (D6), keeping the malformed-file halt.
7. `bun install --frozen-lockfile --backend=copyfile` then run the targeted test file; iterate until green.
8. Commit your chunk with message `feat(home-rebind-repair): dispatch rebind units and admit built package sites` (or similar), no Test-Change trailer (you changed no test file).

Advisory size: 1 file, under ~40 turns.

## 7. Commands

Targeted: `akrogon run-check --name u1-design-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`

Run it from the worktree root. First run `bun install --frozen-lockfile --backend=copyfile` (node_modules is absent in a fresh worktree).

## 8. Done-when, evidence and report

All acceptance criteria green under the command above with the cited `check u1-design-prep: <exit> <path>` line pasted; your commit id returned. Keep no other command output; `akrogon verify` and the criterion proofs are mine.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
