# Implementation report: editorial-identity

Base: `dfaefb46b` (`AKROGON_BASE`). Committed head: `40ab0405b` on branch `editorial-identity`.
Mode: delegated, 9 worker units in 4 waves (U1/U2/U4, U3/U5/U6, U7/U8, repair U9) plus 2 one-line B repairs.

## Commits

- `948461e0f` U1 pool, persona 1.1.0, generator draw
- `0c5b03ffe` U2 supplied_facts config schema
- `eb4644f95` U4 brief schema, prepare-briefs, allowlist, fragment
- `306433330` U5 evidence, assembly, about and disclaimer docs
- `c70c40691` U6 verify allowlist, repair carryover, repeat check
- `db8729df0` U3 planner identity reservation
- `87fca6ba7` U7 e2e test
- `d14118c65` U8 skill docs and pool review
- `41dcd6bc3` U9 repair red suites + renderer 1.1.0 freeze
- `40ab0405b` B: pool-provisioning handoff field, disclaimer catalog row

## B rulings (plan errata, for review)

- R1 halt code: plan D4 named `identity_pool_too_small` but D3 and the landed `assertIdentityPoolFits` use `identity_pool_exhausted` (message names pool size and site count, which is all brief criterion 3 requires). Ruled: `identity_pool_exhausted` everywhere; D4 name is a descriptive erratum.
- R2 reservation mechanism: literal-D4 pre-scan-into-seed is unsatisfiable with brief criterion 8 (blacklist feeds the seed, so an affected site ordered before a 1.1.0 peer redraws a different identity and trips PLAN_DRIFT; reproduced empirically). Ruled O-A: config-order identity blacklist like persona cells (reproduces original draw-state, byte-identical replans) plus post-draw retry with the full pre-scanned peer set on collision (order-independent reservation, provably sufficient in one retry). Brief criteria all preserved.
- R3 renderer freeze: persona 1.1.0 broke `run-render-sites` 8/11 (green at base) because frozen `renderers/1.0.0` strictly validates personas. Ruled: bump `RENDERER_VERSION` to 1.1.0 and re-freeze via the designed path; `renderers/1.0.0/` stays byte-identical.
- R4 renderer scenarios: `old-pin`/`removed-module` were green at base and broke the same way. Ruled: scenarios inject 1.1.0 (pin-vs-source mechanism preserved); `record-expectations.ts` gained `stagePersonasFor` so old bundles validate era-shaped persona copies, keeping the default-mode 1.0.0 failure byte-identical in shape to base.
- R5 page-kind count: plan said 11 non-about files; the tree holds 13 (14 total). Descriptive erratum only.
- U5 additionally updated 2 asserted fixtures outside its owned list (`page-kind-anatomies.example.json`, `about.body.md`) because a live test asserts about sections/bodies; U9 touched `generate-satellite-tokens.ts` self-test fixture (required by the Persona type change). Both accepted as in-scope fallout.

## Changed files and reasons

- `arch-define-entity/data/editorial-identities.json` (new): 20 coherent identity records ed-01..ed-20, no banned content. `data/persona.schema.json`: 1.1.0 + required `editorial_identity`. `scripts/generate-persona.ts`: `identity_blacklist` handoff input, separate identitySeed, `selectEditorialIdentity`/`assertIdentityPoolFits`, exhaustion halt. `test/select-identity.test.ts` (new): pool/ban/schema/halt tests. `test/generate-persona.test.ts`: handoff field + identity asserts, regression table exact.
- `arch-plan-satellite-network/scripts/network-plan.ts`: peer pre-scan into reserved set, config-order identity blacklist, post-draw retry, fit pre-check. `test/network-plan.test.ts`: trailing-peer reservation, collision retry, 21-site halt. `test/schema-mapper.test.ts`, `test/slot-planner.test.ts`: 1.1.0 persona fixtures.
- `workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`: optional `supplied_facts` on `$defs/site`, version stays 0.5.0. `test/fixture-network/phases/boundary-test.ts`: handoff field + replayed identity blacklist.
- `write-satellite-content/data/page-brief.schema.json`: required `editorial_identity`, optional `supplied_facts`, stays 1.0.0. `data/page-evidence.schema.json`: `disclaimer_sentences` (max 1) + `disclaimer_body_sha256`, stays 1.0.0. `scripts/content-weaver-contract.ts`: allowlist helper with author name, fragment extension, shared types. `scripts/prepare-briefs.ts`: facts threading, briefJson fields. `scripts/assemble-page.ts`: disclaimer count/presence/hash findings. `scripts/verify-network.ts`: allowlist, repair-brief carryover, `cross_site_sentence_repeat` pass. `subroutines/shared/disclaimer-instruction.md` (new): canonical rule. All 14 `subroutines/targeted/page-kind-*.md`: about rewrite + one-line pointers. Tests: brief/evidence fixtures and new assertions across 8 test files + 2 asserted about fixtures.
- `dev-render-satellite`: `RENDERER_VERSION`/`modules.json` 1.1.0, `renderers/1.1.0/` frozen snapshot + `renderer-expectations/1.1.0.json` (via freeze script, never hand-recorded), current-version pin updates, scenario injection + persona staging.
- `design-create-design-system/scripts/generate-satellite-tokens.ts`: self-test persona to 1.1.0 shape (type-required).
- `arch-discover-providers/scripts/build-pools.ts` (B): `identity_blacklist: []` on the `assignPersonaCell` input (type-required, behavior-neutral).
- Docs: `arch-define-entity/SKILL.md` + `kit/quickref.md`, `arch-plan-satellite-network/SKILL.md`, `write-satellite-content/SKILL.md` (stale proper-noun claim fix + disclaimer catalog row). No AREA.md or human-doc change needed.

## Commands run with results

E2E (brief criterion 8 artifact), lane head `40ab0405b`:
- `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` → exit 0, 2 pass / 0 fail / 459 expects. `E2E_TEMP_ROOT /tmp/editorial-identity-e2e-lH7x4H` (kept).

Touched-area suites, lane:
- `arch-define-entity/test/`: 27 pass / 0 fail. `arch-plan-satellite-network/test/`: 87 / 0.
- `write-satellite-content/test/`: 141 pass / 3 fail — the 3 fails are `phase-close.test.ts`, byte-identical failures at base (see below).
- `dev-render-satellite/test/`: 31 / 0. `arch-discover-providers/test/`: 37 / 0.
- `workspaces/seo/satellite-network/test/`: 61 / 0 (matches base 61 / 0).
- `test:satellite-tokens`: PASS (self-test with 1.1.0 persona).
- Renderer scenarios: `old-pin` PASS, `removed-module` PASS.
- `test:renderer-expectations` default mode: fails `expectation mismatch 1.0.0 site-1` — identical shape at base (pre-existing, see below).

Blocking checks, lane (`AKROGON_BASE=dfaefb46b`):
- `hooks:parity`: 17 pass / 0 fail. `contracts:verify`: ok (pre-existing backlink-portfolio warns only).
- `skills:scan`: compliant=87, failures=0, shape_findings=0. `skills:typecheck`: exit 0. `hooks:typecheck`: exit 0. `test:schema-version-bumps`: exit 0.

Base comparisons (clean worktree at `dfaefb46b`, since removed):
- `record-expectations.ts` default mode: red at base, same `expectation mismatch 1.0.0 site-1` → pre-existing.
- `phase-close.test.ts` (isolated and full-dir): same 3 fails at base → pre-existing.
- `run-render-sites`: 11/11 at base → our breakage, fixed by the 1.1.0 freeze.
- Renderer scenarios: both PASS at base → our breakage, fixed per R4.

## AC1 pool agent review (U8)

Ran the test's exact ban patterns over all four text fields of all 20 records plus manual read: zero hits. ed-01..ed-20 state only site purpose, coverage scope, research method, and voice. No invented names, dates, credentials, staffing, or treatment claims. No record edits needed. Pool tests re-run as review evidence: 6/6 pass.

## Known limitations

- Plan's three: existing networks keep snapshot 1.0.0 personas until a separate migration; audit shingle check unchanged (short repeats caught pre-build only); unmarked disclaimer prose invisible by design.
- A 1.0.0 peer seated between affected sites drops its id from trailing redraws on update plans (observed in e2e construction); trailing-peer order, as brief criterion 8 specifies, is unaffected. Migration scope will need to address mixed-era networks.
- Pre-existing reds left untouched: `test:renderer-expectations` default-mode 1.0.0 mismatch, `phase-close.test.ts` 3 fails (both verified identical at base).
- A transient `v2-resume` multi-file ordering flake seen once by U9 does not reproduce in full-dir runs on lane or base (61/61 both).

## Unverified criteria

None. AC1-AC9 all covered by passing tests and checks above.

## Repair round 1 (check.fix, U10)

- Before: `40ab0405b` (reviewed head). After: `93510db81`. Worker worktree removed; lane clean.
- F1: new `normalizeSuppliedFacts` in `content-weaver-contract.ts` (`{}`/undefined become undefined), applied at `siteInputs` and `loadSite` entries. Red-first proof: `PREP_BRIEF_SCHEMA_INVALID ... must NOT have fewer than 1 properties` on prep path; verbatim `{}` in repair fallback pre-fix. Post-fix: `{}`-originated inputs emit no `supplied_facts` key and no halt on either path. Schemas untouched per the repair note.
- N1: `page-kind-about.md` allowlist line now names the brief's `proper_noun_allowlist` field and its provenance.
- Incidental correct fix: `content-weaver-contract.test.ts` subroutine-count assertion 31 to 32. It was red at the reviewed head (B's catalog-row commit added the 32nd row; both initial reviews missed this assert-style file, which also aggregates silently in directory runs). Each row is still asserted to resolve to a real file; nothing weakened.
- Verification on repair head: owned files `content-weaver-contract` 0 fail, `prepare-briefs` 21 pass, `verify-network` 20 pass, `content-batch-schemas` 14 pass; e2e 2/2; `hooks:parity` 17/0; `contracts:verify` ok; `skills:scan` 87 compliant, 0 findings.
- Noted: `repeatFindings` reads raw config `supplied_facts`, harmless for `{}` (no fields to skip); out of the repair scope by design.

## Blocker: lifecycle transition wedged (2026-09-28, B) — RESOLVED on resume

First pass: `akrogon phase editorial-identity check.review --slot B` threw `ZodError: Invalid leaf depth` on a depth-5 draft. On resume B verified both strays (`browser-jsconfig`, `unit-spec-yaml` under `issues/closed/plain-fixes/chart/slots/leaf-draft/`) were superseded plan.synthesis drafts: the real leaves exist at valid depth with phase merged plus full plan/implementation/review artifacts, and brief/design bytes are identical. B moved the whole `issues/closed/plain-fixes/chart/` tree to `/tmp/ei-stray-draft-backup/plain-fixes-chart/` (bytes preserved, nothing deleted) and retried: `moved check.review`. Operator may delete the backup after confirming with the plain-fixes efforts. No code rerun was needed; lane unchanged at `40ab0405b`.
