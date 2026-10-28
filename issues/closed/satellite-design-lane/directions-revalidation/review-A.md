# Review A: directions-revalidation

Base `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`, reviewed head `0eadc20be03fd25a19a5176f93e67f901fde0c21` (4 commits + test commit `775a0979a`).

Verdict: **fix** — one blocking finding.

## Verified

- D1/D2 held: `validateHomepageDirections` is pure, collects all violations in the original check order, bare strings; CLI keeps usage/exit-2, path-prefixed refusals, `parseJson` refusals, sitemap prefetch refuses path + error. `homepage-directions.test.ts` 11/11 green (planning-era run) — the refactor preserves gate semantics.
- D3/D4 held: `emitPlanOnly` shared by absent and invalid branches; `inputs.directions_violations` + spec `violations`; `directions_path` is the old file; `verified_inputs` unchanged; `direction!`/`kinds` are guaranteed post-validation (`affectedSites` ⊆ `config.sites` at `update-cycle.ts:92-97`, so the lookup cannot return undefined); `directionsConfig` cast reads the same runtime fields the CLI's `parseJson` gives the validator — criterion-3 parity holds in production, not only under `--root`.
- C4 held both ways: invalid → zero site specs (T1); valid → `kinds` equals validated non-empty ideas (T2).
- Fixture-chain consumers stay valid: `homepage-chain/design-plan/homepage-directions.json` kinds match both seed sitemaps exactly and carry no denied tokens; `repair-regressions.test.ts` fixture is contract-valid; `run-fixture-network.ts:763` invokes the same CLI.
- Docs: `network-plan.md` declares `directions_violations` (optional, array/string) and the repair mode; `SKILL.md` use-when updated; `design-prep.ts` header updated. No `AREA.md` in diff; `docs/reference-index.md` names no changed behavior.
- `akrogon verify` green on head `0eadc20be` (report + receipt).

## Fix

**F1 — `photo-gate.test.ts` directions fixture is invalid under the new contract.**

- Source: `bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` on head — the leaf's own `test:render-satellite` member (`framework:verify:core`).
- Defect: F4 writes `00-network/homepage-directions.json` with `kinds: { home: 'kind idea <i>' }` while `buildFixtureSites` produces real producer sitemaps carrying many page kinds (site-1: about/blog_post/contact/service/service_city/thank_you…). The new validator rejects it → prep emits only `network-plan.json`, `needs_photo_gate` is empty, assertion at :177 fails.
- Evidence: `check photo-gate-directions: 1 implementation/check-photo-gate-directions-1793132137050-965178.log` (real run, `expect(needs_photo_gate).toContain('site-1')` red).
- Consequence today: a real test is red for a stale fixture input, and the photo-gate→design-prep repair flow it covers is unexercised. The leaf diff causes it.
- Repair: make the fixture directions contract-valid — generate `kinds` from each site's `03-ia/sitemap.json` page kinds (the sitemaps already exist under `ctx.artifactRoot` when the file is written at :165). `Test-Change:` trailer required.

## Nits

- N1: `emitPlanOnly(): Promise<never>` + ternary `await` narrowing is clever-but-obscure; a comment explains it at the site, acceptable.
- N2: validator's `sitemapKindsBySite.get(...) ?? new Set()` is unreachable for callers that prefetch all config sites (both do); harmless defensive default, and per the repo rules it keeps invalid files loudly invalid rather than silently accepted.
