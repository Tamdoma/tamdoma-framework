# Brief 4: U-CHROME chrome-copy-complete gate

## 1. Goal
The write-satellite-content prep route gets one blocking script gate. The gate loads every expected site's `chrome.json` through the reader's own parser, so a missing or invalid chrome set fails prep instead of reaching finalize and the renderer. Plan decisions D6 and D7.

## 2. Numbered acceptance criteria
1. New file `.claude/skills/write-satellite-content/verification-gates.json`, schema `verification-gates-v1`. It has exactly one gate: `{id: "chrome-copy-complete", routes: ["prep"], blocking: true, type: "script", script: "scripts/check-chrome-set.ts", args: ["${network_config_path}", "${network_root}", "${network_id}"], timeout_ms: 30000}`. Its `description` states:
   - the defect it prevents: "a site's chrome.json missing or failing parseChromeJson reaches content-finalize and the renderer";
   - one valid variation it accepts: "an update cycle where only the affected sites' chrome.json files are present".
2. New script `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts <network_config_path> <network_root> <network_id>`:
   - Expected sites come from `affectedSites(ledger, config)` (`update-cycle.ts:90-95`), the way `prepare-briefs.ts` and `verify-network.ts` call it. The script never builds the site list from files on disk.
   - For each expected site, it loads the sitemap through `loadSitemap` (`arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`), computes `sectionRoots(pages, site_type)`, reads `chrome.json` and calls `parseChromeJson(value, siteId, roots)` from `_shared/libraries/chrome-copy.ts`.
   - It prints one line per failure, `CHROME_SET_INVALID: site=<id> file=<rel path> field=<field> code=<CHROME_COPY_INVALID|CHROME_COPY_MISSING|loader code>`, and exits 1 when any line was printed. Otherwise it exits 0.
   - A missing chrome.json gives `CHROME_COPY_MISSING`.
   - The output never contains `HALT:` or `MISSING_INPUT`.
3. `subroutines/phases/prep.md:46` says "one per affected site" instead of "one per site". Before finishing, prep runs the same command.
4. `parseChromeJson` and `ChromeCopyHalt` stay unchanged in `_shared` (D7).
5. The planned test `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` goes green (6 cases, all red now). Read it first: it fixes the exact paths, args and output.
6. `contracts-verify` accepts the new gate file (see section 7).

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` (D6, D7)
- `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` (read only)
- `.claude/skills/_shared/libraries/chrome-copy.ts` (`parseChromeJson` at 108, `sectionRoots` at 63-74)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`
- the `update-cycle.ts` `affectedSites` function, plus its call sites in `prepare-briefs.ts` and `verify-network.ts`
- an existing `verification-gates.json` in another skill, as a format example (`grep -rl verification-gates-v1 .claude/skills`)
- the gate runner in `.claude/hooks/posttool/skill-completion.ts` 1053-1078 (arg templating comes from the handoff inputs)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned paths:
  - `write-satellite-content/verification-gates.json` (new)
  - `write-satellite-content/scripts/check-chrome-set.ts` (new)
  - `write-satellite-content/subroutines/phases/prep.md`
- Prerequisites: U-LOAD, which has landed (sitemap loader).
- Shared test resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. Tests are locked after planning. A wrong or red planned test is a mismatch you return with evidence. There is no exception.
- Do not change `chrome-copy.ts`, the loaders or the gate runner. D7 keeps the parser where it is, and other units own the rest.
- Do not pick sites from the files on disk. The design (file shapes 2a.1) requires sites to come from validated inputs.
- Do not touch `.claude/hooks/**` or any pending-halt code. U-HALT is editing them in this wave.

## 6. Ordered steps
1. Read the planned test.
2. Write the script (criteria 2 and 4). Run T3.
3. Write the gate file (criterion 1). Run T3 and contracts-verify.
4. Edit `prep.md` (criterion 3).
5. Run `bun run skills:typecheck`, then commit.

Advisory size: 3 files, under 20 turns.

## 7. Commands
Run each command through `akrogon run-check --name <label> -- <cmd>` from the worktree root:
- `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`
- `bun run contracts:verify`. If the script has another name, find the contracts-verify script in `package.json` and run that.
- `bun run skills:typecheck`

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report
Done when criteria 1 to 6 hold, each command is green with its check line cited, and your commits sit on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
