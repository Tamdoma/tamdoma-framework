# Brief 4 (merge repair): reconcile design-prep.test.ts directions fixtures

Worktree: /home/ivan/.akrogon/worktrees/framework/directions-revalidation-u4

## 1. Goal

Rebase-integration repair (review-B merge entry): main's `SITEMAP_PAGES` fixture has five kinds (home/service/about/contact/thank_you) but `writeDirections` still emits only `{home, about}`, so the leaf's validator sends every default fixture to plan-only and 17 tests fail. Reconcile the fixture and the intentional revalidation cases without weakening the validator or the criteria.

## 2. Acceptance criteria

1. `writeDirections` derives each site's `kinds` from the same pages its `sitemap.json` gets: `Object.fromEntries(new Set((site.sitemapPages ?? SITEMAP_PAGES).map((p) => p.page_kind)) …)` — one entry per kind, value `<kind>-idea-<index>`; signature takes the `sites` record (it is called before the site loop; pass `sites` at the call site, iterate `Object.keys` per site honoring `sitemapPages`).
2. The "valid directions file" test reads the fixture-written `homepage-directions.json` back and deep-equals each spec's `direction` and `kinds` against that file's entry, and asserts `Object.keys(emitted.kinds).sort()` equals the sorted unique `page_kind`s of that site's written `03-ia/sitemap.json`. No literal idea maps remain.
3. The non-string-direction test's fixture covers all kinds except `about` (full `SITEMAP_PAGES` kinds minus `about`), so `carried` stays exactly 2 violations (direction-type + missing about idea).
4. The gate/prep parity test's fixture gives site-1 all five kinds and site-2 all except `about`, so `carried.length` stays exactly 2 (missing about idea + duplicate direction).
5. All 24 tests in the file green.

## 3. Read-first

- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — `SITEMAP_PAGES` (:20), `writeDirections` (:196), `fixtureNetwork` (:86), `describe("design-prep directions revalidation")` (:443-536).
- implement-issue skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` only. One commit whose message ends with a `Test-Change:` trailer naming the file and citing the fixture repair (directions file must carry one idea per sitemap kind; real source: `bun run framework:verify` reject of merge attempt c4c1dd33).

The "fails the gate goes back" test (:467) keeps its fixture — its missing-idea assertions stay true. Do not touch `fixtureNetwork`, `SITEMAP_PAGES`, or any product file.

## 5. Do-not

- Do not weaken the validator or any done-criterion; the fixture adapts to the contract, never the reverse.
- Do not change assertions in tests outside the revalidation describe except the valid-directions expectations in AC2.
- Do not delete or rewrite main's renderer/chrome or attempt-identity cases — they only need the valid fixture.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `writeDirections` signature + derived kinds (~AC1).
2. Rewrite the three revalidation fixture expectations (~AC2–4).
3. Run section 7 (~AC5).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — 24/24 green.

## 8. Done-when, evidence and report

Commit on the detached HEAD with the `Test-Change:` trailer. Return commit id + report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
