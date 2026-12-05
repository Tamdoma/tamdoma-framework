# Worker brief U1: within-site heading floor implementation

## 1. Goal

Implement the within-site heading floor: a new exported grouping function in the shared network-text library, emission in verify-network.ts, and the finding record. Plan decisions D1–D6, copied in full in section 4. Criteria 1–4 of the leaf brief.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` passes in full. Its new `describe('withinSiteHeadingRepeats')` block (red on your starting base) is the contract; do not edit the test file.
2. `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — the new `describe('within-site heading floor')` block (criterion 1/2/3 cases, red on your starting base) passes; do not edit the test file.
3. Two pre-existing tests in verify-network.test.ts are EXPECTED RED after your implementation and belong to the orchestrator, not to you: `body_h1 finding: one item per h1…` and `cross-site heading floor > criteria 1/2: identical normalized headings…`. Their fixtures carry incidental within-site heading repeats (`## a section`, `## House style`) and will fail once your floor emits. You never edit them; report their failure state as expected-known. EVERY OTHER test in both files must pass — any other red is yours to repair in product code, or a mismatch if the product is right and the test wrong.
4. `repeatGroups`, `isCarrier`, `hasPair`, `pairQualifies` are byte-identical before and after (the render gate consumes them; criterion 4 of the leaf brief).

## 3. Read-first list

- `.claude/skills/_shared/libraries/network-text/index.ts` — the whole file; note `repeatGroups` (line ~1104), `isCarrier` (~1125), `bareNameNorms` (~813), the heading emission in `collectSite` (~847), `normalizeSentence`
- `.claude/skills/_shared/libraries/network-text/network-text.test.ts` — the new `describe('withinSiteHeadingRepeats')` cases ARE your exact contract: read them first
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `networkTextFindings` (~1481), the `emit`/`seen` dedupe closure, `add` bucket mechanics
- `.claude/skills/write-satellite-content/scripts/finding-records.ts` — `FINDING_RECORDS`, `EmittedItem` typing
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the new `describe('within-site heading floor')` cases: they pin the emitted detail text
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone; another worker edits doc files concurrently):
- `.claude/skills/_shared/libraries/network-text/index.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/finding-records.ts`

Changes, by plan decision (verbatim from the leaf plan):

- **D1** — New exported function `withinSiteHeadingRepeats(collected: CollectedNetworkText): WithinSiteHeadingGroup[]` in `network-text/index.ts`, reading `collected.entries` and `isCarrier` exactly like `repeatGroups`. It groups entries with `field === 'heading'`, `lane === 'content'`, non-null `page`, `exempt === false` by `(siteId, norm)`; a group forms only when the entries span two or more distinct pages. `repeatGroups`, `isCarrier`, `hasPair`, `pairQualifies` unchanged.
- **D2** — Keeper per group: the first page in collection order among pages whose entry is not a carrier (`isCarrier` false — a read-only page, e.g. a non-cycle page of a live site); if none, the first page in collection order (manifest order, since collection iterates the manifest). `flagged` is the distinct writable-carrier pages in first-appearance order minus the keeper. Result shape:
  ```ts
  interface WithinSiteHeadingGroup {
    siteId: string; norm: string; text: string;
    pages: string[];    // distinct carrier pages in collection order
    keeper: string;
    flagged: string[];  // writable carrier pages except keeper
  }
  ```
  Export the interface too. NOTE the `pages` field holds the distinct carrying pages in collection order (the unit tests assert `['p1','p2','p3']` ordering; read them).
- **D3** — Item detail format: `within_site_heading_repeat` detail text (the part after the `code: ` prefix that `add` adds) is `"<heading text>" repeated on <page1, page2, …>, kept on <keeper>` — with the heading text inside double quotes (JSON.stringify style, matching the cross-site emit), the carrying pages joined comma-space, keeper last. The committed tests assert: item contains `Questions readers bring` and matches `/kept on page-01\b/`; exactly one item per flagged page per group. Dedupe key: `<siteId>\n<page>\nwithin\n<norm>` passed through the existing `emit` closure's `seen` set, so two identical headings on one page emit one item.
- **D4** — `finding-records.ts` gains `within_site_heading_repeat: { kind: 'paragraphs', remedy: "rename the heading from this page's own subject so it no longer repeats the heading kept on the page the item names." }`. Nothing else in that file changes.
- **D5** — Heading exemption in `collectSite`: the heading entry's `exempt` becomes `sectionRootNorms.has(norm) || bareNameNorms.has(norm)`, reusing the existing `bareNameNorms` set already computed for body units (it is in scope at the heading loop). This also silences cross-site findings for bare-name headings since `repeatGroups` filters `exempt` entries — that is intended (leaf criterion 3).
- **D6** — Emission point: `networkTextFindings` in `verify-network.ts`, after the cross-site group loop, iterating `withinSiteHeadingRepeats(compared)` and emitting per flagged page into the page bucket when `sitesById` holds the site, using the existing `emit` closure. Cycle-pages sites flag only cycle-written pages because `isCarrier` already resolves that; read-only sites flag nothing. Findings are floor items: they emit regardless of verdict state, exactly like `cross_site_heading_repeat`.

Commit A created your worktree at: `e95cb0ece3` (the leaf branch head). No chunks from other workers must land first — your unit is independent. Shared test resource: none (all fixtures are tmp-dir, in-process). Consumed output: none.

## 5. Do-not, reasons and exceptions

- Never edit any test file (`network-text.test.ts`, `verify-network.test.ts` or any file under `test/`). A planned test that is wrong or stays red once your code is correct is a mismatch you return with evidence, never a test fix. Reason: tests are the orchestrator's contract; the only exception is a revised brief from the orchestrator authorizing a change.
- Never touch `repeatGroups`, `isCarrier`, `hasPair`, `pairQualifies`, or anything under `dev-render-satellite/`. Reason: leaf criterion 4 pins the render gate's behavior on the shared collector surface; the exception is none.
- Do not fix the two expected-red tests of criterion 3 in section 2, and do not report them as broken work. Do verify their failure mode is exactly the within-site emission on incidental headings (`within_site_heading_repeat` items or unit-list diffs involving `site-2/page-02`/`site-1/page-03`) — a different failure mode there is a real red you own.
- Never run `git stash` in any form: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so the orchestrator's cherry-pick of that one commit carries all the work. To check behavior on the base use a second worktree of the base instead. No exception.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No exception: no human answers your commands.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief authorizing that change.
- No new dependencies, no abstraction beyond what D1–D6 name; the grouping function is a few filter/group loops in the style of `repeatGroups` — copy that pattern.

## 6. Ordered steps

Advisory size: 3 files, under 15 turns.

1. Run the dependency install once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` from the worktree root. Run both test commands once to see the reds (the grouping block fails with `Export named 'withinSiteHeadingRepeats' not found`; the boundary block fails its assertions). Keep outputs through run-check as section 8 states.
2. Edit `network-text/index.ts`: implement `withinSiteHeadingRepeats` + the exported interface (D1, D2) and the heading exemption (D5). Run `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` until green.
3. Edit `finding-records.ts` (D4).
4. Edit `verify-network.ts` (D6, D3). Run `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`; confirm the within-site block is green, the two expected reds show only the within-site-emission failure mode, and everything else passes.
5. Commit once (the unit's single returned commit) with message `fix(within-site-heading-floor): within-site heading floor emission` — if you made intermediate WIP commits, `git reset --soft e95cb0ece3` first and commit once.

## 7. Commands

Only these two targeted test commands, run from the worktree root:
- `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

Never `akrogon verify`, never the full suite. You keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line it prints.

## 8. Done-when, evidence and report

Done when acceptance criteria 1–4 hold and your single commit carries the diff. Report: the commit ID, pasted `check` lines for the final green runs (plus a short excerpt showing the two expected-red tests' failure mode is the within-site emission), and the four lines below. Read section 8 again before returning.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
