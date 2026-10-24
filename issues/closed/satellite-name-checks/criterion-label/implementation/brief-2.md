# Brief 2 — U2 dossier reader and page checks (criterion-label)

Worktree: `/home/ivan/.akrogon/worktrees/framework/criterion-label-u2` (detached at leaf HEAD).

## 1. Goal

Reader side: one `parseRanking` gives every loaded ranking a `label`, `loadProvidersDossier` applies it, `validateDossierRanking` rejects blank labels, the methodology check requires the label instead of the raw criterion, repair briefs carry the parsed geography, and recorded writer bodies print the label. Plan decisions D1 (validator half), D3, D4, D5, D6, D7 (`EMPTY_GEOGRAPHY` unchanged), D9 (re-records).

## 2. Acceptance criteria

1. `parseRanking(ranking)` returns the stored label trimmed when present; else `google_rating` → `"Google rating"`, `google_review_count` → `"number of Google reviews"`, any other criterion verbatim.
2. `loadProvidersDossier` accepts a label-less pre-fix dossier and a labeled one, attaches the parsed label to every geography, and rejects a stored label blank after trim as `PROVIDERS_SCHEMA_INVALID`.
3. `runReviewPageChecks` requires `body.includes(label)` inside a methodology note on `topn_list`/`comparison`; a body naming only the raw criterion fails `methodology_note_missing` and the message names the expected label; the check is case-sensitive.
4. `prepare-briefs` output (`provider_context`) and verify's `repairBrief` carry the parsed geography with its label — `repairBrief` replaces `provider_context` with `site.geography` when it spreads a prep brief.
5. `resolveBinding` still compares `dossier_ref.key` against `ranking.criterion` (unchanged).

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `DossierRanking` (~416), `validateDossierRanking` (~518), `loadProvidersDossier` (~575), `assertMethodologyNote` (~1068), `runReviewPageChecks` (~1148) whose review loop passes `ctx.geography.ranking.criterion` to `assertMethodologyNote` today.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` (~1026): inside the `if (prep !== undefined) return { ...prep }` path, replace `provider_context` with `site.geography` after the spread, the same precedence as the hub `children` refresh right below.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `EMPTY_GEOGRAPHY` (~79): no change needed since `label` is optional on `DossierRanking`.
- Re-recorded writer outputs (plain text swap of the raw key for the label, nothing else):
  - `test/fixtures/bodies/review/two-geo-topn.body.md`: `ranked by google_rating` → `ranked by Google rating`
  - `test/fixtures/bodies/review/two-geo-comparison.body.md`: `compared on google_rating` → `compared on Google rating`
  - `test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md`: `ranked by google_rating` → `ranked by Google rating`
  - `test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json`: add `"label": "Google rating"` inside `provider_context.ranking` so it matches real `buildProviders` output.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `content-weaver-contract.ts`, `verify-network.ts`, `assemble-page.ts` (comment only if it names the criterion — check line ~78 comment), the four fixture files above.

- `DossierRanking` gains `label?: string`.
- `export function parseRanking(ranking: DossierRanking): DossierRanking & { label: string }`.
- `validateDossierRanking`: when `raw.label` is present, require `typeof raw.label === "string"` and `raw.label.trim().length > 0`, else `providersInvalid(cause)`.
- `loadProvidersDossier`: after validation, map `geography.ranking` through `parseRanking` for every geography (active file); inactive files have no geographies. Return the parsed dossier.
- `runReviewPageChecks`: compute the label once via `parseRanking(ctx.geography.ranking).label` and pass it to `assertMethodologyNote` in place of `ctx.geography.ranking.criterion`. Rename the `assertMethodologyNote` parameter to `label` (the thrown message prints it).
- Shared test resource: none. Prereqs: none.

## 5. Do-not

- Do not edit test files; a red planned test is a mismatch returned to A.
- Do not edit `build-providers.ts`, the schema JSONs, `generate-sitemap.ts`, or any `operator-ranking.json` — unit 1 owns those. `generate-sitemap` is a parallel unit: the dossier `label` field is `label?: string` there.
- Do not change `assertMethodologyNote`'s matching semantics (still `body.includes(label)`, case-sensitive, `/methodology/i`).
- Do not touch `resolveBinding`'s `dossier_ref.key` comparison or `network-plan.ts`/`build-pools.ts`.
- Do not write under `issues/` and no `.env` access.
- A conflicting requirement returns as a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. `content-weaver-contract.ts`: types, `parseRanking`, validator, loader map, `runReviewPageChecks`/`assertMethodologyNote`. ~1 file.
2. `verify-network.ts`: `provider_context: site.geography` replacement in `repairBrief`. ~1 file.
3. Re-record the four fixture files above. ~4 files.
4. `bun install --frozen-lockfile --backend=copyfile`, then run section 7 commands to green.

## 7. Commands

- `akrogon run-check --name u2-contract -- bun test ./.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts`
- `akrogon run-check --name u2-assemble -- bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
- `akrogon run-check --name u2-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `akrogon run-check --name u2-prepare -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u2-review-contracts -- bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`
- `akrogon run-check --name u2-e2e -- bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
- `akrogon run-check --name u2-contract-base -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`

## 8. Done-when, evidence and report

All seven commands green on the worker worktree, output kept via the cited `check` lines. Commit one commit on the detached HEAD, e.g. `feat(criterion-label): readers carry and check the ranking label`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
