# Brief 5 (merge repair): reconcile chrome-gate.test.ts runDesignPrep fixture

Worktree: /home/ivan/.akrogon/worktrees/framework/directions-revalidation-u5

## 1. Goal

Rebase-integration repair (review-B merge entry): `runDesignPrep` at `.claude/skills/write-satellite-content/test/chrome-gate.test.ts:177` writes `homepage-directions.json` with `kinds: {}` while the fixture sitemap carries real page kinds; the leaf's validator correctly emits plan-only, so no `renderer-upgrade.json` exists and the below-floor upgrade test fails ENOENT.

## 2. Acceptance criteria

1. `runDesignPrep` writes each site's `kinds` derived from the sitemap `design-prep` will actually read: read `<repo.artifact>/<siteId>/03-ia/sitemap.json` (already written by the caller's earlier `writeSitemap`), take the unique `page_kind`s, map each to a distinct non-empty idea. Use `direction: \`direction-${site_id}\`` and ideas `\`<kind>-idea-${site_id}\`` — the validator refuses duplicated directions and per-kind duplicated ideas across sites, so derive both per-site even though today's caller passes one site.
2. The rest of `runDesignPrep` and every assertion in the file stay byte-identical.
3. `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` fully green (17 tests).

## 3. Read-first

- `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — `writeSitemap` (:112), `runDesignPrep` (:177), the failing case (:383).
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — validator rules (kinds set-exact, distinct directions, distinct per-kind ideas).
- implement-issue skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` only. One commit whose message ends with a `Test-Change:` trailer naming the file and citing the fixture repair (directions kinds must cover the sitemap; real source: `bun run framework:verify` reject of merge attempt c4c1dd33, ENOENT at :385).

## 5. Do-not

- Do not touch `design-prep.ts`, the validator, or `FIXTURE_SITEMAP` — the fixture adapts to the contract.
- Do not change any assertion; the test's expectations are the proof.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `runDesignPrep` directions write (~AC1).
2. Run section 7 (~AC3).

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — all green.

## 8. Done-when, evidence and report

Commit on the detached HEAD with the `Test-Change:` trailer. Return commit id + report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
