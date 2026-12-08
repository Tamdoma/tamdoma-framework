# technical-seo-spine — implementation report

Base: `30ff235c7da83608d2114d64bb33572bc5631618` (origin/main at final refresh, 2026-12-05)
Head: `fadb21f889` — the spine+trim commit `d2f36d3c7f` plus one trailer-only citation-correction commit (empty, no content change; verify receipt at `d2f36d3c7f`)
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
| `bun test satellite-replay-consumer + context-acceptance-consumer-lock` | d2f36d3c7f | 19+20 pass 0 fail | terminal output |
| `bun run hooks:typecheck` | d2f36d3c7f | tsc exit 0 | terminal |
| `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/` | d2f36d3c7f | 143 pass 0 fail, 2.9 s | check-spine-suite-clean2-1796524148051-3780468.log |
| `sh implementation/break-proof.sh` (atomic deliberate break, full suite, revert) | d2f36d3c7f | PROOF PASS: suite red under the break — spine fails naming `/desc161/ length fact is the raw 161` plus the ingest-oracle byte-identical test; 141 tests stay green | check-spine-break-final-1796522068430-2154188.log |
| `akrogon verify` | d2f36d3c7f | green: setup 0, cheap 0, `verify leaf d2f36d3c7f7db5f830367deaf21c9a2bddbcc105: green` | check-setup-1796522068835-1878881.log, check-cheap-1796522129459-1878881.log |

Notes on two run artifacts: `check-spine-suite-final-1796522068368-1878764.log` (exit 1) raced with the atomic break run — both started together when the merge lane freed, so the mutation was in place during its tests; the clean rerun above supersedes it. The break run itself proves criterion 2a in the required form: spine red with the extraction failure named, all 141 other tests green (the ingest-oracle byte-identical test also goes red because its independently derived expectations diverge from the broken extraction — that is the oracle working, not a pre-existing red).

Wall times: suite ~3 s, verify setup+cheap ~2 min each; the verify run and the proof runs spent hours queued behind the `satellite-content-test-audit` then `backlink-spine-trim` merge lands — queue time, not run time (lifecycle-rules: `waiting for <leaf> land` is a wait, not a failure).

Wall times: all commands are seconds-scale; no minutes-or-unknown sized command ran. The spine itself (including real ingest) completes in well under one second per run.

## Known limitations and unverified criteria

- The spine replays the plan; it does not exercise fresh model judgment (by design, D1) and the website fix path does not exist (brief: no recorded approved-and-applied case).
- ingest-derived expect() counts dropped post-trim (384k → 40k) because G2B-row-derived expectations shrink with the trimmed inputs; every hard assertion (57 members, security counts, recording replays) is unchanged and green.



## check.fix round (2026-12-06, review-B verdict fix)

### Findings and repairs

- F1 (G2B link-file trims broke criterion 3 output preservation): repaired by restoring all four
  row-coupled link exports byte-identical to base and recording the cap conflict.
  - Verified B's mechanism independently before repairing: ingest-spider-findings.ts:125-132 `perRow`
    flatMaps one finding per CSV data row; links-inlinks/outlinks emitters (:450-461) emit per row with
    no skip condition; the sitemap membership walk consumes the Hyperlink census.
  - Restored verbatim (diff vs base empty): g2b-full raw/all_inlinks.csv (2,783,983 B) and
    all_outlinks.csv (3,348,165 B); technical-seo-crawl 2026.08.11 raw/all_inlinks.csv (556,097 B) and
    all_outlinks.csv (561,063 B) — the hook-crawl pair feeds the pack-selection recapture workflow input
    (capture.ts copyDir staging), same conflict class.
  - Also restored technical-seo-crawl 2026-10-14 contains_structured_data_detailed_report.csv (346 KiB,
    under cap): its rows are the input of the committed schema-values.json extraction pair; trimming
    bought nothing against the cap.
  - Conflict recorded in implementation/criterion3-evidence.txt: exactly four files exceed 512 KiB,
    each with its consuming output named. plan.md D7 corrected at check.fix per the repair rule, with
    the before/after ingest comparison as its executable check.
  - Kept trim with changed-input preservation evidence: g2b-full contains_structured_data_detailed_report.csv
    (11,928 -> 30 rows) — ingest byte-identical before/after on the changed input itself, sha256
    742ee1d7328f2291616888ad89f49d305682064566f80e81b75243fbd4aafed8 both runs
    (check-fix-input-comparison-base / check-fix-input-comparison-trimmed logs); INDEX.md updated.
  - Expect-count regression reversed: fix-suite log shows 384,607 expect() calls (vs ~40k in the
    trimmed state), 143 pass / 0 fail.
- F2 (capture.ts deletion broke the capture workflow): repaired by byte-identical restore plus proof.
  - README command consistency confirmed: the README capture.ts itself writes documents the recapture
    command at its own path.
  - Pre-launch proof without a paid capture: check-fix-capture-prelaunch4 log — harness
    (implementation/capture-prelaunch-proof.ts) replays capture.ts's exact pre-launch sequence on the
    committed clean tree: consumer build from HEAD, sentinel, crawl staging incl. full link exports,
    purge, skillPin, recapture command path present; all steps PASS, exit 0.
  - Harness iteration failures (logs 1-3) are documented in criterion3-evidence.txt: dirty-tree refusal
    by design, then two harness-ordering defects; none implicate capture.ts.

### Evidence

| Command | Exit | Log |
| --- | --- | --- |
| bun ingest (base bundle) | 0 | implementation/check-fix-input-comparison-base-*.log |
| bun ingest (trimmed swap, same path) | 0 | implementation/check-fix-input-comparison-trimmed-*.log — byte-identical findings |
| bun test skills/test-audit-technical-seo/test | 0 | implementation/check-fix-suite-*.log — 143 pass, 0 fail, 384,607 expects |
| bun capture-prelaunch-proof.ts | 0 | implementation/check-fix-capture-prelaunch4-*.log — PROOF PASS |
| bun run hooks:typecheck | 0 | implementation/check-fix-typecheck-*.log |
| akrogon verify | green | verify leaf 39d03031a1c6027cb87d3926f8969711e62edc2b green, implementation/check-cheap-1796526234164-419460.log |

Repair commit: 39d03031a1 (restorations + INDEX.md). Base/head after repair: base 30ff235c (rebased,
main advanced during the round), head 39d03031a1c6027cb87d3926f8969711e62edc2b.
