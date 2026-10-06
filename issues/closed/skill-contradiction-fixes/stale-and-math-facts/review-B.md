# Review B — 2026-10-05 — check.review

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`
Reviewed head: `b705f53c986347ddfc80a95ab261995cbb41238c`
Verdict: **fix**

## Scope and evidence

Read the brief, plan, design, both implementation briefs, report, reference index, affected documentation and live consumer declarations. Debate is off, so positions-B.md and rebuttal-B.md do not exist. Initial review was blind. Worktree is clean. The complete diff contains only the three owned Markdown files, in one S1 commit and one W1 commit. No AREA.md changed. Skill descriptions and excluded look-alikes are unchanged.

S1 satisfies criterion 1. The live [Google pagination documentation](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading) confirms that Google no longer uses the two link relations, and displays `Last updated 2025-12-10 UTC.` The report's confirming quote matches the page. `rg -n 'rel="?(next|prev)"?|next/prev|rel=next|rel=prev'` against both owned pagination files returned no matches, exit 1. The diff removes all five planned occurrences and preserves the surviving methods.

W1's 24 numerical ratios all match the existing contrast-core.ts computation rounded to one decimal. The Green 600 and Gray 500/black corrections are correct. However, three remaining labels violate criterion 2, as detailed below.

The changed pages themselves describe the changed behavior. Consumer trace: design-create-design-system/SKILL.md:24,35,46,50 loads libraries/wcag-contrast.md for full, targeted/apply-change and tokens/color-system routes. Its kit/quickref.md also binds that library. test-audit-technical-seo/SKILL.md:361 exposes validation/ecommerce-seo-validation as the ecommerce audit route. Blueprint output and validation instructions are the other S1 reader.

`git diff --check <base>...HEAD` passed. Existing report evidence records base and head hooks:parity (17 pass), contracts:verify (ok), hooks:selftest (2196 pass), and test:token-contrast (1 pass). These checks were not repeated because the diff is prose-only and their evidence is present. The specific concern was verified at the actual Markdown boundary using the existing exported computation, rather than rerunning checks which do not read this table.

## Fixes

### F1 — Three contrast status cells still approve unsupported uses

Location: `.claude/skills/design-create-design-system/libraries/wcag-contrast.md:31,48,55`.

Actual realistic source: a full or tokens/color-system invocation of design-create-design-system loads this reference through its declared context_loading paths. An agent choosing the listed gray pairs for UI graphics or the Zinc 400/Zinc 900 pair for AAA body text receives the following incorrect approvals:

| Pair | Exact computed ratio | Current label | Required correction |
|------|----------------------|---------------|---------------------|
| #a3a3a3 on #FFFFFF | 2.5225067929953044 | Large Text `⚠️ UI only` | `❌ Fail` |
| #525252 on #000000 | 2.687524230882976 | Large Text `⚠️ UI only` | `❌ Fail` |
| #a1a1aa on #18181b | 6.912758604004126 | Status `✅ AAA` | `✅ AA` for unrestricted text, or explicitly distinguish AA body / AAA large text |

Consequence today: the first two labels recommend UI use below the 3:1 minimum. The third presents a pair below 7:1 as unqualified AAA, so it can be selected for AAA body text even though it only passes AA body text. These are existing reference errors left inside the explicitly required outcome, not unrelated cleanup.

Criterion hit: brief done-criterion 2 and plan's criterion 2 require **every ratio and pass mark** to match the computed result. Plan D3 and implementation brief 2 mistakenly classify these labels as unchanged. Their unchanged-label instructions cannot establish the required outcome when the labels conflict with the calculated thresholds. Fix the three status cells only and update the W1 report evidence. No numerical ratio or surrounding prose needs changing.

Evidence: the file's own minimum-ratio table requires UI 3:1 and body AAA 7:1. Primary sources independently confirm [non-text contrast 3:1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) and [AAA contrast 7:1 for ordinary text, 4.5:1 for large text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html). Classification uses the unrounded ratio, consistent with [WCAG's threshold guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

Verification command run from the worktree root, exit 0:

```bash
bun - <<'BUN'
import { contrastRatio, parseColor } from './.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts';
const text = await Bun.file('.claude/skills/design-create-design-system/libraries/wcag-contrast.md').text();
let background = '#FFFFFF';
let count = 0;
let incorrect = 0;
for (const [index, line] of text.split('\n').entries()) {
  if (line.startsWith('### On Black')) background = '#000000';
  if (!line.startsWith('|') || !line.includes(':1') || !line.includes('#')) continue;
  const cells = line.split('|').slice(1, -1).map(value => value.trim());
  const dark = cells[0].startsWith('Zinc');
  const ratio = contrastRatio(parseColor(cells[1 + Number(dark)]), parseColor(dark ? cells[0].match(/#[0-9a-f]{6}/i)[0] : background));
  const shown = Number(cells[2 + Number(dark)].replace(':1', ''));
  const matches = shown === Number(ratio.toFixed(1));
  const body = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail';
  const large = ratio >= 4.5 ? 'AAA' : ratio >= 3 ? 'AA' : 'Fail';
  const ui = ratio >= 3 ? 'pass' : 'Fail';
  console.log(`${index + 1}: ${cells[0]} ${ratio.toFixed(6)} shown=${shown} ratioMatch=${matches} body=${body} large=${large} UI=${ui} actual=${cells.slice(3 + Number(dark)).join(' / ')}`);
  count++;
  if (!matches) incorrect++;
}
console.log(`Rows=${count} incorrect ratios=${incorrect}`);
BUN
```

Relevant output:

```text
31: Gray 400 2.522507 shown=2.5 ratioMatch=true body=Fail large=Fail UI=Fail actual=❌ Fail / ⚠️ UI only
48: Gray 600 2.687524 shown=2.7 ratioMatch=true body=Fail large=Fail UI=Fail actual=❌ Fail / ⚠️ UI only
55: Zinc 900 (#18181b) 6.912759 shown=6.9 ratioMatch=true body=AA large=AAA UI=pass actual=✅ AAA
Rows=24 incorrect ratios=0
```

No missing-test Fix: design explicitly calls for prose-only row evidence without new tests. The existing token-contrast test does not validate Markdown classifications, so its passing result does not prove this criterion. Before/after cell evidence and a complete ratio/status comparison are the appropriate proof.

## Nits

None recorded.

## Test-Change trailers

`git log e612d10ee07104ad28aa51abe8a1a6520b4dad76..HEAD --format='%H%n%B'` contains no `Test-Change:` trailers. Reviewed the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`: none of the three changed paths matches it, and no old tests, fixtures or recorded outputs changed. No trailer is required.

## Operator actions

None.

## Phase result

`akrogon phase stale-and-math-facts check.repair --slot B --verdict fix` returned `moved check.repair`.

# check.repair — 2026-10-05

Read both reviews of head `b705f53c986347ddfc80a95ab261995cbb41238c`. Repaired both recorded Fixes. Repair head: `b6739e0a25cecd1e6b2e29ec6aac63b0637a6d26`.

## Repairs and before/after evidence

**Review B F1**, commit `7dd46e5a8`: changed three status cells only. Computation and thresholds are in the initial review above.

| Pair | Before | After |
|------|--------|-------|
| #a3a3a3 on #FFFFFF | Large Text `⚠️ UI only` | Large Text `❌ Fail` |
| #525252 on #000000 | Large Text `⚠️ UI only` | Large Text `❌ Fail` |
| #a1a1aa on #18181b | Status `✅ AAA` | Status `✅ AA` |

**Review A F1**, commit `b6739e0a2`: removed the unsupported shade-number heuristic at its three occurrences. No alternate palette heuristic was introduced.

| Location | Before | After |
|----------|--------|-------|
| Body text note | `Prefer dark shades (600-900)` | `Verify the selected shade against its background` |
| Large headings note | `Can use medium shades (500-600)` | `Verify the selected shade against its background` |
| Light-mode instruction | `Use **-600** or darker shade` | `Verify the selected shade against its background for the text's required contrast ratio` |

Representative actual palette input Green 600 (#16a34a, tailwind-colors.md:61) on white computes to 3.2957336053312796, failing body AA. Review A's Yellow 600 input (#ca8a04) on white computes to 2.9376972985882066, failing large-text AA. Existing contrast-core.ts is the formula source; inputs are parsed opaque sRGB. This repair directly requires the documented 4.5:1 or 3:1 result for the actual pair, without asserting compliance from the shade number. Dark-mode and neutral recommendations remain unchanged. The implementation report now records both repairs and corrects its Gray 500 old-value quotation from 4.4 to the actual base value 4.6.

These are prose repairs, with before/after evidence, rather than behavior-code changes requiring test-first commits. No test files changed and no Test-Change trailer is required. Diff: one owned library, six changed lines. `git diff --check b705f53c986347ddfc80a95ab261995cbb41238c...HEAD` passed; worktree clean.

## Done-criterion proof

Criterion 1: the same `rg -n 'rel="?(next|prev)"?|next/prev|rel=next|rel=prev'` over the two owned S1 files returned no matches, exit 1. Source quote and dated second-agent verification remain in the implementation report.

Criterion 2: this inline command ran against the live file, exit 0, and printed `24/24 ratios and all body/large/dark status cells match computed thresholds`. The two representative brand inputs printed the ratios above. It verifies numerical and classification function, not prose wording. No temporary helper or permanent test was created.

```bash
bun - <<'BUN'
import assert from 'node:assert/strict';
import { contrastRatio, parseColor } from './.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts';
const text = await Bun.file('.claude/skills/design-create-design-system/libraries/wcag-contrast.md').text();
let background = '#FFFFFF';
let count = 0;
for (const line of text.split('\n')) {
  if (line.startsWith('### On Black')) background = '#000000';
  if (!line.startsWith('|') || !line.includes(':1') || !line.includes('#')) continue;
  const cells = line.split('|').slice(1, -1).map(value => value.trim());
  const dark = cells[0].startsWith('Zinc');
  const ratio = contrastRatio(parseColor(cells[1 + Number(dark)]), parseColor(dark ? cells[0].match(/#[0-9a-f]{6}/i)[0] : background));
  assert.equal(Number(cells[2 + Number(dark)].replace(':1', '')), Number(ratio.toFixed(1)), line);
  const body = ratio >= 7 ? '✅ AAA' : ratio >= 4.5 ? '✅ AA' : '❌ Fail';
  const large = ratio >= 4.5 ? '✅ AAA' : ratio >= 3 ? '✅ AA' : '❌ Fail';
  if (dark) assert.equal(cells[4], ratio >= 4.5 ? body : ratio >= 3 ? '⚠️ Large only' : '❌ Fail', line);
  else { assert.equal(cells[3], body, line); assert.equal(cells[4], large, line); }
  count++;
}
assert.equal(count, 24);
console.log('24/24 ratios and all body/large/dark status cells match computed thresholds');
for (const hex of ['#16a34a', '#ca8a04']) console.log(hex, 'on white:', contrastRatio(parseColor(hex), parseColor('#FFFFFF')));
BUN
```

## Required checks

All quick checks ran with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`, keeping each command's exit status before reporting. Logs: `/tmp/akrogon-1000/stale-and-math-facts-ddb8b0a363b7/tmp.XaOuXsshwE/`.

| Config check | Command | Result | Log |
|--------------|---------|--------|-----|
| parity | `bun run hooks:parity` | exit 0, 17 pass / 0 fail | check-1.log |
| contracts | `bun run contracts:verify` | exit 0, contracts: ok | check-2.log |
| test | `bun run hooks:parity && bun run contracts:verify` | exit 0 | check-3.log |
| test_changed | `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0 | check-4.log |
| design proof | `bun run test:token-contrast` | exit 0, 1 pass / 0 fail | check-5.log |

Contract warnings are the same pre-existing outputs_written warnings recorded at base. No merge_checks ran.

`bun run hooks:selftest` completed exit 0: 2196 pass / 0 fail, 17858 assertions across 146 files, 113.59s. Log: `/tmp/akrogon-1000/stale-and-math-facts-ddb8b0a363b7/tmp.ju6T1Cq8BK`. All required checks pass with the same pass counts as base; no regression.

## Handed to A

None. Neither repair required changing plan/design, missing planned units or live access.

## Operator actions

None.

## Repair phase result

`akrogon phase stale-and-math-facts merge --slot B` returned `moved merge`. All Fixes repaired, no handoff and no operator action open.

# merge — 2026-10-05

Prior reviewed/repaired head: `b6739e0a25cecd1e6b2e29ec6aac63b0637a6d26`.
Prior base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`.
Fetched and rebased onto origin/main: `47c35cf944b3a84f52cbbee043fd1a4a283063eb`.
Rebased head: `8151f6bef98b3c39a5f3bbe7a73454612afb598e`.
Post-rebase `akrogon config` refreshed AKROGON_BASE to the rebase target above.

Rebase completed without conflicts. `git range-diff e612d10ee07104ad28aa51abe8a1a6520b4dad76..b6739e0a25cecd1e6b2e29ec6aac63b0637a6d26 47c35cf944b3a84f52cbbee043fd1a4a283063eb..8151f6bef98b3c39a5f3bbe7a73454612afb598e` shows all four patches equal:

```text
1: 889a7c33e = 1: 1e746f8dd S1 pagination correction
2: b705f53c9 = 2: 010f8ebea W1 ratio corrections
3: 7dd46e5a8 = 3: 3a8943421 Review B F1 status corrections
4: b6739e0a2 = 4: 8151f6bef Review A F1 brand guidance correction
```

`git diff --check origin/main...HEAD` passed. Three owned Markdown files differ, 28 insertions / 29 deletions. No outstanding scoped source changes, changed tests or unresolved review findings. Completion context gathered before any folder move: parent ISSUE.md and all eleven leaf briefs under skill-contradiction-fixes.

Check logs: `/tmp/akrogon-1000/stale-and-math-facts-ddb8b0a363b7/tmp.OTxlzTMWaW/`. Every configured check ran with the refreshed base; each exit status was saved before its log tail was printed.

| Check | Result | Log |
|-------|--------|-----|
| `bun run hooks:parity` | exit 0, 17 pass / 0 fail | check-1.log |
| `bun run contracts:verify` | exit 0, contracts: ok | check-2.log |
| `bun run hooks:parity && bun run contracts:verify` | exit 0 | check-3.log |
| `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0 | check-4.log |
| `bun run hooks:selftest` | exit 0, 2205 pass / 0 fail, 17868 assertions, 116.49s | check-5.log |
| `bun run framework:verify` | exit 0; framework:verify:core finished in 1783.42s | check-6.log |

The slow site-nav e2e test completed successfully in 374.34s. No red checks or advisory failures. Removed the untracked Python __pycache__ directory generated by the checks; final worktree is clean.

`akrogon phase stale-and-math-facts merged --slot B --check` returned `ok`.
`git push origin HEAD:main` completed exit 0 and confirmed fast-forward `47c35cf94..8151f6bef HEAD -> main`. No competing-push rejection or retry.

`akrogon phase stale-and-math-facts merged --slot B` returned `moved merged`. It did not print `issue complete` or `epic complete`, so no broadcast was sent. The parent issue still owns completion.
