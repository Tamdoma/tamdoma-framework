# Review A — docs-source-identity

Base `09f8b8047` (AKROGON_BASE); leaf diff reviewed `ba896a2fe..5f3a9d928` (leaf commits only — the branch carries other merged leaves below ba896a2fe).

## What was checked

- `context7.md` rewrite (full diff): two-mode `MODE=search`/`MODE=fetch`, agent owns identity judgment, selection machinery and auth removed. Verified bash block: input guards per mode, shared `fetch_with_retry` (transport fail or 429 → one retry, Retry-After ≤5s), search emits `.results[]` lines unselected, fetch emits the canonical evidence block with `served_version` = `LIBRARY_ID` third segment verbatim and `proof=yes` only on verbatim equality. `grep` confirms zero remnants: `first result|nearest|sign in|primary|version_lte|CONTEXT7_API_KEY|Bearer|SOURCE_URL|results[0]` → none.
- Caller docs: `fetch-docs.md` (search→judge→fetch flow, canonical row, REJECTED_CANDIDATES, subject resolution), `SKILL.md` docs block (`subject` literals, `literal:v2`/`literal:v1beta` matching the connector's `/v1beta/` endpoint), `environment-check.md`, `whole-skill-default.md` (installed-astro resolution before `ASTRO_BASELINE`), `plugin-dependency-setup.md`, `component-build.md`, `dev-cf-workers-deploy`, `dev-assemble-batch`, `ga4-admin-api.md`, `_principles.md`, `test-meta-tag-batch/SKILL.md`. All row shapes agree verbatim; no `excerpt` in any log format.
- `skill-registry.ts` `DocsEntry.subject` carry + `context-build.ts` render — 3 lines, matches existing `source_url` handling.
- `context7-connector.test.ts` — 11 tests covering both modes, label honesty (served≠requested → `proof:no`), empty results, retry, transport, error-body, non-2xx. Deleted tests all have cited sources (locked design + the trailer commit).
- `run-docs-identity-proof.ts` — driver: consumer build, project seed (real `bun add astro@5.13.0`, tailwindcss spec-only), `launchSkillSession(skipPermissions:false)`, tier = skill frontmatter pin (`claude-opus-5-5`/`medium`), call classification on `MODE=` syntax, row parsing, structural assertions.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/context7-connector.test.ts` — 11 pass, 0 fail.
- `AKROGON_BASE=09f8b8047 bun run hooks:parity` — 17 pass. `bun run contracts:verify` — ok (pre-existing warns only). `bun run hooks:typecheck` — clean. `bun run hooks:selftest` — 2226 pass, 0 fail.
- Live proof PASS at `.temp/docs-identity-proof/8f19295-20261007T171236Z/report.md`: real child session (dev-build-astro, opus-5-5/medium per its own pin), anonymous Context7 search+fetch, picked `/withastro/astro`, served `astro_6.3.1` vs installed 5.13.0 → `proof:no` with real label; tailwind `^3.4.0` → 5 rejected third-party candidates in diagnostics + WebFetch of `v3.tailwindcss.com/docs/plugins` (`served_version: v3.4.17`, `final_url` recorded).
- Two transient selftest failures (`extract-worker-reads-proof.test.ts`) traced to missing `node_modules` in the leaf worktree (broken scratch symlink → js-yaml 5.4.3 auto-resolution, ESM-only no default export). Resolved by `bun install --frozen-lockfile`; not red on base since the test file doesn't exist at `09f8b8047`. Environment issue, not diff.

## Doc-page sweep

Changed-behavior pages all updated in-diff (`context7.md`, `_principles.md`, all 7 caller docs, `test-meta-tag-batch`). No `AREA.md` changed; `docs/reference-index.md` and `README.md` don't reference the contract. Nothing stale remains: a repo grep for `source_id`/`evidence_version`/`primary-URL` in skill docs returns only unrelated kit/fixture content.

## Findings

### Nits

- **N1 — `_template/SKILL.md` docs-entry shape omits `subject`.** The commented example still shows `{library, query, version_source, source_url?}`. Deferred: `subject` is optional and only needed for literal/vendor identity; template users unaffected. Promote to Fix if a generated skill ever needs subject literals.
- **N2 — `MODE=search` on a non-array `.results` emits nothing (exit 0, no DOCS_UNAVAILABLE).** Reachable only if Context7 violates its own response shape; consequence is a silent empty result the agent sees as "no candidates" — functionally close to the intended outcome, hence deferred. A `"results"`-is-not-array fixture asserting `DOCS_UNAVAILABLE` would promote it.
- **N3 — proof driver assumes JSON-lines log format the objective pins.** A child logging only prose tables fails row checks even when the run is correct; the copied log still records what happened. Deferred: the objective's format instruction is the contract under test.
- **N4 — tailwind `DOCS_UNAVAILABLE` written as prose line, not a structured row.** Driver accepts it; the log still carries the cause. Cosmetic.

### Fixes

None. Every done-criterion has proof; the diff is clean, tests and checks green, the live run exercises the real path.

## Verdict

`nits`
