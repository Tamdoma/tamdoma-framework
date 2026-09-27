# Brief-3: rekey script and fixture rewrite

## 1. Goal

Implement plan D7. After this unit, `rekey-replay-fixtures.ts` exists and `replay-cache.json` holds 14 entries under the new `replayKey` with fixture evidence, rewritten without any network call.

## 2. Numbered acceptance criteria

1. New `scripts/llm/rekey-replay-fixtures.ts` imports `replayKey` from `./replay` and `CANONICAL_PAGE_KINDS` from `../content-weaver-contract`; for each kind it builds `{prompt:"prompt:<kind>", system:"system:content-weaver-fixture", seed:"seed:<kind>", max_tokens:512, banned_tokens:[]}` and re-keys the matching old entry (matched by `text` containing `page_kind: <kind>`) under the new key.
2. Output preserves every entry's `text`, `model_id: "replay"`, `model_version_snapshot: "fixture"` byte-for-byte; every entry gains `evidence: {source:"replay-fixture"}`; keys are sorted; file ends with one trailing newline. Entry count is 14.
3. A second run leaves the file byte-identical (compare sha256 before/after).
4. The script makes no network call: it never references `fetch`, and a run with `globalThis.fetch` replaced by a throwing stub exits 0.
5. `test/fixtures/llm/replay-cache.json` is rewritten by running the script only (no hand edits).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts` (brief-2 output: `replayKey` without temperature)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (lines 1-25: `CANONICAL_PAGE_KINDS`, `canonicalJson`, `sha256`)
- `.claude/skills/write-satellite-content/test/fixtures/llm/replay-cache.json` (14 entries, `model_id:"replay"`)
- Pattern to copy: `writeReplayResponse` JSON emit (`` `${JSON.stringify(cache, null, 2)}\n` ``).

## 4. Change list and needed interfaces

- New `scripts/llm/rekey-replay-fixtures.ts` only, plus the regenerated fixture JSON. Script shape: read cache path (default `test/fixtures/llm/replay-cache.json` resolved from repo root via `process.cwd()`), build map old-text→entry, compute new keys, sort, write. Exit non-zero with `REKEY_UNMATCHED_KIND <kind>` if a kind has no matching old entry.
- Needed: `replayKey(request: GenerationRequest): string`; `CANONICAL_PAGE_KINDS` (14 kinds: home, service, service_city, about, contact, blog_post, topn_list, provider_review, comparison, article, topic_hub, question_detail, topic_cluster, geo_cluster).

## 5. Do-not, reasons and exceptions

- Do not touch `replay.ts`, `provider.ts`, `anthropic.ts`, dispatch, tests, or docs: owned by other units or already landed. Exception: none.
- Do not regenerate or reword fixture `text`, and do not change `model_id`/`model_version_snapshot`: old responses must not be relabelled or rewritten. Exception: none.
- Do not add network access, config flags, or backup files: deterministic one-shot script only. Exception: none.
- Do not change an interface or scope on surprise: return a mismatch naming the conflict, the actual code, and the smallest brief fix. Exception: a revised brief from B authorizing the change.
- Restated: script plus fixture only, text and ids preserved, because fixture integrity is a done-criterion; surprises come back as mismatch unless B revises this brief.

## 6. Ordered steps

1. Write the rekey script per criterion 1 (advisory: ~1 file, under 6 turns; beyond that return mismatch with evidence).
2. Snapshot old texts: dump sorted `text` values to a temp file before running.
3. Run the script, then verify criteria 2-3: entry count 14, sorted keys, texts identical to snapshot, evidence added, rerun sha256 identical.
4. Verify criterion 4: grep script for `fetch` (must be empty); run with a preload stub replacing `globalThis.fetch` with a thrower, assert exit 0.
5. Run section 7 command.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the section 7 command passes. Paste entry count, both sha256 values, the `fetch` grep output, the stubbed-fetch run result, and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
