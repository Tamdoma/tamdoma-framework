# Brief 6: review-page-contracts test file and manual arch skill run

## 1. Goal

Prove criteria 1, 5, 6 with committed tests and record one real arch-discover-page-schema invocation. Plan decision D10, checklist items 8-9.

## 2. Numbered acceptance criteria

1. New `write-satellite-content/test/review-page-contracts.test.ts` in `bun:test` style (copy `banned-word-fragment.test.ts` imports/structure), resolving repo files from `process.cwd()`: renders `review-provider.json`, `review-topn-list.json`, `review-comparison.json` with fixture token values (flat `{{token}}` substitution; `$ref` markers preserved), asserts no `Review`/`reviewRating`/`Person` node or `reviewer` id anywhere in the rendered graphs, asserts every `content-weaver:` slot in the rendered graphs is declared in both `slots.md` and `schema.schema.json`, and validates `fixtures/examples/review_or_comparison.example.json` against `schema.schema.json` with ajv draft 2020-12. Fails on the old template shape (verify by temporarily reverting one template in /tmp, not in the tree).
2. The same file drives each post-weave failure through `runPerSiteDispatch` with a bad replay response (temp dir, `LLM_REPLAY_CACHE_PATH` override, `providers_path` = `test/fixtures/providers.json` from brief-4, matching `target_city`): unsourced number throws with `UNSOURCED_NUMBER`, unknown two-word capital throws with `UNKNOWN_PROPER_NOUN`, topn_list/comparison without criterion throws with `METHODOLOGY_NOTE_MISSING`; each wrote manifest + a refusal record before throwing. A review body with a sourced credential mention (single-token credential such as `EPA-certified` + `Source:` footnote) passes. Note from B: the dispatch handoff carries no persona, so dispatch allowlists dossier names/cities + `Google` only; a multi-word persona credential would fail there. Use a single-token credential for the pass case; the multi-word-credential-through-dispatch gap is recorded for review, not fixed here.
3. The same file weaves one `provider_review`, one `topn_list`, one `comparison` page through `runPerSiteDispatch` from the two-geography fixture using one `target_city`, with replay bodies whose every number comes from that geography with its source URL; asserts the run passes and no other-geography number or provider name appears in the outputs.
4. Manual arch skill run: follow `arch-discover-page-schema/process.md` by hand on a /tmp fixture (minimal review sitemap with one `provider_review` page carrying `provider_name`, plus the brief-4 providers fixture), flat-substitute `templates/review-provider.json`, and return the rendered `@graph` JSON showing the provider's real website URL (not the satellite page URL) in `about.url` for B's report.
5. `bun test ./.claude/skills/write-satellite-content/test/` passes with the new file included.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/banned-word-fragment.test.ts` (bun:test pattern to copy)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (:570-640, dispatch handoff + replay-cache pattern to copy)
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (handoff fields from brief-3)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (check semantics from brief-3)
- `.claude/skills/write-satellite-content/test/fixtures/providers.json` (brief-4; read actual names/numbers/cities before writing replay bodies)
- `.claude/skills/arch-discover-page-schema/process.md` + `templates/review-provider.json` (briefs 1-2 output; for criterion 4)
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- One new file: `test/review-page-contracts.test.ts`. `runPerSiteDispatch(handoffPath)` with handoff `{mode: "per-site", site_id, output_dir, providers_path, target_city, pages, generation_requests_by_slug, dilutors_by_slug, frontmatter_by_slug}`; replay via `writeReplayResponse(cachePath, request, {text, model_id: "replay", model_version_snapshot: "fixture", wall_clock_seconds: 0})` + `process.env.LLM_REPLAY_CACHE_PATH`. Keep replay bodies free of stray numbers and unallowlisted two-word capitals except the deliberate violation. Frontmatter needs `title, meta_description, schema_payload_path, layout_plan_path, _weaver_seed, _weaver_skill_version, _weave_run_id`.
- No other file changes. No scratch left in the tree (/tmp only).

## 5. Do-not, reasons and exceptions

- Do not edit code, docs, fixtures, map, or resolver to make tests pass; a failure there is evidence for a repair brief, reported with output pasted, not fixed silently; reason: split ownership and honest red/green; exception: none.
- Do not use `as unknown` casts on fixtures against contract types; reason: active lesson, drift silencer; exception: none.
- Do not weaken an assertion to green (e.g. substring instead of the named code); reason: criteria pin literal codes; exception: none.
- Do not change scope on surprise; return a mismatch with evidence instead; exception: a revised brief from B authorizing the change.
- Restated: test file only, no silent fixes elsewhere, typed fixtures, literal assertions, and any scope surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Write the criterion-1 tests first; show they fail against old-shape template copies staged in /tmp, then pass against the tree (criterion 1).
2. Write the criterion-5 dispatch tests (three failures + sourced-credential pass); paste each failure's code (criterion 2).
3. Write the criterion-6 two-geography weave test (criterion 3).
4. Perform the manual arch run in /tmp; capture the rendered `@graph` for the return (criterion 4).
5. Run `bun test ./.claude/skills/write-satellite-content/test/` from the worktree root and paste green (criterion 5).
6. Run section 7 command.

Advisory size: about 1 file and under 20 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted fail-then-pass evidence, pasted dispatch failure codes, pasted rendered `@graph`, and pasted suite + section-7 output. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
