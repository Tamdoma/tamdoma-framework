# Brief U6: verify-network allowlist, repair carryover, repeat check

## 1. Goal

Implement plan D6 (verify sites), D8, D13 (checklist 12): supplied author name in verification, identity/facts in repair briefs, and the cross-site sentence repeat check.

## 2. Numbered acceptance criteria

- UC1 `loadSite` builds its allowlist through the landed U4 helper so a supplied `author_name` passes verification; the two `repairBrief` fallback paths carry `site.allowlist` (already the case) and now also `editorial_identity` from the site persona plus `supplied_facts` from config. `SiteCtx` carries both. Prep-brief copies ride along unchanged.
- UC2 New repeat pass after existing checks. Sources: (a) About bodies, defined as manifest pages with `kind: about`, across affected sites plus every available peer (a peer with a missing or unreadable content dir is skipped, never a halt); (b) `disclaimer_sentences` from `04-content/evidence/*.json` on affected sites and peers, used only when the sentence appears verbatim in that page's published body.
- UC3 Normalization lowercases, folds punctuation to spaces, collapses whitespace, trims; empties dropped; any sentence whose normalized form equals a normalized `supplied_facts` value (author_name, narrator_headcount, background) from any site is skipped.
- UC4 Groups spanning 2+ distinct site ids emit item code `cross_site_sentence_repeat` (added to `ITEM_KIND` as `paragraphs`) on each affected page carrying the sentence; detail names the sentence plus the other site ids. Affected-to-peer matches write repairs for affected pages only; no peer repair brief or manifest is ever written. The pass follows the existing bucket to repairs to gate-repairs emit flow and never HALTs.
- UC5 Tests cover: cross-site About repeat on two affected sites; repeated marked disclaimer on a non-About page; affected-to-peer match with no peer write; supplied-string skip; peer with missing content dir skipped without halt; no-repeat pass producing no items.
- UC6 Existing verify-network tests asserting old shapes are updated to new shapes, not weakened; brief/evidenced fixtures touched here carry the plan-fixed `editorial_identity` (required in briefs) and disclaimer fields.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (ITEM_KIND ~86-108, loadSite ~242-270, repairBrief ~556-600, evidence read ~355-366, emit flow ~650-770; copy the `add(buckets, ...)` + emit pattern)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (landed U4 allowlist helper)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (existing fixture/harness shape)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-network.ts`, `test/verify-network.test.ts` (plus any verify fixture helper it already uses).

Prerequisites landed: U4 (allowlist helper, brief schema/fields). Consumed output: U4's helper signature (read it from the worktree; if its shape blocks this brief, return a mismatch, do not redesign it). Shared test resource: none.

Available peers: ledger sites not in the affected set with a readable content dir. The gate already knows affected sites and artifact root; follow the existing site-iteration code to find peers. About sentence split: split body text on runs of `.`/`!`/`?` (plus `…`); keep it to one small local function with a unit test.

## 5. Do-not, reasons and exceptions

- Do not write peer repair briefs, peer manifests, or anything under a peer dir: brief criterion 7 forbids peer writes. Exception: none.
- Do not HALT on repeats or on missing peer content: the gate follows its repair flow. Exception: none.
- Do not infer disclaimers from phrasing: only evidence-marked sentences count (brief criterion 6). Exception: none.
- Do not touch the generator, planner, schemas, prepare-briefs, assemble-page, or subroutine docs: sibling units own them. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: peers stay write-free; repeats stay non-fatal; marking stays the only signal; sibling files stay untouched; scope changes go back to B.

## 6. Ordered steps

1. UC1: thread the U4 helper through `loadSite`, add identity/facts to `SiteCtx` and both `repairBrief` fallbacks; test author-name allowlist and fallback carryover (red first).
2. UC2/UC3: implement sentence split, normalization, and supplied-string skip as small pure functions with unit tests.
3. UC4: implement the repeat pass and ITEM_KIND entry; test each UC5 scenario against fixture sites (red: no items emitted; green: exact items).
4. UC6: update remaining shape-asserting verify tests.
5. Run section 7 commands.

Advisory size: about 3 files and under 16 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test ./claude/skills/write-satellite-content/test/verify-network.test.ts` (keep the `./` prefix; add owned fixture-test files if any).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u6: verify allowlist, repair carryover, repeat check`. Return the commit id, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
