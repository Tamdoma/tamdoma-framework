# Implementation report: audit-evidence

## Mode and commits

Serial-solo (`implement: subagents`, every plan wave holds one unit — the leaf's
two waves are one test commit and one product commit under a single owner);
A implemented it directly, no workers, no worktrees.

- Base: `origin/main` at `2c69e23faa` (rebase check: branch already on current main, `git rebase origin/main` → "up to date").
- Head: `ef7a601791` `feat(audit-evidence): build-evidence writes run evidence.json from saved answers, pages and records`.
- Test commit (first, before product code): `821a14728d` `test(audit-evidence): pack, listing, page, record and charges evidence rows` — `Test-Change:` trailers cite the four new test paths and `package.json`.

The plan pass already landed both commits (same ordering audit-plan used);
this pass verified them and ran the end-of-implement proofs.

## Changed files and why

- `.claude/skills/test-audit-live-site/scripts/build-evidence.ts` — CLI `--run <dir>`, `writeEvidence`, exit 1 `build-evidence: <CODE>` / exit 2 usage (D12).
- `.claude/skills/test-audit-live-site/scripts/evidence/load.ts` — run reads, `EvidenceRow`/manifest/plan types, id slug + dedupe (D2, D11).
- `.claude/skills/test-audit-live-site/scripts/evidence/answers.ts` — pack, listing, charges rows (D3–D5, D10).
- `.claude/skills/test-audit-live-site/scripts/evidence/pages.ts` — page, page-field, phrase-on-page rows (D6, D7).
- `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` — record, route, office-service rows (D8, D9).
- `.claude/skills/test-audit-live-site/scripts/evidence/index.ts` — row assembly (D12).
- `.claude/skills/test-audit-live-site/test/evidence-run.ts` — run-folder assembly + stub-transport replay helper.
- `.claude/skills/test-audit-live-site/test/evidence-{pack,pages,records}.test.ts` — criterion suites 1–6 plus artifact/CLI.
- `package.json` — `test:audit-live-site` script + `framework:verify:rest-d` membership (absent at base; identical to audit-plan's line per design).

## Proofs (all on head ef7a601791)

Criterion proofs, command `bun test --isolate ./.claude/skills/test-audit-live-site/test/`:

- C1–C6 + artifact: `check build-evidence: 0` — 28 pass, 243 expect calls (log `implementation/check-build-evidence-1795235912624-132763.log`). Each criterion's suite and assertions are listed in `plan.md` Criterion proofs; red evidence for each condition case is in `plan.md` Red-at-planning evidence (`check red-*` logs, each reverted).
- Supporting: `check skills-typecheck: 0` (log `implementation/check-skills-typecheck-1795235920043-134433.log`); `check audit-live-site-script: 0` — `bun run test:audit-live-site` (log `implementation/check-audit-live-site-script-1795235926464-137065.log`); `check cheap: 0` — `bun run framework:verify:cheap` (log `implementation/check-cheap-1795235950068-137880.log`).
- `akrogon verify` on the committed head: `verify leaf ef7a601791...: green` (receipt kept by the command).

## Wall times

- `bun test --isolate ./.claude/skills/test-audit-live-site/test/`: ~5–10 s per run.
- `bun run framework:verify:cheap`: ~1.5 min.
- `akrogon verify`: ~4 min.

## Limitations / unverified criteria

- None unverified. Open plan calls: pack rows add a fifth state `office_identity_incomplete` when the row office has no answered listing (presence unjudgeable without a cid); `unanswered_attempts` = total attempts − answered rows; postcode reads `item.address_info.zip` / `Address:` bullet's last `\d{5}`. All recorded in `plan.md` Open questions.
- No paid or live call ran; tests replay committed recordings through `setDataforseoRuntimeForTests` stub transport.

## Grants / env

`grants: []`, `produces: []`, no `Missing:` lines in `akrogon status`; no count lines needed — zero paid launches.

## check.fix — 2026-11-21 (slot A)

Input: `review-B.md` check.repair `Handed to A` — F5 only ("Correct the existing 403 `body_text_length: null` expectation under brief criterion 4 and reconcile plan D6").

- Plan corrected first: `plan.md` D6 now measures `body_text_length` for any saved HTML body regardless of status; implementation note added. Check: `evidence-pages.test.ts` asserts the saved 403 body carries length 9.
- Red on pre-fix product: `check fix-f5-red: 1` — `check-fix-f5-red-1795236699946-553398.log` (403 row's `body_text_length` null vs 9).
- Test commit `e2c2452fec` (`Test-Change:` trailer names the expectation correction and its review-B F5 source); product commit `70c0307bd7` adds `savedHtml` for the page row while `htmlOf` keeps the 200+HTML gate on field and phrase reads.
- Green on head `70c0307bd7`: `check fix-f5-build-evidence: 0` — 30 pass, `check-fix-f5-build-evidence-1795236658745-531930.log`; `check fix-f5-typecheck: 0` — `check-fix-f5-typecheck-1795236666394-534838.log`.
- `akrogon verify` on committed head `70c0307bd7`: green (receipt kept by the command).
