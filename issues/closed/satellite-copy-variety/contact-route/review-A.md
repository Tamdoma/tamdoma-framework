# Review A — contact-route

Base `142f61e9e`, reviewed head `eb6a5ec` (tip after the two trailer-only citation commits; last product commit `c8b03f5f8`). Blind initial review; no peer contact.

## Verification evidence

- `check c1-final: 0` — contact-page-e2e 'five-site network' green (475 expects).
- `check c2-final: 0` — build-pools.test.ts 32 pass.
- `check c3-final: 0` — site-draws-preview 'missing contact pool' green.
- `check c4-final: 0` — network-plan 'keeps a recorded pooled contact slug and title' green.
- `check changed-tests: 0` — 100 pass across the four touched test files.
- `check fixture-network3: 0` — `bun run test:satellite-fixture-network` fully green (contract-test 4 sites/75 pages, boundary, negative suite, pools, rendered pairs, chain negative).
- `akrogon verify` → `verify cheap: 0`, receipt `implementation/check-cheap-1793037251433-310402.log`.

## Judgment

The diff implements D1–D10 as written:

- `generate-sitemap.ts`: `input.contact_slug ?? 'contact'`; `needsFromCounts` skips contact for the slug need; contact never reads a slug pool (`slugs` resolves `[]`). `expectedByKind` derives from `needsFromCounts`, so the internal count check stays consistent — verified by green suite.
- `site-draws.ts`: pool machinery deleted; one hoisted `recordedSitemap` read (snapshot tree_root → artifact_root fallback) feeds both `contact_slug` and `snapshotSlugs`. The `snapshot` field on `SiteDrawResult` still carries through to `network-plan`'s `snapTitles`, which is how the recorded title 'Parking' survives (C4 green).
- `network-plan.ts`: `CONTACT_POOL_*` halts, `contactPoolSlugs`, `PeerPlanState.contactSlugs` removed; `CONTACT_PAIRS_EXHAUSTED`/`contactPairs` kept per brief exclusion.
- `build-pools.ts`: `buildFiles` skips `page_kind === 'contact'` before validation (D5's skip-not-reject); `expectedFiles` contact arm removed in `2dc33724f` — correctly, since `needsFromCounts` can no longer emit it.
- `search-pools-citations.md`: `contact` added to the non-collected list; the plan's described citation line never existed (verified: `git log -S` would show none; current text is the step-3 list).
- Docs: SKILL.md lines updated; `slug-pools/contact` now appears only in test files, fixtures (intentionally retained inputs) and `pilot-trials/snapshot/manifest.json` (a staged fixture listing, inputs).
- Fixtures: all four old slugs gone from `sites/`; baseline regenerated; manifest hashes recomputed for body-changed pages (`contract-test` drove the two rehash commits — the recorded CONTRACT_ANCHOR_HASH failures were the correct catch).
- Tests: every changed assertion cites the leaf's done-criteria; the `17→16` `--check` count correction cites real output; old-slug pool assertions deleted because the behavior they guarded (pool halts) is the removed feature, and the same defect is still caught by the new no-halt asserts plus criterion coverage.

No documented behavior was left stale: `reference-index.md` has no contact entries; `satellite-network` workspace README/runbook carry none; `AREA.md` under the workspace does not exist.

## Findings

### N1 (Nit) — recorded-sitemap load failure now surfaces under a generic failure code

`site-draws.ts` ~line 750: `loadSitemap(recordedSitemapPath)` sits inside the `generateSitemap` try, so a malformed deployed snapshot sitemap fails the site as `DRAW_FAILED`/`EMIT_RESOLUTION_FAILED` instead of an artifact-specific code. Reproduction needs a corrupted snapshot sitemap — a real deployment source is possible but no consumer distinguishes the code today, and the message still names the path. Promotion evidence: a caller or operator path that branches on the failure code, or a real corrupted snapshot observed.

## Verdict

ready
