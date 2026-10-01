# Brief 4: spine stage 3 content fixes (C7)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u4
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (decisions D11, D13; notes IN2-IN4)
Design: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/design.md

## 1. Goal

Add stage 3 (content fixes) to `scripts/spine.ts` running real plan/apply/menu/setting against the site stage 2 imported, and extend `test/spine.test.ts` for it, proving done-criterion 7. Consumes units 1-2.

## 2. Numbered acceptance criteria

1. `spine.ts` gains a third stage `content-fixes` with owner `emdash-content-fixes`, consuming stage 2's `{siteUrl, token}` in-process: it imports `planContentFixes`/`applyContentFix`/`writeMenuItem`/`writeSiteSetting` from `content-update.ts` plus `verifyContentFixReceipt` from `verify-content-fix-receipt.ts` (no subprocess for the fix path), runs one `data` fix and one SEO fix plus `writeMenuItem` and `writeSiteSetting` all real, passes the receipt through the verifier, and shows each change with `proveServedPage`. The stage result lands in `spine-report.json`.
2. `bun run spine:emdash` reports three stages, all `mode: real`, with stage 3 carrying receipt and proof evidence; the committed fixture is untouched.
3. `test/spine.test.ts` is extended (no new file): the full-run test asserts stage names `["conversion", "local-import", "content-fixes"]`, stage-3 owner/mode/evidence, and keeps the stage 1-2 assertions; the broken-seed test is unchanged.
4. `bun test ./.claude/skills/dev-build-emdash/test/spine.test.ts` passes. Tokens never appear in the report or stdout.

## 3. Read-first list

- Landed `.../dev-build-emdash/scripts/content-update.ts` (unit 1) and `.../scripts/verify-content-fix-receipt.ts` (unit 2, IN3 export)
- `.../dev-build-emdash/scripts/spine.ts` (stage shape, `runLocalImport` output, report contract; copy the stage pattern)
- `.../dev-build-emdash/test/spine.test.ts` (assertions to extend)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: units 1 and 2 (library exports, `verifyContentFixReceipt`, IN2 receipt shape). Read them from the worktree.
- Owns: `.claude/skills/dev-build-emdash/scripts/spine.ts`, `.claude/skills/dev-build-emdash/test/spine.test.ts`. Touch nothing else.
- Shared resource: none (spine copies the fixture to scratch itself; refuses scratch roots inside a git repo).
- Stage input: stage 2 output `{kind:"local-import", siteUrl, token, receipt}` plus the conversion `pageEntryMapPath` (thread it through: stage 2 output or re-derive from `ctx.projectDir/page-entry-map.json`; prefer the latter, one fewer interface change). Set `process.env.EMDASH_TOKEN` to the stage-2 token around library calls (D2), delete after.
- Fixes for the stage: pick one stable `pages` text field from the real entry map plus one SEO field on the same entry; menu `primary` label round-trip; one `tagline`/`title` setting round-trip. Keep values ASCII to dodge encoding drift.
- Report: stage entry `{name:"content-fixes", owner:"emdash-content-fixes", mode:"real", source:{receipt, proof per fix}}`; failed stage carries `error` and exits non-zero naming it, following the existing pattern.

## 5. Do-not, reasons and exceptions

- Do not edit the library, verifier, or CLIs; units 1-2 own them. Exception: none; mismatch back to A on a missing export.
- Do not subprocess the fix CLIs from spine; in-process module calls keep one code path and the flow test already covers the CLIs. Exception: none.
- Do not weaken existing spine assertions or the broken-seed test; extend only. Exception: none.
- Do not touch the committed fixture; `copyFixture` + scratch only. Exception: none.
- Do not print tokens; the report must stay grep-clean for secrets. Exception: none.
- On any conflict between this brief and landed units 1-2 or the plan, return a mismatch with evidence instead of changing scope or an interface; only a revised brief from A authorizes that change.
- Restated: no unit 1-2 edits, in-process calls only, extend tests only, scratch fixture only, no printed secrets, mismatch back to A on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files. Advisory size: 2 files, under 12 turns (runs are long).
1. Extend `test/spine.test.ts` first, red (AC 3): stage-name/owner/evidence assertions on the full-run test.
2. Implement stage 3 in `spine.ts` to green (AC 1-2, 4).
3. Run the section-7 commands once green; paste results with wall time. Commit only the two owned paths.

## 7. Commands

```bash
bun run spine:emdash
bun test ./.claude/skills/dev-build-emdash/test/spine.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. Each spine run takes many minutes (existing suite uses 600 s timeouts); run each once green, record wall time.

## 8. Done-when, evidence and report

Done when AC 1-4 hold, the section-7 commands pass, and only the two owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its evidence, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
