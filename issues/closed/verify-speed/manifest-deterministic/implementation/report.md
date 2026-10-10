# Implementation report: manifest-deterministic

Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Head: `90c318f77085836d5f27b8dcdbab1dfdd8c0d462`. Worktree clean.

Process note: config mandates subagents, but all four worker spawns returned tool-less (`sa-1..sa-4`, transcripts under `/home/ivan/.pi/agent/sessions/`), so the pass ran inline in plan wave order (W1: U1+U4, W2: U2, W3: U3). One commit per unit, no empty commits, no `Test-Change:` trailers (no existing test file changed).

## Changed files and reasons

- `.claude/hooks/scripts/generate-checksums.ts` (d54bc3764): dropped `_generated` from `ChecksumData` and the written object (D1); `.sort()` on the walked file list so keys emit in byte order (D2). D8 re-check first: `hooks/checksums` hits only `AREA.md:27` plus the generator itself; `_generated` hits only the generator and the manifest; `.spec/checksums.json` is a different registry. No live reader, no doc change (D7).
- `.claude/hooks/tests/manifest-deterministic.test.ts` (4d8e9fa97, new): four cases proving done-criteria 1-3 (below).
- `.claude/hooks/checksums.json` (90c318f77): regen with the changed generator as the last hook-tree write. Double-run sha256 `d5077c05…ea26` identical; keys `_version`+`files`, 303 entries sorted, new-test hash matches disk. The regen also absorbs 11 pre-existing base-drift entries the lane never touched (2 missing: gate-findings-write, gate-receipts-live-replay; 9 stale hashes), now matching disk. Full regen was unavoidable (field drop plus reorder); surgical update cannot express it.

## Done-criterion proof

- AC1 (timestamp-only conflict before, clean rebase after): `legacy regenerations touching far-apart entries conflict only on the timestamp line` (rebase exits nonzero, exactly 1 conflict hunk, hunk contains `_generated`, far-apart entry merged) and `deterministic regenerations touching far-apart entries rebase cleanly` (exit 0, both hashes present). Real `git rebase` on 12-entry synthetic manifests in `mkdtemp` scratch, mirroring readiness probe P3.
- AC2 (double-run byte-identical): `running the generator twice over unchanged hook files is byte-identical` (shells the real generator twice, compares raw bytes, asserts no `_generated`, `_version` `1.0.0`).
- AC3 (same-entry conflict kept): `regenerations giving the same file different contents still conflict on its entry` (exit nonzero, 1 hunk, hunk contains `hook-5.ts`, no `_generated`).
- Fail-first: with the base generator temporarily restored, the file run was 3 pass / 1 fail (only the byte-identical case red); with the fix, 4 pass / 0 fail. Fixture-only cases pass on fixture bytes either way, as predicted.
- AC4: evidence section below, verbatim from `implementation/solo-causes.md`.

## Commands run (final proof, all exit 0)

- `bun test --isolate ./.claude/hooks/tests/manifest-deterministic.test.ts`: 4 pass, 0 fail, 17 assertions (~1s).
- `hooks:parity`: 23 pass, 0 fail (~1s).
- `contracts:verify`: `contracts: ok` (only the pre-existing backlink-portfolio malformed-output warnings).
- `test` (parity+contracts): 23 pass, 0 fail, `contracts: ok`.
- `test_changed` with `AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e`: 23 pass, 0 fail, `contracts: ok`.
- `hooks:selftest`: 2500 pass, 2 todo, 0 fail across 176 files, 17248 assertions, 114.86s (wall 14:42:06→14:44:01 UTC).
- `hooks:typecheck`: exit 0 at U1 (reused; no typechecked file changed after).
- No `merge_checks`: the brief names none.

## Known limitations

- Same-or-adjacent entry changes can still conflict in one hunk (brief (B)); other-file conflicts and red checks still split batches. The internal-gate-function and offer-prep-route solos (entry-only, 0 `_generated` hunks) are live examples of conflicts this leaf does not remove.
- Three open solo:true leaves (foundation-check-split, business-output-authority, satellite-writing-brief) have no merge record yet; their causes are unknown until they merge.

## Unverified criteria

None. All four done-criteria are proved above.

## AC4 evidence (verbatim from implementation/solo-causes.md)

# Solo-cause evidence (criterion 4)

All paths below are under the authoritative checkout `/home/ivan/Work/infra/tamdoma/framework/issues/`. Worktree copies were never used as evidence.

## Method (commands re-run verbatim)

```sh
grep -rln "solo: true" /home/ivan/Work/infra/tamdoma/framework/issues/open/
grep -rln "solo merge" /home/ivan/Work/infra/tamdoma/framework/issues/closed/
grep -rln "solo attempt\|, solo\." /home/ivan/Work/infra/tamdoma/framework/issues/open /home/ivan/Work/infra/tamdoma/framework/issues/closed --include=review-B.md
grep -rln -i "solo" /home/ivan/Work/infra/tamdoma/framework/issues/open /home/ivan/Work/infra/tamdoma/framework/issues/closed --include=review-B.md
```

Every hit dated since 2026-10-06 was read. Closed-state `solo` flags do not exist (`grep -rln "solo: true" issues/closed/ --include=state.yaml` is empty), so closed solos come from `review-B.md` merge sections. `review-A.md` checksum-conflict notes are check-phase rebases, not merges, and are out of scope. `test-cleanup-hooks` mentions "solo" only for standalone scanners/logs, not a merge, and is excluded.

Cause key: T = manifest timestamp (`_generated` hunk in a saved range-diff or quoted conflict text), E = manifest entry (file-hash hunk), O = other file (named), N = no-conflict solo (clean rebase or applied top; went solo on batch mechanics), U = unknown (no conflict record yet). T is claimed only with direct hunk evidence.

## Solo merges since 2026-10-06

### Merged, manifest timestamp involved (7)

| Slug | Date | Cause | Evidence |
|---|---|---|---|
| docs-source-identity | 2026-10-07 | T+E | review-B.md "## 2026-10-07 solo merge": conflict only in checksums.json; range-diff shows `_generated` hunk plus skill-registry entry hunks |
| bash-guard-removal | 2026-10-07 | T+E | review-B.md:107 "Conflicts were limited to checksums.json"; proofs/merge-range-diff.txt has 8 `_generated` hits and 117 entry +/- lines |
| shape-batch-retire | 2026-10-07/08 (4 attempts) | T+E+O | review-B.md:100 "Resolved checksum conflicts by regeneration" plus pin-count conflict in skill-effort-pins.test.ts; `_generated` hunks at review-B.md:142-145,282-285 |
| log-facts-reader | 2026-10-07 | T+E+O | review-B.md:100 merge solo; batch-scripts fixture plus writer conflicts; merge-range-diff.txt has 4 `_generated` hits |
| gate-route-binding | 2026-10-08 | T+E+O | review-B.md:138 merge solo; skill-completion.ts plus "conflicted checksum manifest"; merge-range-diff.txt has 8 `_generated` hits |
| placeholder-binding-scope | 2026-10-07 (2 attempts) | T+E+O | review-B.md:141,388 merge solo; checksums regen plus effort-count pins; `_generated` hunks at review-B.md:164-167,282-283 |
| family-membership-resolver | 2026-10-08 (2 attempts) | T+E+O | review-B.md:293 conflicts only in checksums.json (3 commits); :364 fixture-list conflict plus regen; implementation/merge-attempt2-range-diff.txt has 12 `_generated` hits |

### Merged, manifest entry without timestamp evidence (3)

| Slug | Date | Cause | Evidence |
|---|---|---|---|
| internal-gate-function | 2026-10-08 | E | review-B.md:153 merge solo: "Three conflicts were successive updates to checksums.json at the end of the registry"; merge-range-diff.txt has 0 `_generated` hits (surgical entries) |
| offer-prep-route | 2026-10-07 | E | review-B.md:105 solo rebase: "Two rebase conflicts affected checksums.json only", leaf hashes via generateChecksum; merge-evidence-B/range-diff.txt has 0 `_generated` hits |
| selection-active-set | 2026-10-08 (2 attempts) | E+O | review-B.md:297 B solo merge: pretool-bash modify/delete conflict plus "Checksum conflicts retained the target's entries"; both range logs have 0 `_generated` hits |

### Merged, other file only (4)

| Slug | Date | Cause | Evidence |
|---|---|---|---|
| lookup-tools-webfetch | 2026-10-07 | O | review-B.md:147 merge solo: browser-default.md plus skill-effort-pins.test.ts; hashes only refreshed, no manifest conflict |
| point-fixes | 2026-10-07 | O | review-B.md:101 merge solo: classifySpecBashMutation removal plus preWriteValidation import; no manifest conflict |
| csp-contribution-compiler | 2026-10-08 | O | review-B.md:156 solo rebase: post-build-gate.md conflict only |
| gate-run-receipts | 2026-10-08 (2 attempts) | O | review-B.md:116,263 merge solo: batch-scripts.test.ts and gate fixture conflicts; no manifest conflict |

### Merged, no-conflict solo (8)

| Slug | Date | Cause | Evidence |
|---|---|---|---|
| apply-change-routes | 2026-10-07 | N | review-B.md:153 solo merge: "rebased the solo leaf without conflicts", 17 identical patches |
| write-content-contradictions | 2026-10-07 | N | review-B.md:206 merge retry 3: "No conflicts. All 39 patches are equal"; own session |
| analytics-route-alias | 2026-10-06 | N | review-B.md "Resumed merge 2026-10-06": "rebased without conflicts"; own session |
| release-owned-scan | 2026-10-07 | N | review-B.md:74 merge: "No carried members", "No fetch, rebase, or code commit" (applied top) |
| status-page-generation | 2026-10-07 | N | review-B.md:74 merge: "applied top, no carried members", "No commits, fetch or rebase" |
| extract-worker-reads | 2026-10-07 | N | review-B.md:173 merge on applied top, own session, no rebase conflicts recorded |
| privacy-context-record | 2026-10-07 | N | review-B.md:361 merge: "No carried members. Range-diff shows all ten rebased commits unchanged" |
| verifier-function-repairs | 2026-10-08 | O+N | review-B.md:414 solo attempt: package.json plus post-build-gate.md conflicts (O); second solo rebase "completed without conflicts" (N) |

### Open at merge, solo attempts recorded (7)

| Slug | State | Cause | Evidence |
|---|---|---|---|
| lens-review-hub-publish | merge, solo:true | T+E | review-B.md:195 "Merge solo": "Only generated checksums conflicted, on four commits"; range-diff shows `_generated` hunks plus entry churn |
| motion-coverage-probes | merge, solo:true | E+O | review-B.md "## merge": package.json command-list conflict plus checksums entries ("setting only the motion replay test hash"); no range file, timestamp unrecorded |
| schema-machine-plan | merge, solo:true | O | review-B.md:402 solo: "The only conflict was the schema-conformance row in .claude/docs/validation.md" |
| finished-site-review | merge | T+E+O | review-B.md:194 solo attempt: test-verify inputs plus catalog counts plus "Generated checksum conflicts"; implementation/merge-range-diff.txt has 4 `_generated` hits |
| declared-surfaces-contrast | check.fix (bounced) | T+E | review-B.md:173 solo attempt 01015d9b: "One conflict in generated .claude/hooks/checksums.json"; merge-01015d9b/range-diff.txt has 4 `_generated` hits |
| candidate-binding-check | merge | N | review-B.md:327 solo pass: "rebased without conflicts" after "batch dissolved, merge solo"; bounced on red verify (S-F1/S-F2), not on a conflict |
| unit-outcome-evaluator | merge | N | review-B.md:209 solo: "rebased onto origin/main without conflicts"; later "batch split" on red selftest (F9), not on a conflict |

### Open at merge, no conflict record yet (3)

| Slug | State | Cause | Evidence |
|---|---|---|---|
| foundation-check-split | merge, solo:true | U | state.yaml merge_stamp 2026-10-08T11:29:44; review-B.md ends at check.review, no merge section |
| business-output-authority | merge, solo:true | U | state.yaml merge_stamp 2026-10-08T13:31:28; review-B.md ends at check.review, no merge section |
| satellite-writing-brief | merge, solo:true | U | state.yaml merge_stamp 2026-10-08T13:51:19; review-B.md ends at check.review, no merge section |

Tally: 32 solo merges (22 merged, 10 open). Timestamp involved in 10 of the 19 conflict solos with records (7 merged + lens/finished-site/DSC open). Entry-only in 5 (internal-gate, offer-prep, selection-active, motion + verifier second attempt is N). Other-file-only in 5 merged (lookup-tools, point-fixes, csp-contribution, gate-run + verifier first attempt). No-conflict in 10 (8 merged + candidate-binding + unit-outcome). Unknown in 3.

## Leaves-per-verify measure

`issues/log.jsonl` records phase moves, not verify executions. Its `session` is the pane's agent session (`akrogon/src/log.ts:32-54`), so grouping merged leaves by session measures completed-session size. It cannot count failed verifies, retries or verifies for leaves that have not merged, and a session is not a guaranteed merge-run identity.

Historical full-verify execution total since 2026-10-06: **unavailable from the phase log**. Concrete undercount: shape-batch-retire's `review-B.md:862,868-870` records a failed full `framework:verify` followed by a successful full rerun on the same head. Placeholder-binding-scope's `review-B.md:350,472` records a failed full verify and a later successful full verify. The phase-log query counts each leaf only once. No historical leaves-per-verify ratio is claimed.

The following query remains useful as a completed-session indicator, not a verify counter. Rechecked on 2026-10-08: 24 merged leaves in 23 completed sessions since 2026-10-06. `dist-root-binding` and `section-content-authority` share session `01a116b3-3e31-77e2-848f-4c45d5ca51f7`; their holder's merge evidence confirms one batch of two. The query alone does not establish the number of verify executions for that batch.

```sh
python3 -c "
import json
from collections import defaultdict
g = defaultdict(list)
for line in open('/home/ivan/Work/infra/tamdoma/framework/issues/log.jsonl'):
    r = json.loads(line)
    if r.get('to') == 'merged' and r.get('ts', '') >= '2026-10-06':
        g[r.get('session', '')].append(r['slug'])
print('completed sessions:', len(g), 'merged leaves:', sum(map(len, g.values())))
for s, v in sorted(g.items(), key=lambda kv: -len(kv[1])):
    print(len(v), v)
"
```

### Recording actual verify executions after landing

The merge driver can record the measure in existing holder `review-B.md` merge sections and their proof directories. This requires no akrogon change or new merge selector.

1. Before each configured full `framework:verify` invocation, append an execution row to the holder's current merge section. Record the merge attempt ID, an invocation number within that attempt, UTC start time, tested HEAD, holder and every carried leaf slug, and the proof log path. An invocation number distinguishes repeats under the same attempt and head. For a solo run the coverage list contains only the holder. Start with an outcome of running.
2. When that process ends, record its end time and actual exit status before any reporting pipeline. For an interrupted/crashed run, record its termination instead of marking it passed. Keep every row and its logs, including failures and repeats. A component-only rerun is not a full-verify invocation and is excluded. A merge attempt stopped before starting the full command contributes no execution row. A reused tested result contributes no new row.
3. When a tested stack lands, record which passing execution certified it and the unique landed leaf slugs. Count carried leaves once in the holder's record, not again in each member's review. Record any later restack/reuse against the original execution so its coverage and eventual landing remain traceable.
4. For a reporting window selected by invocation start time, read the execution rows across open and closed holder reviews. Let V be all full-verify invocations started in that window, including failures and interruptions. Let L be distinct leaves eventually landed using successful executions from that window. Report leaves per verify as L / V, with V = 0 reported as unavailable. Report running executions and pending landings separately so an unfinished window is explicit. For each execution also list its covered leaf count and outcome, which shows successful batch sizes separately from repeated verification cost.

Example: a two-leaf stack fails its first full verify, passes its second and lands both leaves. V = 2, L = 2, leaves per verify = 1. Each execution covered two leaves, while the successful batch size was two. One passing full invocation covering the same two leaves would instead give leaves per verify = 2.

Existing evidence verifies the distinction: shape-batch-retire and placeholder-binding-scope each have at least two completed full executions for one landed leaf, despite one completed-session group. Their incomplete historical invocation metadata does not justify extrapolating a total for the entire window. The after-landing ledger supplies that missing execution evidence.
