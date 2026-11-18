# Plan: satellite-research-counts

Slot A plan.synthesis, 2026-11-17. Sources: brief.md (4 done-criteria), design.md
(signposts W1-W4, scope-and-remedy, widened V7 P14 / V10 P17 corrections, leaf
architecture). This leaf supersedes pool-smell-freeze's standing ban under
signpost W1 (operator 2026-11-17: "Remove all the unnecessary checks").

## Read-first paths

- `.claude/skills/_shared/scripts/pool-smell.ts` — `smellPoolValues`, `scanPools`, CLI.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `GROUP_MINIMUMS` (:162), `ERROR_PAGE_TOKENS`/`citationRejection` (:166-183), `assertCitationsAccepted` (:183), `checkedPageRecords` (:417), `assertPoolsSmellClean` (:702), call sites :959/:986/:1039/:1240/:1350.
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `found < opts.minProviders` halt (:420), `--min-providers` default 12 (:478).
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json` — `additionalProperties: false`, needs `choices` def.
- `.claude/workspaces/seo/satellite-network/lib/page-records.ts` — `assertValidPageRecord` smell loops (:41-45).
- `.claude/skills/_shared/scripts/site-draws.ts` — `ctx.bans` (:465, :524, :823, :1235).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `smellFailures` (:658-676), main refusal (:957-960); `forecast-content.ts` refusal (:25-40).
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — steps 3/7/8, Ban obedience, Output.
- `SKILL.md` :24/:119/:159/:163, `kit/quickref.md` :10/:38/:66, `subroutines/finalize/build-providers-file.md` :23 — `min_providers` default-12 docs.
- Tests: `_shared/scripts/pool-smell.test.ts`, `arch-discover-providers/test/build-pools.test.ts`, `test/build-providers.test.ts`, `workspaces/.../test/page-records.test.ts`, `write-satellite-content/test/prepare-briefs.test.ts` (AC4.1, :800).
- `learnings/LESSONS.md` — no lesson blocks this plan; `2026-11-12` "changed halt message sibling test" applies: grep every consumer of changed exports and run all hit test files.

## Decisions

- **D1** `smellPoolValues` keeps returning `string[]` (three external test consumers already assert on the strings); the gate adds `isBlockingSmell(reason)` — true only for `duplicate pool phrase` (exact duplicate). `formulaic pattern` and `phrase repetition above threshold` reasons stay verbatim so existing matches keep working.
- **D2** `scanPools` keeps returning all findings (blocking and evidence); `formatFailure` prints `POOL_SMELL_FAILED` for blocking findings and `POOL_SMELL_EVIDENCE` for the rest. CLI exit: 1 only when a blocking finding exists (patterns/shares print, exit 0). `POOL_SMELL_FAILED` text kept for blocking so existing fail-lines stay valid.
- **D3** `prepare-briefs.smellFailures` filters to blocking findings only (evidence already printed at research time; spamming content-prep adds no signal). `forecast-content` refusal `{kind:'pool-smell'}` unchanged — it now only ever carries blocking findings. AC4.1 fixture trips on a duplicate neighborhood value and stays green unchanged.
- **D4** `assertValidPageRecord` drops the smell loops and the `bans` param — on a single record only `formulaic pattern` can fire, which is evidence under V7. Callers updated (site-draws `SiteIdeaContext.bans` + `ctx.bans`, build-pools `checkedPageRecords`); subject/title-empty, slug-pattern, and reserved-slug checks stay (blank values + literal slug contract are protected classes). `loadPoolSmellBans` import removed from site-draws; `bans` local removed at :823.
- **D5** `assertPoolsSmellClean(files, outputDir, evidence?)` partitions: blocking findings still throw `POOL_SMELL_FAILED` (first one, as today); non-blocking findings emit `POOL_SMELL_EVIDENCE <file>: <field>: <reason>` lines through an optional `evidence` callback, `stdout` passed where in scope (:959, :986, :1240, :1350; `mergedCitations` gains the param, :1039).
- **D6** `checkedPageRecords(existing, additions, evidence?)` — the `have < min` branch becomes `POOLS_EVIDENCE group <group>: <have> <childKind> records below minimum <min>` instead of `entryError`; dangling-group check stays (a record naming a nonexistent parent group is a reference defect, not a count). `assertCitationsAccepted` partitions `citationRejection` results: `http-status-*`, `bot-check:*`, `empty-title` still throw `POOLS_SOURCE_REJECTED` (non-2xx + bot-check kept per V10; empty-title stays as blank-value protection); `error-page:*` emits `POOLS_EVIDENCE citation <url> -> error-page:<token>`. Rejected: also printing `error-page` for `access denied`/`forbidden` only when 2xx — already the case since non-2xx returns earlier.
- **D7** `build-providers.ts`: `minProviders?: number`; `found < opts.minProviders` runs only when the flag was passed (`opts.minProviders !== undefined`); parse drops the `?? 12` default, keeps positive-integer validation when present. All replay/tooling call sites pass explicit `--min-providers 8` and are untouched. Docs drop "(default 12)".
- **D8** `choices` in `pool-observations.schema.json`: optional top-level array of `choiceRecord` `{ choice: enum['keep','rewrite'], reason: string minLength 1, evidence: string minLength 1 }` (additionalProperties false). `ObservationsFile.choices?: ChoiceRecord[]`; build-pools prints `POOLS_EVIDENCE decisions recorded: <n>` so the file is observably read. Model-choice reading per standing-design: the record takes function checks only (schema acceptance, valid keys, non-blank reason); the model's keep/rewrite verdict itself takes no test — the reviewing seat reads the recorded choice on a future research run; `No paid call`.
- **D9** `search-pools-citations.md`: step 3 drops the "at least 3/2" mandate to guidance ("aim for"); step 7 names the surviving reject classes (non-2xx, bot-check, empty-title) and sends `error-page` findings to `choices`; step 8 + Ban obedience rewritten — exact duplicates still drop-or-replace (build halts), pattern/repetition hits print and may be answered with a `choices` record; step 9 output shape gains `choices`; Output section updated.

## Checklist (waves)

### Wave 1

- **U1 pool-smell split + callers.** Owns `.claude/skills/_shared/scripts/pool-smell.ts` + `pool-smell.test.ts`, `.claude/workspaces/seo/satellite-network/lib/page-records.ts` + `test/page-records.test.ts`, `.claude/skills/_shared/scripts/site-draws.ts`, `.claude/skills/write-satellite-content/scripts/{prepare-briefs,forecast-content}.ts`, `write-satellite-content/test/prepare-briefs.test.ts` (verify only; duplicate fixture already trips blocking). `acceptance.test.ts`/`network-plan.test.ts`/`appended-page-records-e2e.test.ts` consumers need no edit under the string API. Criterion 1 gate/caller half.
- **U2 provider count.** Owns `arch-discover-providers/scripts/build-providers.ts` + `test/build-providers.test.ts`, `SKILL.md`, `kit/quickref.md`, `subroutines/finalize/build-providers-file.md`, `subroutines/discovery/search-providers.md` (verify wording stays true). Criterion 2. Disjoint paths and tests from U1 — shares Wave 1.

### Wave 2

- **U3 build-pools + schema + research doc.** Owns `arch-discover-providers/scripts/build-pools.ts`, `schemas/pool-observations.schema.json`, `subroutines/discovery/search-pools-citations.md`, `test/build-pools.test.ts`. Criteria 1 (build side), 3, 4. Depends on U1's `smellPoolValues` shape.

Doc impact: `SKILL.md`, `kit/quickref.md`, `build-providers-file.md` min_providers lines; `search-pools-citations.md` smell/citation rules; pool-smell.ts + page-records.ts header comments. No human docs affected.

## Verification

| # | Criterion | Proof command | Observation | Size | Rerun |
|---|-----------|---------------|-------------|------|-------|
| 1 | top-N/repeated-key builds + hits/share printed; exact duplicate halts | `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` | updated cases: pattern/share → `POOL_SMELL_EVIDENCE` on stdout + exit 0; duplicate → `POOL_SMELL_FAILED` exit 1, zero writes. Catches regression to hard-halt or silent drop | seconds | on edits to smell files |
| 2 | no `--min-providers` → no count halt; flag above count → halts | `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` | new case: `observations-under-min.json` without flag → exit 0 + providers.json; existing `under-min_providers` case stays green | seconds | on build-providers edits |
| 3 | group < 3/2 builds + prints; error-page 2xx passes + prints; non-2xx + bot-check still reject; CAPACITY kept | `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` + `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` | `POOLS_EVIDENCE group <g>: <n> <kind> below minimum` + exit 0; `error-page:<token>` evidence line + exit 0; `http-status-*`/`bot-check:*` still `POOLS_SOURCE_REJECTED`; capacity suite 7 pass (readiness grant) | seconds | on build-pools edits |
| 4 | `choices` record: schema accepts, build reads; function checks only; choice itself unproven | `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` (choices cases) | schema accepts `{choice,reason,evidence}`, rejects blank `reason`; build prints `decisions recorded: 1` and exits 0. Unproven: the model's verdict — reviewer reads the record on the next real research run (no recording exists; no paid call granted) | seconds | on schema/build-pools edits |

Red evidence at plan (HEAD, tests-only commit 02f619a10, kept logs via run-check): `c1-smell` — `pattern and repetition findings print POOL_SMELL_EVIDENCE and exit 0` red (exit 1 not 0); `c1-c3-c4-build-pools` — 8 planned reds: `top-N slug builds…` (exit 1 `POOL_SMELL_FAILED`), `formulaic blog_post builds…`, `repeated five-word question prefix builds…`, `topic_hub group below minimum builds and prints its count` (exit 1 `POOLS_SCHEMA_INVALID`), `2xx citation with an error-page title token builds with the token printed` (exit 1 `POOLS_SOURCE_REJECTED`), `a choices record passes the schema` (exit 1 `POOLS_SCHEMA_INVALID`), `frozen formulaic value passes --check with the hit printed as evidence`; `c1-dup-recheck` — `an exact duplicate pool value still halts POOL_SMELL_FAILED` GREEN at HEAD (kept behavior); `c2-providers` — `no --min-providers flag builds an under-count geography` red (exit 1 `PROVIDER_SEARCH_INSUFFICIENT`), `under-min_providers` flag case green; `page-records` — `accepts a smell-matching slug and title as evidence-only` red (throws `formulaic`), `accepts a well-formed record` red on the dropped `bans` arg. `capacity-kept` re-run: 7 pass 0 fail (grant `PAGE_RECORD_GROUP_CAPACITY`, unchanged).

Deliberate-break evidence (temporary edits, discarded before the test commit): (a) `seen.has` duplicate branch disabled (`if (false && seen.has…)`) → `exact duplicate` test red `Expected: 1, Received: 0`; (b) `found < opts.minProviders` disabled → `under-min_providers` flag case red exit 0; (d) non-2xx + bot-check returns disabled → `cloudflare page plus 403 plus 404 halt POOLS_SOURCE_REJECTED` red (403/404 fell through to `error-page:*` reasons); (e) schema `choices: {items: {type:'object'}}` without constraints → `blank reason` case red `Expected: 1, Received: 0`; (c) the kept-print condition's violation is the red already shown — HEAD halts `POOLS_SCHEMA_INVALID` instead of printing (fail-first).

Condition trace (decision × criterion condition): "exact duplicate still halts" reachable at `smellPoolValues` duplicate branch — case (a-coverage) + temp-edit (a). "flag still halts" at `opts.minProviders !== undefined` guard — existing under-min case + temp-edit (b). "non-2xx/bot-check still reject" untouched branches — existing tests + temp-edit (d). "still halts PAGE_RECORD_GROUP_CAPACITY" — generate-sitemap untouched (design: kept), re-run grant command.

## Notes for review

- Brief vs design: no conflict. `empty-title` stays blocking (blank-value protection; not named in the audit list).
- `prepare-briefs` no longer surfaces evidence lines — evidence belongs to the research session that produced the pools (printed there by the build), not to content-prep.
- `search-providers.md` needs no edit: "at least `min_providers` providers" reads correctly when the optional input is present.
- `page-records.ts` smell removal means a `top-7-*` record title/slug passes the per-record value check; the pattern still prints as `POOL_SMELL_EVIDENCE` at the aggregate gate.

## Implementation notes

- 2026-11-17 check.repair B: require the research instructions to record both keep and rewrite decisions informed by printed counts/patterns, including thin-group decisions, as brief done-criterion 4 requires.
