# Brief-5: prep/verify allowlist equality on real prep output (U5)

## 1. Goal

Implement plan D6c: a test on real prep output proving prep's brief allowlist equals verify's recomputed per-page allowlist for every page. Prerequisites: brief-1 (U1) and brief-2 (U2) landed — the builder exists and prep calls it at the lane HEAD this worktree was created from. Plan D6c, AC3.

## 2. Numbered acceptance criteria

1. The test reuses the existing live-plan harness (`seedRun`, `execNetworkInit`, `execProviderBuild`, `execPoolBuild`, `execNetworkPlan`, `runPrep` already in the file) to produce real prep output — no hand-written briefs stand between the producer and the assertion.
2. For every written brief under each site's `04-content/briefs/*.json` (excluding the `repairs/` subdir), the test recomputes verify's per-page allowlist — site allowlist mirrored from `prepare-briefs.ts` `siteInputs` / `verify-network.ts` `loadSite` (geography lookup by effective target city with per-site overrides; null geography → `[client.name, city, author?].sort()`; else `buildReviewProperNounAllowlist(geography, persona, suppliedFacts)`), then `buildPageProperNounAllowlist(siteList, brief.title, sitemapPage ?? {})` with the sitemap page for that slug — and asserts `deepEqual` with the brief's `proper_noun_allowlist`.
3. The test fails if prep and verify disagree: it compares the real written bytes against an independent recomputation (not the same call output passed twice), and it covers at least two sites with multiple pages each.
4. All pre-existing tests in the file pass unmodified.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`: the B2.1/B2.2 test (copy the seed→producers→prep→read-briefs flow; append the new test).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: `siteInputs` site-allowlist block + `briefJson` builder call from U2 (the mirror spec for the recomputation).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `buildReviewProperNounAllowlist` and `buildPageProperNounAllowlist` from U1 (import both; do not modify).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` only (append one test plus minimal helpers; do not modify existing tests).
- Inputs to read from the temp run root: `00-network/providers.json` (dossier + client), per-site `01-persona/persona.json`, per-site `03-ia/sitemap.json`, control `satellite-network-config.json` (effective target city per site incl. `per_site_overrides`, per-site `supplied_facts`), per-site `04-content/briefs/*.json`. Import scripts via `../scripts/content-weaver-contract`.
- Consumed output: U1 builder + U2 prep change (present at this worktree's base commit).
- No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch scripts, existing tests, or any other file: scripts are U1-U3's, the gate suite is U4's. Exception: a revised brief from B.
- Do not hand-write briefs or stub the producers: AC3 requires real prep output over the pipeline (criterion 1). Exception: a revised brief from B.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: append-only real-output test in one file; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Append the equality test per sections 2 and 4 (criteria 1-3).
2. Run the full file: all green, pre-existing tests untouched and passing (criterion 4).
3. Commit only `prepare-briefs-live-plan.test.ts`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts
AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command output and the commit ID. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
