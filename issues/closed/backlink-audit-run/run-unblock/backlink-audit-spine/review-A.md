# Review A: backlink-audit-spine

Base: `8e93f3da2` (origin/main at refresh). Reviewed head: `9e5463a95`.

## Scope reviewed

`.claude/hooks/tests/backlink-audit-spine.test.ts`, `fixtures/backlink-audit-spine/{replay.ts, README.md, scripts/capture-audit.ts, scripts/no-network.ts, recordings/analysis-happy/**}` — 46 files, only this leaf's surfaces.

## Verification evidence

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` at head: 10 pass / 0 fail (rerun observed during implementation after the recordings commit; rerun again after the trailer-only commit — no code touched since).
- `hooks:selftest` at `8272f998a`: 3764 pass / 0 fail.
- `framework:verify:cheap` at `8272f998a`: green.
- `test_changed` at `8272f998a`: 101 leaves, exit 0.
- Live capture log: session `8aaf612c`, 590s, completion gate green inside the consumer; absence check `evidence_dir_gone=true trust_entries_under_root=0`.
- Recording inspection: `input/` = seeded slice + manifest with `toxicity_window_days`/`disavow_justification`; `output/` = reports, notes, four analysis result JSONs, `findings.json`, disavow files, `raw/toxic-links*`, deterministic CSVs; `return.txt` ends `DONE` with stage-11 unavailable-coverage account; `meta.json` carries every provenance field the criterion names; `<consumer>` tokenization applied to session/transcript/handoff paths.

## Judgment against plan/design/brief

- C1 (known good): proven — deterministic stages re-run for real and byte-compare to the recorded deterministic files; `findings.json` binds to the fresh outputs (anchor_clusters, coverage_findings, baseline diff); completion check exits 0.
- C2 (deliberate break): four red cases, each naming its stage artifact: sha-mismatch (`validation-pass-1-team.json`), missing note (`pass-2-note-client.md`), rebuild refusal (`backlinks.csv` corrupt), coverage refusal (`MISSING_CLUSTER_CSV`, `cluster.csv`). The findings-divergence case asserts the spine comparison goes red.
- C3 (provenance + no leftovers): meta fields asserted; the capture driver's own absence check ran and printed clean.
- C4 (no model/network): replay spawns only `bun --preload no-network.ts <script>`; file lives under `.claude/hooks/tests/` so `selftest` covers it.
- C5 (repair scope): no foreign-stage failure needed repair; leaf reached final commit with valid recordings.
- Design fit: capture driver follows `capture-landing.ts` (createReplayConsumer, tokenization, cleanup absence check); recordings + replay spine follow the chart stage table (stages 1, 2-present, 8, 9); no Ahrefs call; session-trace untouched.
- Docs: new fixture README covers the surface; `.claude/hooks/AREA.md` needs no line (it lists modules, not per-fixture entries); no other doc references this path.

## Findings

None at the Fix bar. Deferred observations (Nit-level, not blocking): the recorded session's `return.txt` notes the agent stored ratio `"Infinity"` as a string on a zero-median window and rough competitor bucketing under inherited tokens — both are audit-content properties of the recorded agent output the spine intentionally replays verbatim, not defects of this leaf's machinery; flagged here so downstream leaf owners see the same transcript note.

## Verdict

ready
