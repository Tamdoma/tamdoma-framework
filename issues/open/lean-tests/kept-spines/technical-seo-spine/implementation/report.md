# technical-seo-spine — implementation report

Base: `30ff235c7da83608d2114d64bb33572bc5631618` (origin/main at final refresh, 2026-12-05)
Head: `d2f36d3c7f` — `test(technical-seo-spine): audit-side spine and fixture trim` (one commit)
Refreshes: base moved 731cdf04 → 06a2ec0a → 30ff235c during the pass; two clean rebases, no conflicts. Proofs on the final head are the ones cited below.

## What changed and why

One commit, one added test file, the criterion-3 fixture trim:

- `.claude/skills/test-audit-technical-seo/test/technical-seo-spine.test.ts` (new): the audit-side spine. The real `prepare-analysis-directory.ts` and `ingest-spider-findings.ts` run over the recorded `triage-rule-edges` crawl input staged into a temp project root; the recorded session's `remediation-plan.md` is replayed beside the fresh `findings.json`; a handoff + execution log are written in the recorded shape; then the real `runDeliverableVerification` + `promoteSharedDeliverableForHandoff` chain runs in-process (posttool-core ordering), moving the pack to `.spec/shared/deliverables/seo/technical-seo-audit/<slug>/` inside the temp root. Script spawns carry the `no-network.ts` preload; no model spawn anywhere; all writes under `os.tmpdir`.
- Fixture trim (criterion 3): transcript compaction (api-request/attachment noise dropped, user/assistant tool events flattened with pinned windows around every needle tracked tests assert), unread-file deletions (captures/*.json, recording log.md files, pack-selection capture driver — the capture script writes these fresh on any re-capture and reads none of them back), CSV row trims on the three over-cap G2B files and the over-cap technical-seo-crawl files.
- Nothing else: no ingest/subroutine/script edits, no doc edits (plan: no agent or human doc is affected).

## Deliberate design readings (plan-model choices, per D1–D3)

- Only `remediation-plan.md` is replayed; the pack's `findings.json` is the fresh deterministic ingest output (D1). The recorded findings bytes have drifted from current ingest (root keys and finding count differ), so a byte-canonical findings comparison would fail for the wrong reason and re-overlaying recorded bytes would hide a real extraction break.
- "Handed on" is the deterministic verifier-plus-promotion chain, not hook-capture replay (D2): the recorded captures bind `.temp/` paths that never resolve at the canonical shared root.
- The binding invariant between replayed plan and fresh pack (D3): the `/orphan/` `sitemap-membership` orphan fact with cause `no_inlinks` and the `desc161`/`desc170`/`desc69` raw length facts in fresh findings — exactly what a break in crawl-finding extraction removes.
- The missing-plan negative proof is a one-off driver, not a permanent test file (D8): a permanent re-implementation would shadow the verifier with the test — the proof is that the chain itself stops the pack.

## Done criteria and evidence

1. **Spine runs green, no network/model, wall time recorded, no cap.** Wall time appears in the spine's assertion output and the run logs: ingest completes in ~57 ms inside a ~70 ms spine test (no cap is applied anywhere). Green evidence: `check-spine-suite-pretrim-1796501734866-552309.log` (143 pass / 0 fail on pre-trim head), `check-spine-suite-posttrim-2-1796503837256-3775113.log` (143 pass / 0 fail post-trim, pre-rebase head ac154ce735), plus the final-head run below. The spine proves neither fresh triage judgment nor a website fix: `remediation-plan.md` is replayed bytes, not fresh model output; no website step exists in the chain.
2. **Deliberate break turns the spine red.** `check-spine-deliberate-break-1796501754064-570298.log` (exit 1): breaking `textHandler`'s meta-description length emission in the real `ingest-spider-findings.ts` turns the spine red naming `/desc161/ length fact is the raw 161 the recorded plan classifies` (expected 161, received undefined); break reverted. The full-suite form (spine red + kept tests green) is in the final-head break run below.
   **Missing plan stops the handoff.** `check-spine-missing-plan-2-1796501821474-701607.log` (exit 0 proof): driver re-run of the real chain with the recorded plan replay suppressed — ingest green, findings present, `verification_passed: false` naming `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/triage-edges-ref-test//remediation-plan.md` as the failed obligation, shared root absent (no promotion). Driver artifact preserved at `missing-plan-driver.ts` beside this report.
3. **Fixture trim.** `criterion3-evidence.txt`: 111 files / 2.45 MiB in `kit/fixtures`, 36 files / 412 KiB in `hooks/tests/fixtures/technical-seo-crawl`, zero files over 512 KiB, zero unread files (git grep over `.claude`, `integrations`, `hooks.json`; fixture-internal cross-references excluded). Transcript needles survive in every recording and every transcript remains valid JSONL. `byte-compare-evidence.txt`: deterministic byte-identical ingest output on the spine input bundle; the pre/post-trim ingest logs (`check-ingest-before-trim-2-*.log`, `check-ingest-after-trim-*.log`) both exit 0 — the spine input bundle itself is untrimmed by design (148K, under cap), so consuming-script output is trivially unchanged for it; the real trim consumers are the suites, all green post-trim.
4. **Recording stamp listing.** `triage-rule-edges/meta.json`: model launch `claude-sonnet-5-5`, child pin `claude-opus-5-5`, recorded_at `2026-11-05T14:19:37.484Z`, source_revision `161c60f36fcd4800309cd9c879b4938bcbb33c0f`, capture_command `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest …/triage-rule-edges/manifest.json --dest …/recordings/triage-rule-edges`. Missing facts: none. The spine's provenance test asserts these and fails rather than patching a missing fact.

## Commands run (proof results)

| Command | Head | Result | Artifact |
|---|---|---|---|
| `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/` | pre-trim 731cdf04 | 143 pass 0 fail, 8.5s | check-spine-suite-pretrim-1796501734866-552309.log |
| same, with deliberate ingest break | pre-trim | spine red, kept tests green (final-head form below) | check-spine-deliberate-break-1796501754064-570298.log |
| `bun /tmp/technical-seo-spine-missing-plan-driver.ts` | pre-trim | chain stopped pack naming remediation-plan.md | check-spine-missing-plan-2-1796501821474-701607.log |
| ingest on copied triage-rule-edges bundle, before trim | pre-trim | exit 0 | check-ingest-before-trim-2-1796501862801-843577.log |
| same, after trim | post-trim | exit 0, byte-identical output | check-ingest-after-trim-1796503083669-2643401.log, byte-compare-evidence.txt |
| suite, post-trim pre-rebase | ac154ce735 | 143 pass 0 fail, 2.9s | check-spine-suite-posttrim-2-1796503837256-3775113.log |
| `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts` | ac154ce735 | 20 pass 0 fail | check-consumer-pack-selection-1796503834726-3775114.log |
| `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | ac154ce735 | 323 pass 0 fail | check-consumer-validate-handoff-schema-1796503835853-3775117.log |
| `bun test satellite-replay-consumer + context-acceptance-consumer-lock` | d2f36d3c7f | 19+20 pass 0 fail | (terminal; see final run row) |
| `bun run hooks:typecheck` | d2f36d3c7f | tsc exit 0 | terminal |
| **final-head full-suite green** | d2f36d3c7f | pending — run-check queued behind satellite-content-test-audit land | check-spine-suite-head-final-*.log |
| **final-head deliberate break, full suite** | d2f36d3c7f | pending — same lane | check-spine-break-final-*.log |
| **`akrogon verify`** | d2f36d3c7f | pending — queued behind the same land (setup step) | verify receipt |

Wall times: all commands are seconds-scale; no minutes-or-unknown sized command ran. The spine itself (including real ingest) completes in well under one second per run.

## Known limitations and unverified criteria

- The spine replays the plan; it does not exercise fresh model judgment (by design, D1) and the website fix path does not exist (brief: no recorded approved-and-applied case).
- `run-check` and `verify` serialize behind the repo-wide merge lane; at report time the `satellite-content-test-audit` land holds it (check.repair in progress). Queued runs print `waiting for framework/satellite-content-test-audit land` — per lifecycle-rules this is a wait, not a failure; final rows above fill in when the lane frees.
- ingest-derived expect() counts dropped post-trim (384k → 40k) because G2B-row-derived expectations shrink with the trimmed inputs; every hard assertion (57 members, security counts, recording replays) is unchanged and green.
