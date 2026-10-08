# Implementation report: docs-source-identity

Branch `docs-source-identity`, base `09f8b8047`, head `8f19295c1`.

## Changed files and reasons

### U1 — contract rewrite (commit 3726dde37)
- `.claude/skills/_shared/subroutines/connectors/context7.md` — agent-driven two-mode contract (`MODE=search` emits candidate lines; `MODE=fetch` emits the evidence block `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof, excerpt}`). Removed first-result pick, nearest-lower fallback, primary-URL path, first-20-lines sign-in heuristic, `CONTEXT7_API_KEY`/Bearer. Retry-once (transport/429, Retry-After ≤5s) kept.
- `.claude/hooks/tests/context7-connector.test.ts` — rewritten for the two-mode contract (11 tests).
- `.claude/hooks/tests/fixtures/context7-connector/**` — scenarios reworked: `search`, `search-empty`, `search-fail`, `fetch-pinned`, `fetch-unversioned`, `http-500`, `rate-limit`, `network-failure`, `error-body`; deleted `primary-url`, `exact-version`, `nearest-version`, `unversioned-no-source`, `error-body/login.html`.

### U2 — callers (commit a80738ac2)
- `arch-create-analytics-config/subroutines/api/fetch-docs.md` — search→judge→fetch flow, canonical evidence rows, REJECTED_CANDIDATES block, subject from `docs.subject` or resolved package+version.
- `arch-create-analytics-config/SKILL.md` — `subject` literals on `docs:` entries; `literal:GA4 Admin API v1` → `literal:v1beta` (connector hits `/v1beta/`).
- `.claude/hooks/infrastructure/skill-registry.ts` — `DocsEntry.subject?: string` carried.
- `.claude/skills/_shared/scripts/context-build.ts` — renders `subject` when present.
- `.claude/hooks/tests/skill-registry.test.ts` — fixture + assertion for `subject` (`Test-Change:` trailer on the commit).
- `dev-build-astro` subroutines (`environment-check.md`, `plugin-dependency-setup.md`, `component-build.md`, `whole-skill-default.md`), `dev-cf-workers-deploy/SKILL.md`, `dev-assemble-batch/SKILL.md`, `_shared/subroutines/connectors/ga4-admin-api.md` — canonical row + diagnostics; `whole-skill-default` resolves installed astro before `ASTRO_BASELINE`.

### Lane cleanup (commit 78ed536cc)
- `_shared/subroutines/connectors/_principles.md`, `test-meta-tag-batch/SKILL.md` — stale old-shape references updated.

### U3 — live proof driver (commits 5c8ac4ca8, 25d26dbbd, fb8f60422, c655e7277, 8f19295c1)
- `.claude/workflow/scripts/run-docs-identity-proof.ts` — consumer rebuild + `Skill(dev-build-astro, data-extraction-prep)` at `skipPermissions:false`, child at the skill's own pin (`claude-opus-5-5`/`medium`); asserts dispatch, non-error search+fetch Bash calls, evidence row fields, label honesty, diagnostics, no third-party ids.
- In-flight fixes: `route: default` → `data-extraction-prep` (PARALLEL_EXECUTION_MANDATE blocks `whole-skill-default` for `parallel_mode: internal`); added `workspace` input + covering `deliverable_dir`; stub `component_map` (route's required path input); call classification on `MODE=` env syntax; `LIBRARY_ID` from command input; tier expected from SKILL.md frontmatter.

## Commands run and results

- `bun test --isolate ./.claude/hooks/tests/context7-connector.test.ts` — 11 pass, 0 fail.
- `AKROGON_BASE=09f8b8047 bun run hooks:parity` — 17 pass, 0 fail (after every pick).
- `bun run contracts:verify` — `contracts: ok` (pre-existing warns in test-audit-backlink-portfolio, unrelated).
- `bun run hooks:typecheck` — clean.
- `AKROGON_BASE=09f8b8047 bun run hooks:selftest` — 2226 pass, 0 fail (118s). Two transient failures (`extract-worker-reads-proof.test.ts`) traced to the leaf worktree missing `node_modules`: the test symlinks `repoRoot/node_modules` into a scratch source, and a broken symlink made the spawned driver auto-resolve `js-yaml@5.4.3` (ESM-only, no default export). Fixed by `bun install --frozen-lockfile` in the lane; both pass after.
- `bun .claude/workflow/scripts/run-docs-identity-proof.ts` — **PASS** (slow, ~90s including consumer rebuild + real skill session). Report: `.temp/docs-identity-proof/8f19295-20261007T171236Z/report.md` (parent + child transcripts, handoff, worker log copied beside it).

## Criterion → evidence

1. **Subject facts + picked + reason; installed-astro resolution** — PASS. `requested_version=5.13.0` (installed, not baseline); picked `/withastro/astro`, `reason` recorded; whole-skill-default.md resolves installed→spec→baseline.
2. **Other-release keeps real label, marked not-proof** — PASS. Served `astro_6.3.1` for requested `5.13.0`, row `proof: no`; unversioned content keeps `unversioned`.
3. **Unestablished version → web search, final URL + served version** — PASS (rerun 2026-10-07 at head `2d10e77`): WebSearch `tailwindcss v3 docs plugins registering plugins` ran before WebFetch `v3.tailwindcss.com/docs/plugins`; `served_version: v3.4.17`, `final_url` recorded. Original run is superseded — the check now requires the WebSearch attempt (`c3-websearch-attempt`), which the fetch-only first run could not satisfy. Report: `.temp/docs-identity-proof/2d10e77-20261007T173620Z/report.md`.
4. **Rejected candidates → diagnostics, never evidence; DOCS_UNAVAILABLE w/ cause** — PASS. 4 astro + 5 tailwind rejected candidates in `## Lookup Diagnostics`; no third-party id in evidence.
5. **Evidence rows canonical, no excerpts in logs/deliverables** — PASS. `grep` for `source_id`/`evidence_version` in skill docs: only unrelated `source_id` fields in test-audit-backlink-portfolio kit; `excerpt` never in caller log formats.
6. **Removed rules gone** — PASS. `context7.md` grep for `first result|nearest|sign in|primary|version_lte|CONTEXT7_API_KEY|Bearer|SOURCE_URL|results[0]`: 0 matches.
7. **Real anonymous Context7 search + fetch through the lookup** — PASS (child Bash calls, live API, non-error results).
8. **Versioned-library run records requested/picked/served labels** — PASS (`/withastro/astro` versions `["astro_6.3.1"]`; requested 5.13.0, picked+served `astro_6.3.1`).
9. **Lookup inside real skill session, skipPermissions:false, trusted consumer, effort-writing child model** — PASS (`launchSkillSession`, `checkChildTier` pass at the skill's declared `claude-opus-5-5`/`medium`).

## Post-review repairs (check.repair by B, check.fix proofs by A)

- **F1 (web-search step must run WebSearch):** contract and objective now require WebSearch then WebFetch of acceptable results; evaluator adds `c3-websearch-attempt` and the combined criterion cannot pass on fetch alone. Regression test `docs-identity-proof.test.ts` replays the recorded fetch-only transcript and fails it. Live rerun PASS above.
- **F2 (analytics preload loses accepted web evidence / requires a Context7 id):** `fetch-docs.md` repaired — search-unavailable enters the web branch, accepted web content is appended to `fetched_docs` and finishes the entry, Context7 fetch only runs for an accepted candidate. Live proof: `run-analytics-docs-proof.ts` PASS at `.temp/analytics-docs-proof/42b489a-20261007T180024Z/report.md` — real `arch-create-analytics-config` session (sonnet-5-5/high, its own pin), both declared lookups rejected every Context7 candidate (ga4 → Laravel/React wrappers, Measurement Protocol, tutorials; gtm → LinkedIn `gtm-api` collisions), WebSearch→WebFetch produced accepted publisher rows (`v1beta.properties.dataStreams`, `v2.accounts.containers.workspaces.tags`) with `proof: yes`, and no `MODE=fetch` call ran for an unaccepted id.

## Known limitations

- The agent pick is model-judged; proven on one known-right (`/withastro/astro`) and known-wrong (third-party tailwind) sets, not universally.
- `context7.md` search emits `DOCS_UNAVAILABLE` with a generic cause when `.results` parses to a non-array; not exercised.
- Anonymous Context7 rate limits unmeasured (readiness-proof limit, unchanged).
- `run-docs-identity-proof.ts` is 582 lines vs the ~450 advisory — report surface + parsers.
- `tailwindcss ^3.4.0` produced a `DOCS_UNAVAILABLE` prose line in the log section (not a JSON unavailable row) before the web fetch succeeded; parser accepts it.
- `.temp/` proof artifacts (run logs, reports, consumer) are untracked scratch, left in the worktree — gitignored paths.
