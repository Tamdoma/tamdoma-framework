# Plan: identity-topic-rewrite

Debate is off (`debate: "no"`, state.yaml); direct synthesis from `brief.md` +
`design.md` + live surfaces. Live surfaces verified at worktree HEAD. No env
values declared; `akrogon status` printed no `Missing:` lines.

## Decisions

- D1 (from locked design, identity-fit 1a): rewrite `site_reason`,
  `topic_focus` and `research_method` in all 20 records of
  `.claude/skills/arch-define-entity/data/editorial-identities.json` at topic
  level, as reader questions plus evidence habits that hold for plumbing, a
  medical spa and family law. `voice` is not judged by criterion 1 and is
  already niche-neutral; leave it unchanged to keep the diff minimal. Keep
  `identity_id` values, record order, `_schema_version`, count 20, and every
  field's `minLength`/`pattern` obligations under `persona.schema.json`.
- D2 (locked design): the criterion-1 judgment is a thinking-review verdict,
  not a banned-word test. The existing `pool_content_ban_uc2` test is a
  different constraint (style bans) and stays; rewritten text must not
  introduce digits or the credential/treatment/staffing/date head-count words
  it bans. No word in the medical-spa/family-law vocabulary needed for niche
  fit (`clinic`, `patient`, `treat`, `staff`) may be used anyway — records
  must stay niche-neutral — so the ban does not bind the rewrite.
- D3 (design, "other chart decisions"): no consumer matches on old wording.
  Verified live: `prepare-briefs.ts:852` copies `persona.editorial_identity`
  verbatim into `briefJson`; `verify-network.ts:335,1043,1066,1084` copies it
  into repair briefs; `generate-satellite-tokens.ts` never reads the field
  outside its own self-test fixture. `generate-persona.ts` selects on
  `identity_id` and validated blacklist membership only.
- D4 (design): existing tests that assert or seed old record text are stale
  fixtures. One found: `select-identity.test.ts` `validPersona` pins ed-03's
  old strings as schema input (assertions are shape-only, so it stays green
  but misleading); refresh it to a neutral record shape in the same commit as
  the rewrite. All other fixtures (`prepare-briefs.test.ts`,
  `verify-network.test.ts`, `finalize-network.test.ts` `IDENTITY`,
  `assemble-page.test.ts`, `content-batch-schemas.test.ts`,
  `schema-mapper.test.ts`, `slot-planner.test.ts`,
  `readable-outbound-links` briefs, `client-voice-spine.test.ts` ed-07) carry
  their own text, unrelated to the pool, and stay.
- D5: criterion 2 pins selection at the real selection boundary:
  `selectEditorialIdentity` plus one `generatePersona` draw. Expected ids
  computed on the base-commit pool: `identity-seed` + `[]` -> `ed-16`;
  `identity-seed` + `[ed-01,ed-02,ed-03]` -> `ed-14`; `generatePersona` with
  baseHandoff inputs, niche `medical spa`, seed `medspa-seed` -> `ed-13`.
  The same test pins record count 20 and the `ed-01`..`ed-20` id sequence.
  Record count/schema are already proved by `pool_file_shape_uc1` and
  `persona_schema_1_1_0_roundtrip_uc3` in the same file.
- D6: criterion 3 runs the real `generatePersona` (skill-pool paths, niche
  `medical spa`, site_type `partner_business`) into a fixture site, then the
  real `prepareBriefsMain`; every emitted brief's `editorial_identity` must
  `toEqual` the live pool record the persona drew. Green at base — the copy
  path is already correct; the test is the regression guard, not the bug
  repro. The red-first record for this leaf is the criterion-1 base-pool
  judgment recorded in the implementation report.
- D7 (design, "Open for the plan"): no `checks` command proves criterion 1;
  the brief names no `merge_checks`, so the plan adds none. Criterion 1's
  observation is the recorded reviewer judgment (base-pool failures named,
  new-pool verdict) in `implementation/report.md`.
- D8: docs — `.claude/skills/arch-define-entity/kit/quickref.md` describes
  the pool by shape (20 records, `ed-NN` ids, seed formula), not record
  wording; no agent or human doc asserts record text. No doc edit needed.

## Read-first

1. `.claude/skills/arch-define-entity/data/editorial-identities.json` — the
   20 records to rewrite.
2. `.claude/skills/arch-define-entity/scripts/generate-persona.ts` —
   `selectEditorialIdentity`/`assertIdentityPoolFits`/`generatePersona`
   boundaries (~:418-490).
3. `.claude/skills/arch-define-entity/data/persona.schema.json` —
   `editorial_identity` shape and `minLength` bounds (:149-190).
4. `.claude/skills/arch-define-entity/test/select-identity.test.ts` —
   existing pool-shape, banned-pattern and selection tests; pinned-test home.
5. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` —
   `briefJson` verbatim copy (:852) and `EditorialIdentity` surface.
6. `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` —
   fixture harness (`makeRepo`/`writeSite`/`writePools`/`runPrep`).
7. `.claude/skills/write-satellite-content/scripts/verify-network.ts` —
   repair-brief identity consumers (:335, :1043-1090).
8. `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` —
   `skillPoolPaths` for the criterion-3 med-spa generation.
9. `learnings/LESSONS.md` — leaf-artifacts, `bun test ./` prefix,
   leaf-worktree `bun install` lessons already applied.

## Interfaces

- `EditorialIdentity` (generate-persona.ts:35-40): `{ identity_id, site_reason, topic_focus, research_method, voice }` — unchanged field set; only three field values change.
- `selectEditorialIdentity(records, blacklist, seed) -> EditorialIdentity` — selection reads only `identity_id`; text changes cannot alter picks.
- `generatePersona(handoff)` — `inputs.pool_paths` needs `name_pool_dir` (real shared dir) and `name_topics.kind`; niche-keyed qa/slug/page-record paths are string-validated, never read.
- `prepareBriefsMain([networkId])` via `runMain` — briefs carry `persona.editorial_identity` verbatim per site.

## Work units

### Wave 1

- U1 — planned tests. Owns: `.claude/skills/arch-define-entity/test/select-identity.test.ts` (new `selection_ids_pinned_across_rewrite` case), `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (new med-spa verbatim case + two imports). Verify: `akrogon run-check --name 'criterion2-select-identity' -- bun test --timeout=30000 ./.claude/skills/arch-define-entity/test/select-identity.test.ts` (0, recorded) and `akrogon run-check --name 'criterion3-brief-verbatim' -- bun test --timeout=30000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (0, recorded; guard tests pass green at base by design). Committed before product data per the leaf rule; each case-in-existing-file commit carries the `Test-Change` trailer.

### Wave 2

- U2 — record rewrite + stale fixture refresh. Owns: `.claude/skills/arch-define-entity/data/editorial-identities.json` (three text fields x 20 records), `.claude/skills/arch-define-entity/test/select-identity.test.ts` (`validPersona` fixture text refresh only). Depends on U1 landing first (guard tests must exist before the data changes). Shared resource: none. Verify: the two wave-1 commands re-run green plus `bun run framework:verify:cheap` (schema/lint shape); the criterion-1 judgment is recorded in `implementation/report.md`.

Serial order stands: every wave holds one unit, so this run is serial-solo under implement-issue's rule.

## Acceptance -> proof map

| Criterion | Proof command / observation | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| C1 every record usable in all three niches, distinct purposes, base-pool failures named | Reviewer judgment over the JSON diff + the record text, recorded in `implementation/report.md` (base-commit failing records named, new-pool verdict vs plumbing/medical spa/family law). Mechanism: `check.review` reads the diff and the report. | trade-frame wording surviving the rewrite; two records converging to one reader purpose | minutes | any edit to `editorial-identities.json` |
| C2 same ids, count, schema | `akrogon run-check --name 'criterion2-select-identity' -- bun test --timeout=30000 ./.claude/skills/arch-define-entity/test/select-identity.test.ts` — `selection_ids_pinned_across_rewrite` pins ed-16/ed-14/ed-13 draws + count + id sequence; `pool_file_shape_uc1` pins 20 records, `_schema_version`, nonblank fields; `persona_schema_1_1_0_roundtrip_uc3` pins schema acceptance | selection drift from a rewrite that reordered records or touched ids; schema/count drift | seconds | any edit under `arch-define-entity/` |
| C3 med-spa record verbatim into a content-prep brief | `akrogon run-check --name 'criterion3-brief-verbatim' -- bun test --timeout=30000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — real `generatePersona` (niche `medical spa`) + real `prepareBriefsMain`; every brief's `editorial_identity` `toEqual`s the live pool record | copy-path breakage, stale fixture identity leaking in place of the live record, brief-schema rejection of the rewritten record | seconds | any edit under `write-satellite-content/` or `arch-define-entity/` |

Restart boundaries: both proof commands are atomic single-file test runs; the judgment record is one report section, rewritten as a whole on rerun.

## Notes for review

- Criterion 1's proof is judgment plus a recorded verdict, per the locked
  design (a banned-word fixture cannot judge fit; C's standing dissent was
  not taken). The base-commit pool verdict is the red-first evidence for the
  bug and is recorded in `implementation/report.md`, naming the records that
  fail.
- `voice` is deliberately untouched: criterion 1 names only the three topic
  fields, and every `voice` value is already niche-neutral.
- `select-identity.test.ts` `validPersona` carries ed-03's old strings as
  schema input; refreshed for honesty even though no assertion reads them.
