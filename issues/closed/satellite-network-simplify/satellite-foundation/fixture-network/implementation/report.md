# Implementation report: fixture-network (slot B)

Base: `c537b316dc603a61bf259a506c3009df3b5bb916`
Head: `15c336672` ("fixture-network: checked-in fixture network with real producers into real consumers")
Branch: `fixture-network`, worktree clean at handoff. No `issues/` paths on the branch.
Diff: 474 files, +25068/-213 (bulk: checked-in fixture tree + 80 byte-preserving slug-pool renames).

Delegation: 7 sequential workers (briefs 1, 2, 3, 4, 5, 5r, 6) plus 2 direct B edits (README D17 + step
table; plan Implementation-notes addendum and brief-5r criterion-1 amendment after the size-4 mismatch).

## Changed files and reasons

Foundation (brief 1):
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (new): owns `SiteType`,
  `PageKind`, `pageRoute`, `distRoute`, `isConfigSiteId`, `configSiteId`.
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (new): design-verbatim `PoolPaths`,
  `NameTopics`, `QuestionPool` 2.0.0, `PoolNeed`, `geoKey`, `skillPoolPaths`, `networkPoolPaths`.

Producers (brief 2):
- `arch-define-entity/scripts/generate-persona.ts`: exports `VoiceSeed`, `PersonaCell`, `personaId`,
  `assignPersonaCell`; required `pool_paths` (`POOL_PATH_MISSING`); topics from `pool_paths`.
- `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: imports producer `Persona`, reads
  `persona_id` (`INVALID_PERSONA` on rename or outside-vocabulary archetype), required `pool_paths`,
  `QuestionPool` 2.0.0 reads, exported `requiredPoolCounts`, `geoKey` import. PRNG order unchanged.
- Callers updated to pass `pool_paths`: `satellite-network/scripts/orchestrator-wrapper.ts`,
  `arch-define-entity/test/generate-persona.test.ts`,
  `arch-differentiate-satellite-anatomy/test/acceptance.test.ts`, and 10 persona fixtures reshaped to
  producer output (`persona_id`, no `id`).

Data + skill docs (brief 3):
- Deleted `archetype-route-keys.json` (zero references). 80 slug-pool `git mv` renames to the 12 owner
  keys, sha256-verified byte-identical (`budget->clinical`, `corporate->disruptor`,
  `education_first->editorial`, `emergency_ready->field_veteran`, `high_tech->local_expert`,
  `neighborhood_expert->luxury`, `no_pressure->master_practitioner`, `premium->methodical_diagnostician`,
  `technical->patient_teacher`, `traditional->pragmatic`; `eco`/`family_owned` already owner-keyed).
- `voice-seed.schema.json` rewritten to the producer `VoiceSeed` shape (`persona.schema.json` already
  agreed, deep-equal verified). hvac `qa-questions` converted to `QuestionPool` 2.0.0 (question bytes
  preserved, slug/group derived). Both arch `SKILL.md` files document required `pool_paths`; sitemap
  skill reads `persona_id`.

Consumers (brief 4):
- `test-audit-satellite-network/scripts/audit-core.ts`: `pageKindEntries`/`checkLinkPayload` (plus
  `pageKindMap`/`answerAuthorTypes`) key by route; `resolveSiteId` enforces `config.sites` membership;
  planned slugs without sitemap entries halt naming site:slug.
- `write-satellite-content/scripts/per-site-dispatch.ts`: writes `url_path`, verbatim anchor-judgment
  passthrough. `page-frontmatter.schema.json` 2.0.0 requires `_schema_version` + `url_path`.
- Fixture/test fallout: audit `run-fixtures.ts` (sitemap `url_path`, home slug), `cross-leaf-enum-inventory.json`
  (new vocabulary surface), `content-weaver-contract.test.ts` (new required fields).
- `weave-manifest.schema.json` untouched: grep proved no code validates against it; already stale at base.

Fixture + runner (briefs 5/5r, B README fix):
- `.claude/workspaces/seo/satellite-network/test/fixture-network/`: config (plumbing; site-1
  partner/Tucson/disruptor, site-2 review/Tucson/luxury, site-3 info/Albuquerque/local_expert, site-4
  qa/Albuquerque/master_practitioner), `00-network` pools/observations, per-site recorded schema, content
  (88 pages), manifests (exact D7 shape, verified body sha256), link-plans, dilutors, tokens, dist
  (incl. depth-2 `seasonal-preparation/<q>/index.html`), astro project, domain purchase, README (B: D17
  sentence once + 17-step table).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: 17 typed steps, kind/run
  enforcement, per-step schema validation, fetch/http trap, temp-root isolation, double-run determinism
  compare; exports `FixtureStep`/`Ctx`/`buildSteps`/`executeSteps`/executors/`seedRun`/`trap`.

Tests + wiring (brief 6):
- `test/fixture-network/phases/`: `contract-test.ts`, `boundary-test.ts`, `negative-suite.ts`,
  `phase-lib.ts`, wired via `phases.ts` (`runPhase()` each, also directly runnable).
- `.claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts` (new).
- `package.json`: `test:satellite-fixture-network` + `test:satellite-vocabulary-enums`, both appended to
  `framework:verify:core`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: catalogued the two new `pool_paths` object inputs
  (+2 lines at ~1523; required by `contracts:verify`).

## Vocabulary owner list (plan item 17)

- `SiteType`, `PageKind`, `pageRoute`, `distRoute`, config-`site_id` helpers:
  `satellite-vocabulary.ts` (new owner).
- `BRAND_ARCHETYPES`, `TEMPERAMENTS`, `SITE_TYPES`, `VoiceSeed`: `generate-persona.ts` (existing owner).
- Site states: `site-state.ts`. Surface/text roles: `semantic-carrier-contract.ts` (untouched).
- Page route: `pageRoute` (single function; audit + contract test use it). Site identity: config `site_id`.

## Commands run with results and artifact paths

B-owned runs on the final head (worktree `.temp/` logs are gitignored evidence, cited by path):
- `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` -> exit 0; 17/17 steps
  pass; `determinism: files_compared=334 mismatches=[]`; `CONTRACT_TEST PASS sites=4 pages=88
  negative=body-mutation:home`; `BOUNDARY_TEST PASS skill_boundary=green needs_checked=23`;
  `NEGATIVE_SUITE PASS` (all seven naming step+reason).
- `bun run hooks:parity` -> 17 pass, 0 fail. `bun run contracts:verify` -> `contracts: ok`
  (pre-existing backlink-portfolio warnings only).
- `bun run hooks:selftest` -> 1763 pass, 0 fail, 115 files.
- `bun run lint` -> 8 errors, all proven pre-existing at base (see Limitations); zero in leaf-touched lines.

Worker-owned runs folded in (logs under worktree `.temp/briefN/`, plus `.temp/fixture-network-runs/`):
- brief 1: temp import check red (module missing) -> green, deleted; parity 17/0, contracts ok.
- brief 2: temp checks (a) real persona -> sitemap 13 pages, (b) pool-free needs match counts, (c) three
  failure modes naming targets, (d) `cmp` sitemap bytes identical to pre-change; persona tests 19/0,
  sitemap acceptance passed, orchestrator-wrapper tests 20/0; red shown via `git stash`.
- brief 3: rename script `VERIFY_OK` bytes=same; voice ajv `VOICE_SEED_VALID` + bogus rejected; local_qa
  sitemap green (33 pages); acceptance passed.
- brief 4: temp site red pre-change (`planned_page_missing`) -> green incl. depth-2 pass, unknown-slug
  halt, `UNKNOWN_SITE_ID`, dispatch passthrough, schema 2.0.0 checks; `test:audit-satellite-network`
  62/62; weaver contract tests 40/40.
- brief 5/5r: runner 17/17 over two runs, determinism 0 mismatches; manifest verifier 88/88 exact D7 key
  sets with matching body hashes; export probe (`D12_VIOLATION` on flipped step); CLI output byte-identical
  before/after the export refactor (modulo timings).
- brief 6 (A11 set): `test:satellite-network-blueprint` exit 0; `test:audit-satellite-network` exit 0;
  `hooks:typecheck` exit 0; enum check `ENUM_CHECK PASS files=17 enums=67` + drifted copy fails naming
  file/enum/values; `framework:verify` green through `verify-core-rest.log` (fixture + enum at the tail)
  except pre-existing `lint` errors. B's only later change is README prose.

## Known limitations

- L1 `framework:verify` exits red at `lint`: 8 errors, each proven pre-existing at base
  (`hooks/index.ts:61`, `posttool-taskstop-skill.ts:40`, `checksum-utils.test.ts:94,97`,
  `validate-handoff-schema.test.ts:4843` present at base as :4841, shifted by our +2 catalog lines,
  `content-weaver-contract.ts:559,618,699`). Untouched files except the catalog hunk, which carries no
  error. Per the red-baseline lesson the A11 criterion reads as "no new errors in touched files": met.
- L2 `package.size` stays `5` with 4 declared sites (B ruling on the worker-5r mismatch): the production
  schema enum is `[5,10,15]` enforced by `readSatelliteConfig`, and the design forbids config-contract
  changes (plan-script owns them); a 5th site would violate plan D1. The length==size rule belongs to
  foundation-init, which the fixture never runs; grep verified no runtime reader consumes `size`.
- L3 Step granularity vs plan D2 sketch: research observations+pools replay as recorded inputs to real
  steps (not their own step); the status report runs as two real steps (`network-preapproval-status`,
  `network-status-and-drip`). The real/recorded phase split matches brief criterion 3 exactly; only step
  boundaries differ.
- L4 Audit leniencies (brief 4, in-scope): sitemap pages lacking `url_path` are skipped in
  `pageKindEntries`/`pageKindMap` (surfaced via `checkLinkPayload` when a planned slug cannot resolve);
  `pageRoute` throws plain `Error` on malformed input; recorded-output keys (`url_slugs`, shingles,
  lighthouse/contrast paths) still use bare slugs; only `runNamedCheck`/`runPerSite` enforce site
  membership.
- L5 hvac qa `slug` values collapse (all 60 questions share the first 50 chars); nothing consumes
  slug/group today (plan-script #46 work).
- L6 Tool-dependent audit checks (Lighthouse, browser, exiftool) are named not-run in the fixture report
  (plan's preserved open limitation); covered by the existing `--integration` audit path.
- L7 `weave-manifest.schema.json` remains stale and unvalidated (brief-4 grep); the D7 contract test is
  the authoritative checker. Environment note: worker 6 ran `bun install` in the worktree to execute
  biome; no lockfile or dependency changes resulted.

## Unverified criteria

- None, except L1's mechanical `framework:verify` exit code (red only on the 8 pre-existing lint errors;
  every other A11 item and both new scripts pass, verified above).

## Repair round 1 (check.fix)

- Before: `15c336672`. After: `07084708f` (8 files, +153/-50; worker brief `brief-fix1.md`).
- F1: contract test now enforces `_schema_version`, `generation.source/session_id/tool_use_id`, `links[]`,
  `anchor_judgments[]`, `placed_dilutor_urls[]` + dilutor-set cross-check, slug/kind equality, and reverse
  coverage; 12 tamper proofs green (worker log `.temp/brieffix1/tamper-proofs.log`); B re-proved
  `CONTRACT_LINK` on a links-deleted copy.
- F2: `SITE_TYPES`/`PAGE_KINDS` const arrays own the values in `satellite-vocabulary.ts`; both scripts
  import; enum-check pointers + `subset` extractor follow; B re-proved drift red (exit 1, names
  file/enum/values) and clean green (`files=17 enums=67`).
- F3 + take-alongs: `process.md` reads `persona_id`; child prints `STEP_FAIL <id>: <detail>` to stderr
  (worker injection proof); gate write declares `.spec/orchestrator/.hook-state.json`.
- B rerun at repair head: full runner exit 0 (17/17, determinism 334/0, all 3 phases PASS), parity 17/0,
  contracts ok. Strict-tsc deltas: none (6 remaining errors proven identical at base).

## Repair round 2 (merge-initiated check.fix)

- Before: `f890961dd` (rebased onto `origin/main` `275c67105`). After: `409eb0264` (1 file, 1 line;
  worker brief `brief-fix2.md`).
- Finding (review-A merge pass): upstream `test:legacy-scoped-style` failed
  `FAIL per-site-audit: legacy-scoped-style:home: no sitemap entry` — its fixture sitemap predates the
  D9 route-keyed audit contract. B reproduced, worker applied the prescribed one-hunk fix.
- B rerun at repair head: `test:legacy-scoped-style` exit 0 (10/10, incl. per-site-audit);
  `test:satellite-fixture-network` exit 0 (17/17, all 3 phases PASS). Worker also ran parity 17/0 and
  contracts ok.
