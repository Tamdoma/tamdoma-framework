# Leaf review D: satellite-build-blockers

Slot D, 2026-11-18, framework c16a8faeb4, blepsis 324776f. Disagreements only. `git diff --stat fbc38bcc00 HEAD` over the three leaves' owned paths shows only two SKILL.md files changed, so the cited line numbers still hold. I checked `network-plan.test.ts:1671,1687,1727,3320`, `network-plan.ts:365,1289,1424-1428` and `browser-automation.md:39,147,162,187,223`.

## snapshot-page-reuse

- F1 Consumer missed. The design's consumer list names the title carry in `previewSiteDraws` but not the second one in `plannedFitSites` (`.claude/skills/_shared/scripts/site-draws.ts:209-215`), which maps snapshot titles onto each draw's pages for the fit input. It reads the preview's `sitemap` for covered sites, so it must be listed, and it is the comparison point criterion 6 leaves open.
- F2 Criterion 6 cannot be checked as written. "The pages hash of its drawn pages equals its initial plan's values" has no recorded value to compare with on an update run: `network-plan.ts:1289` computes it only when `!updateRun`, and the design says so itself under Fit inputs. As the implementer I would have to pick the comparison point, which makes the criterion mine and not the chart's. Fix: state it as "the covered site's drawn pages and `record_draws` in the update preview equal the ones the initial plan's preview returned", which a test can capture in one run.

No other objection. Criteria 1 to 5 are inside the owned surfaces.

## headed-launch-first

- F3 Factual error in binding decision 2 and brief What 2. "Any command other than `launch` with no running browser starts one headless" is false at blepsis 324776f. Only four call sites reach `getWsUrl`: the per-tab daemon (`blepsis:scripts/cdp-core.mjs:2547`), target resolution (`:3182`), `list` (`:3256`) and `open` (`:3321`). `quit` answers "No blepsis browser was running." without launching (`:3266-3277`), `stop` only stops daemons (`:3422`), and `--version`, `--self-check` and help return before any attach (`:3243-3252`). The render ops launch their own isolated browser. Criterion 2 requires every such statement to match blepsis, so the sentence as decided would fail its own criterion. Fix: "any control command that attaches to the browser (`list_tabs`, `open_tab` and every target command)".
- F4 Brief and design disagree on scope. Brief What 2 says "the `chrome_not_found` row" (one row). Design decision 2 says rows `:147` and `:162`. `:162` is the `invalid_port_file` row, which only mentions `chrome_not_found`. Say which rows change. I did not confirm whether blepsis still throws `chrome_not_found` (`cdp-core.mjs:242` holds the code, reachability not traced), so the leaf should cite the throw site or its absence.

No objection to criteria 1 and 3.

## probe-html-accept

- F5 Owned surface misses one place. Decision 3 corrects the "runtime default" wording in the identity test only. The same wording sits in a comment in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1087` ("direct HTTP with the runtime default request identity"). The design owns `fetchDilutorOnce` in that file, not that comment, so the leaf would ship a comment that contradicts the code. Add it to Owned. `grep -rn "runtime default"` over `.claude` finds no other dilutor hit.

No other objection. The liveness stub passes `init` through unchanged (`test/dilutor-liveness-stub.ts:51-60`), so it keeps working with the added header.
