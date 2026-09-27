# Brief-6: e2e generator check script

## 1. Goal

Implement plan D8: new `scripts/llm/e2e-generator-check.ts` proving the full path (fixture replay plus captured live stub through the real `runPerSiteDispatch`) with manifest evidence for both pages.

## 2. Numbered acceptance criteria

1. The script stages under `.temp/satellite-generator-opus/`: a handoff with two `home`-kind pages (slugs `home`, `home-2`), a providers stub (`active:false`, no geographies), dilutors, and frontmatter per the existing dispatch-fixture shape in `content-weaver-contract.test.ts`.
2. Page 1 reuses the committed `home` fixture request exactly (`prompt:"prompt:home"`, `system:"system:content-weaver-fixture"`, `seed:"seed:home"`, `max_tokens:512`, `banned_tokens:[]`) resolved against the committed `test/fixtures/llm/replay-cache.json` (brief-3 output).
3. Page 2 uses a fresh request served from a temp cache via `LLM_CAPTURE=1` and `LLM_REPLAY_CACHE_PATH=<temp cache>` while `globalThis.fetch` is stubbed to return `{content:[{type:"thinking",thinking:"..."}, {type:"text",text:"<body with ## hero, about-snippet, BODY_LINK_SENTINEL host sentence, two dilutor placeholders>"}], model:"claude-opus-5-5"}`; `ANTHROPIC_API_KEY` is set to a dummy value inside the script's process only. The stubbed body must satisfy the dispatcher's client-link and dilutor injection (copy the passing body shape from the existing dispatch test).
4. The script runs the real `runPerSiteDispatch`, then asserts `04-content/weave-manifest.json` shows `generation` `{source:"replay-fixture"}` for page 1 and `{source:"anthropic", requested_model:"claude-opus-5-5", requested_effort:"low", returned_model:"claude-opus-5-5"}` for page 2; writes `.temp/satellite-generator-opus/e2e.json` with both evidence records; exits 0 on match and non-zero with a message naming the mismatched page on any difference.
5. No paid call: the script never restores the real `fetch`, and `git status` after a run shows no change to the committed fixture.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` ("per-site dispatch fixture uses replay provider" test: providers stub, handoff JSON, passing body text)
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (handoff type, output layout)
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts` (env vars `LLM_REPLAY_CACHE_PATH`, `LLM_CAPTURE`)
- Pattern to copy: `rekey-replay-fixtures.ts` path resolution from `process.cwd()` plus single-purpose exit codes.

## 4. Change list and needed interfaces

- New `scripts/llm/e2e-generator-check.ts` only. Shape: `mkdir` temp root, write providers/handoff JSON, set env (`LLM_REPLAY_CACHE_PATH` must route page 1 to the committed cache and page 2 to capture: use one temp cache seeded by copying the committed fixture file, so page 1 hits and page 2 captures), stub `globalThis.fetch`, set dummy key, `await runPerSiteDispatch(handoffPath)`, read manifest, assert, write `e2e.json`.
- Needed: `runPerSiteDispatch(handoffPath: string): Promise<void>`; `BODY_LINK_SENTINEL` from `../content-weaver-contract` for the stub body; manifest at `<outputDir>/weave-manifest.json` with `pages[].generation`.

## 5. Do-not, reasons and exceptions

- Do not touch source files, tests, fixtures, rekey script, or docs: other units own them. Exception: none.
- Do not make a network call or read a real API key: dummy in-process key only, stubbed fetch for the whole run. Exception: none.
- Do not write outside `.temp/satellite-generator-opus/`: `.temp/` is gitignored and the run must leave the tree clean. Exception: none.
- Do not change an interface or scope on surprise: return a mismatch naming the conflict, the actual code, and the smallest brief fix. Exception: a revised brief from B authorizing the change.
- Restated: one new script, hermetic by construction, because a paid call or tree pollution fails review; surprises come back as mismatch unless B revises this brief.

## 6. Ordered steps

1. Write the script per criteria 1-3, copying the passing dispatch-fixture body and handoff shape (advisory: ~1 file, under 8 turns; beyond that return mismatch with evidence).
2. Run it; assert criterion 4 outputs (`e2e.json` plus manifest evidence for both pages).
3. Break one assertion deliberately (point the script at a temp copy with a wrong expected value), show non-zero exit, then restore; confirm criterion 5 via `git status --short` showing no fixture change.
4. Run the section 7 command.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the section 7 command passes. Paste the passing run output, the `e2e.json` content, both manifest `generation` records, the deliberate-break non-zero output, the `git status` output, and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
