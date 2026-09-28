# Brief-2: prose variance fixtures (Unit 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/prose-variance-u2` (detached at lane HEAD with Unit 1 landed). Edit only inside that worktree.

## 1. Goal

Cover the new prose-block variance with fixtures and repair merge-dependent pages. Binds plan D6, D7 and C3a-C3d. Unit 1 (core helpers landed) is the prerequisite.

## 2. Numbered acceptance criteria

- U2.1 (C3a): a case with ordinary 2-sentence prose plus a nav plus a 20-link footer passes at default thresholds.
- U2.2 (C3b): uniform robotic prose (equal sentence lengths, CV 0) halts `LLM_TIC_DETECTED` at default thresholds.
- U2.3 (C3c): one-word nav/footer labels do not count: a labels-only page with zero terminated sentences passes, and uniform robotic prose plus 20 nav/footer labels still halts.
- U2.4 (C3d): every default-threshold single-sentence page that passed via link-text merge now carries a real second sentence (short 5-6 words plus long 12-15 words, CV roughly 0.4-0.7). Candidates: `Distinct fixture` default, Alpha/Beta passing network, Canonical, Home/Nested client-link pages, Local QA answer text.
- U2.5: red then green. First suite run on the landed core shows the known red set (merge-dependent cases failing); after the repair the full suite is green.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` lines 75-115 (`SiteOptions`), 300-310 (`writeBaseConfig`), 340-380 (`siteFixtureHtml`), 2190-2205 (LLM cases)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `PROSE_BLOCK_SELECTOR`, `proseBlockTexts`, `sentenceLengthsFromBlocks` (landed by Unit 1)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` only.
- Must land first: Unit 1 commit (already on lane HEAD when this worktree was created).
- Shared test resource: the full `bun run test:audit-satellite-network` suite is this unit's red/green evidence (N2); B reruns it as the full suite.
- Add optional `navLinks?: string[]` / `footerLinks?: string[]` (or equivalent names) to `SiteOptions`; render `<nav>` / `<footer>` anchors in `siteFixtureHtml` only when set, keeping default HTML shape otherwise.
- Reuse `makeSite`, `perSiteHandoff`, `expectHalt`, `writeBaseConfig` as they are.

## 5. Do-not, reasons and exceptions

- Do not touch `audit-core.ts` or any other script: Unit 1 owns the core; a core defect returns as a mismatch with evidence. Exception: a revised brief from B.
- Do not touch thresholds or `0-100` variance overrides: D7 leaves override fixtures alone and C2 freezes thresholds. Exception: none.
- Do not weaken any `expectHalt` or passing assertion to force green: criteria fix the contract, fixtures must meet it. Exception: none.
- Do not touch docs: Unit 3 owns them. Exception: a revised brief from B.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: core ownership, threshold freeze (C2/D7), no weakened assertions, doc ownership.

## 6. Ordered steps

1. Run `bun run test:audit-satellite-network` on the landed core and record the red set (U2.5 red). (Advisory size: 1 file, under 10 turns.)
2. Add `navLinks`/`footerLinks` options plus conditional `<nav>`/`<footer>` rendering in `siteFixtureHtml` (U2.1, U2.3).
3. Add the C3a pass case, the C3b halt case, and both C3c cases near the existing LLM cases (U2.1, U2.2, U2.3).
4. Apply the C3d second-sentence repair to each candidate in section 2; verify each repaired page's CV sits roughly 0.4-0.7 by reading the failure output or a quick length check (U2.4).
5. Rerun the full suite to green (U2.5 green), then run the section 7 command.
6. `git add` only `run-fixtures.ts` and commit with message `prose-variance u2: prose variance fixtures`.

## 7. Commands

Run with the lane base (B's supplied value, already resolved):

```bash
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first if `node_modules` is absent. The section 6 suite runs are this unit's criterion evidence, not a substitute for this command.

## 8. Done-when, evidence and report

Done when U2.1-U2.5 hold, both the full suite and the section 7 command exit 0, and one commit holds only `run-fixtures.ts`. Paste the red-set list, the green suite tail, and the command result in the return. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
