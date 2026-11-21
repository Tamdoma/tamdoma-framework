# Review A: joined-step-order

Base: `008cc396383522df9389de72bd87e676183e1326` (origin/main). Reviewed head: `28f1de2fe926fa56d36cc22a1fc34781be6ef5fb` (commits `44539a235` test fixture + `28f1de2fe` port).

## Verification evidence

- `check jso-fixtures: 0` — `bun run test:check-extracted-entries` green on head (`[PASS] joined-step-order`, suite verified); log `implementation/check-jso-fixtures-1795247005055-1518844.log`. Run post-dates the fixture commit, so all three runs are proven on the reviewed code.
- `check jso-hooks: 0` — `bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts` green; log `implementation/check-jso-hooks-1795247005346-1526922.log`.
- `akrogon verify` on `28f1de2fe`: `green` (receipt observed).
- plan.md red evidence checked: main-red pass run (`broken-relation` + `unbound-unit` on correct data, the #749 symptom), V1 unbounded join passed reversed data, V2 no-`at` sort failed the pass case via a direct-matched plain step outranking joint claims. Both discard edits confirmed absent from the diff (`git diff` shows only the ported hunks).

## Criterion check (brief done-criterion 1, #749 item 6)

- `{title, body}` writer-order pass: `joined-step-order/data/page-ok.json`, pass + `expectEvidence: []` — green on head, red on main as recorded.
- Reversed fail: `page-rev.json` expects two `broken-relation` findings — green on head.
- Title/body across items never certify: `page-cross.json` expects `broken-relation steps#ordered-step-2` + `unbound-unit steps#ordered-step-1` evidence — green on head; the bound's discriminating power additionally shown by V1.
- Existing verdicts hold: `joint-step-order.test.ts` unchanged, green before and after; scalar string fragments carry `steps[i]` paths so the `arrayItemOf` bound keeps the old exclusion behavior inside the join.
- Proof commands are the plan's commands; no skipped or filtered planned test; runner config untouched.

## Diff inspection

- The three hunks are verbatim Buffalo `61909e327` mechanics adapted cleanly to main's context: `at` on both claim sites (links/link-paragraph keep none → sort last, as Buffalo), `ordered-step` in `JOINABLE` with paragraph join targets (stripInline covers `**Title**` writer lead-ins), `arrayItemOf` greedy to the innermost `key[i]`, `byKey` sorted by `at`. Link claims sorting last is what Buffalo does and only affects the only order-sensitive consumer (step doc-order), for which steps always carry `at`.
- `collapseToSlice`, `direct`, `auditCoverage`, `checkLeafTargets` untouched; no sibling-leaf hunks (media/producer/variant) leaked in.
- `values.indexOf(item)` per claim is O(claims × values); pages are small and Buffalo is identical — no consequence today, not recorded as a Nit.
- Docs: no SKILL.md, contracts.md or agent doc describes the join or step semantics — no documented behavior changed; no `AREA.md` in the diff.
- `Test-Change:` trailers: `44539a235` cites all 12 new fixture paths, one per line; `28f1de2fe` changes no test path (none needed). Phase move accepted both.

## Findings

Verdict: **nits**.

- N1. `joined-step-order/manifest.yaml` has `path: data/page.json`, but the fixture's data files are `page-ok/page-rev/page-cross` — no `data/page.json` exists (same for `outputs` in `log.md`). Reproduction/concern: only visible if the checker is invoked in directory `--data` mode; the runner always passes a single file, so `unit.path` is unread here and no verdict changes. Deferred: test input already committed at planning and unreachable through the declared runs. Promotion evidence: a real run with `--data data/` reporting `missing-unit`.
