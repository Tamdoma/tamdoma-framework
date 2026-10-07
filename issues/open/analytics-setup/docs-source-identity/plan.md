# Plan: docs-source-identity

Synthesis from brief.md + design.md (debate off). Design wins over brief on conflicts.

## Decisions

- **D1 — `connectors/context7` becomes an agent-driven two-call contract.** The bash block drops all selection logic: no first-result pick (removed :53/:213), no nearest-lower fallback (:59 + version_lte machinery), no primary-URL path (:60/:215 + the whole `NEED_PRIMARY` branch), no first-20-lines sign-in heuristic (:342). It keeps only function checks: input presence, retry-once on transport failure/429, non-2xx rejection, parseable search JSON, nonempty context body, error-object rejection. Modes:
  - `MODE=search` — anonymous GET `/api/v2/libs/search` (`libraryName`, `query`), emits trimmed per-candidate JSON lines: `{"id","title","description","versions","trustScore","state"}`. No selection happens in the script.
  - `MODE=fetch` — `LIBRARY_ID` (raw id or `id/entry`) + `QUERY` + `REQUESTED_VERSION`, optional `SUBJECT` and `REASON` env; emits the evidence block with the served label taken verbatim from the fetched id's version suffix (`served_version`), never the requested string. `CONTEXT7_API_KEY` input and the Bearer branch are deleted entirely — anonymous is unconditional (O3a).
  - The `version` input stays required: the caller resolves it or passes `unestablished`/`latest`. The agent does the web-search step, not the script: when the requested version is not established, or no candidate is judged acceptable, the caller runs WebSearch + WebFetch on versioned docs/release notes and records `final_url` + `served_version` from the result. Web fetches pass the same identity judgment; nothing exact leaves an honest label.
- **D2 — canonical evidence row.** Every caller's evidence table writes `{ subject, source_identity, final_url, requested_version, served_version, fetched_at, reason }` — plus `proof: no` marking when `served_version` differs from `requested_version` (other-release content keeps its real label; unversioned content keeps `unversioned`). Excerpts never appear in logs or deliverables.
- **D3 — lookup diagnostics row.** Rejected candidates write `{ subject, candidate, reason_rejected }` to the lookup-diagnostics section of the caller's log, never into evidence. No acceptable candidate → `DOCS_UNAVAILABLE:library/query` with cause; work continues (nonblocking docs contract).
- **D4 — dev-build-astro resolves installed astro in both lookup sites.** `environment-check.md` Step 0 (existing `installed:<pkg>` chain) and `whole-skill-default.md` Documentation Lookup read `<output_path>/node_modules/astro/package.json` `.version` → `<output_path>/package.json` spec → `ASTRO_BASELINE` only when astro is not installed. `whole-skill-default.md`'s `<ASTRO_BASELINE.astro>` literal is replaced by the resolved version.
- **D5 — caller updates to the row shape.** Replace `{library, source_id, requested_version, evidence_version, fetched_at}` log lines with the canonical row + diagnostics at: `environment-check.md:125`, `plugin-dependency-setup.md:93`, `component-build.md:148`, `dev-cf-workers-deploy/SKILL.md:238`, `dev-assemble-batch/SKILL.md:84` (Turns metadata shape only — handoff transport untouched), `fetch-docs.md` (FETCHED_DOCS block emits rows; add REJECTED_CANDIDATES block). `ga4-admin-api.md` gets one line naming the API revision reference source (v1beta at :90/:295) for the web-search path.
- **D6 — subject literals for analytics.** `arch-create-analytics-config` `docs:` entries gain `subject` fields (publisher + product + API revision); fix `literal:GA4 Admin API v1` → `literal:v1beta` to match the connector that actually calls `/v1beta/` — brief-vs-design conflict resolved toward the design's revision example; noted for review.
- **D7 — connector test rewrite.** `context7-connector.test.ts` + fixtures reworked for the two-mode contract: search-emits-candidates, pinned fetch, served-label-differs (versioned lib, no exact entry — fetch of `id/entry` keeps its real label), unversioned fetch, rate-limit retry, transport failure, error-body. Delete: nearest-version pick test, primary-url/login-heuristic tests, auth-header test. Recorded-response fixtures (search/context JSON) replay real captured shapes.
- **D8 — live proof driver `run-docs-identity-proof.ts`.** New script under `.claude/workflow/scripts/`, built on `createAcceptanceConsumer` + `launchSkillSession` (`skipPermissions: false`, sonnet-5-5/high pin) like `run-lookup-tools-proof.ts`. It seeds a `.spec` workspace and a minimal Astro project (`bun add` astro + tailwindcss at pinned versions — real install, not a stub), dispatches `Skill(dev-build-astro, handoff)` whose objective bounds the work to the Documentation Lookup step, then scans the child transcript: Context7 `curl` Bash calls with non-error results, `served_version` label checks, evidence-row fields in the worker log, `checkChildTier`. Requires committed HEAD (consumer = `git archive`) — run it after the contract + caller edits land. Report under `.temp/docs-identity-proof/<run>/`.
- **D9 — pick coverage in the live run, not a synthetic harness.** The agent's pick is model-judged (design standing note). The proof verifies: search returned a versioned candidate (`/withastro/astro` lists `astro_6.3.1` — observed live today); the fetched libraryId equals the picked id; requested ≠ served keeps the served label (install astro 5.x → pick `astro_6.3.1`, row marked `proof: no`). Known-wrong coverage comes from the `tailwindcss` docs entry — its live search returns only third-party libs (`/jamiebuilds/tailwindcss-animate`, `/rails/tailwindcss-rails`, …) so the honest outcome is reject-all → web-search step or DOCS_UNAVAILABLE; whichever occurs must land in diagnostics/log. Stays unproven: judgment across arbitrary unknown libraries.

## Read-first

1. `.claude/skills/_shared/subroutines/connectors/context7.md` — contract being rewritten
2. `.claude/hooks/tests/context7-connector.test.ts` — test shape + curl stub
3. `.claude/hooks/tests/fixtures/context7-connector/` — fixture scenarios
4. `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — preload + evidence output format
5. `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — Step 0 preload, :125 boundary lookup
6. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — :225–235 Documentation Lookup
7. `.claude/workflow/scripts/run-lookup-tools-proof.ts` + `lib/session-trace.ts` + `lib/context-acceptance-consumer.ts` — proof harness pattern
8. `docs/reference-index.md`, `learnings/LESSONS.md` — grounding (done)

## Interfaces

- Evidence row (all callers + fetch subroutine output): `{ subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof }`
- Diagnostics row: `{ subject, candidate, reason_rejected }`
- Lookup result: evidence row or `DOCS_UNAVAILABLE:<library>/<query>` (stdout) + `WARN:` cause (stderr); exit 0 always.
- `docs:` entry gains optional `subject` (literal subject summary when identity isn't derivable from an installed package).

## Checklist

### Wave 1 (independent)

| Unit | Owns | Depends on |
|------|------|-----------|
| U1 contract+tests | `_shared/subroutines/connectors/context7.md`; `.claude/hooks/tests/context7-connector.test.ts`; `.claude/hooks/tests/fixtures/context7-connector/**` | — |
| U2 callers | `arch-create-analytics-config/subroutines/api/fetch-docs.md`, `arch-create-analytics-config/SKILL.md` (docs block), `dev-build-astro/subroutines/phases/{environment-check,plugin-dependency-setup,component-build,whole-skill-default}.md`, `dev-cf-workers-deploy/SKILL.md`, `dev-assemble-batch/SKILL.md`, `_shared/subroutines/connectors/ga4-admin-api.md` | — |

U1 and U2 share no owned paths and no shared test resource; U2 authors rows against the canonical interface in D2/D3 (defined in this plan, not in code), so they can run in parallel. Coordination risk: row-field naming drift between U1's output block and U2's caller docs — U1 must implement exactly the D2 field set.

### Wave 2

| Unit | Owns | Depends on |
|------|------|-----------|
| U3 live proof | `.claude/workflow/scripts/run-docs-identity-proof.ts` (new); report under `.temp/docs-identity-proof/` | U1+U2 committed (consumer builds from `git archive HEAD`) |

Docs affected: only the files listed in U1/U2 (all are agent-facing skill docs). No human docs.

## Acceptance → proof mapping

| Done-criterion | Proof | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Subject facts + picked library + reason recorded; whole-skill-default resolves installed astro | U3: install astro@5.x in consumer project; transcript shows `MODE=search`+`MODE=fetch` Bash calls; worker log carries the evidence row with subject + reason; grep `whole-skill-default.md` shows no `ASTRO_BASELINE` literal in the lookup block | heuristics still auto-picking; baseline used despite installed astro | hours (live session) | any change to context7.md, environment-check.md, whole-skill-default.md, or proof script |
| 2. Other-release content keeps real label + not-proof marking | U3: requested 5.x vs served `astro_6.3.1` → row shows `served_version: astro_6.3.1`, `proof: no`; unversioned entries keep `unversioned` | relabeling served as requested | with U3 | same |
| 3. Unestablished version → web search, records final URL + served version | U3 tailwindcss entry: requested version is a spec (`^3.4.0`), not an exact release → agent must web-search; log records `final_url` | silent label faking | with U3 | same |
| 4. Rejected candidates → diagnostics, never evidence; DOCS_UNAVAILABLE with cause | U3 tailwindcss search (only third-party libs live) → rejected rows in diagnostics; U1 unit test for DOCS_UNAVAILABLE paths | rejected lib entering evidence | U3 + minutes | same + context7.md/test changes |
| 5. Evidence tables carry canonical row; no excerpts in deliverables/logs | grep caller files for the row field set and absence of `excerpt` in log-format blocks; U3 report inspects the worker log | stale `{source_id, evidence_version}` shape | seconds | U2 file changes |
| 6. Removed rules gone from context7.md | `grep -n` the doc for first-result / nearest-lower / first-20-lines / primary-URL remnants; U1 test asserts single bash block, no HALT | reintroduced heuristics | seconds | U1 changes |
| 7. Real anonymous Context7 search+fetch through the lookup | U3 executes it live via the child session (no stub); report records command + result | contract broken against live API shape | with U3 | same |
| 8. Versioned-library run records requested/picked/served labels | U3 asserts `/withastro/astro` versions non-empty in search JSON, fetched id's label ≠ requested recorded verbatim | label laundering | with U3 | same |
| 9. Lookup inside real skill session, `skipPermissions: false`, trusted consumer, sonnet-5-5 | `launchSkillSession` argv + `checkChildTier` on child transcript; `createAcceptanceConsumer` trust check | proof run as direct HTTP only | with U3 | same |

## Notes for review

- Design-vs-brief conflict recorded: brief says callers list "the picked Context7 library"; design adds diagnostics and the web-search step — both kept. `literal:GA4 Admin API v1` corrected to `v1beta` per the design's revision example and the connector's live endpoint.
- Open limitation: Context7 anonymous rate limits unmeasured (readiness proof limit); U3 treats 429 as DOCS_UNAVAILABLE with cause, records it in the report.
- No credentials required — Context7 anonymous, `akrogon status` showed no `Missing:` lines.
- Slow-run restart boundary: the U3 proof is the leaf's slow run; if it fails, rerun the script as-is (consumer rebuild is idempotent, whole-folder rebuild serialized by flock).
