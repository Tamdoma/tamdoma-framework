# Review A: editorial-identity

Base: `dfaefb46b` (AKROGON_BASE). Reviewed head: `40ab0405b` on `editorial-identity`. Debate: no, so no positions/rebuttals to weigh; judged against plan decisions, AC1-AC9, and the ordered checklist. No AREA.md files in the diff; index pointer (`docs/reference-index.md`) unaffected per plan.

## Verification evidence

- `AKROGON_BASE=dfaefb46b bun run hooks:parity` → 17 pass / 0 fail (rerun by A).
- `bun run contracts:verify` → ok; only pre-existing test-audit-backlink-portfolio output warnings.
- `bun run skills:typecheck` → exit 0.
- `bun test ./.claude/skills/arch-define-entity/test/select-identity.test.ts ./.claude/skills/arch-define-entity/test/generate-persona.test.ts` → 25 / 0.
- `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` → 2 pass / 0 fail / 459 expects; `E2E_TEMP_ROOT /tmp/editorial-identity-e2e-eeit1g`. E2E covers distinct ids, trailing 1.1.0 peer reservation, byte-identical peers and rerun, brief identity + author name, planted "One person." About repeat incl. affected-to-peer group with no peer writes, repeated marked disclaimer on non-About pages, and the 21-site pool halt naming both counts.
- Pool: 20 records `ed-01..ed-20`, unique, all four text fields nonblank; A's own ban-pattern scan (names, credentials, dates, headcount, staffing, treatment) found zero hits on top of the test's pattern table.
- Docs: all 14 `targeted/page-kind-*.md` carry the `shared/disclaimer-instruction.md` pointer; anatomy fixture and `about.body.md` fixture updated to the new section names; SKILL.md/quickref updates match the changed surfaces.
- Schema defect reproduction: Ajv2020 on `cfg.$defs.supplied_facts` validates `{}` → `true`; the same object against `page-brief.schema.json` `properties.supplied_facts` → `false` (`minProperties`).

## B rulings (report section) judged

- R1 `identity_pool_exhausted` everywhere: descriptive erratum, AC3 only requires the message name pool size and site count. Accepted.
- R2 config-order identity blacklist + post-draw retry vs literal D4 pre-scan-into-seed: the literal mechanism is unsatisfiable (blacklist feeds the seed, so a site ordered before a 1.1.0 peer would redraw and trip PLAN_DRIFT). The implemented mechanism preserves every AC: order-independent reservation (retry covers trailing peers), byte-identical reruns (same ordered blacklist state as the original draw), peers never written. Accepted; the e2e and unit tests prove the collision path.
- R3/R4 renderer 1.1.0 freeze and scenario injection: required fallout of the Persona type change; report verified green-at-base/red-at-head and repaired via the designed freeze path. Accepted.

## Findings

### F1 (Fix) — `supplied_facts: {}` is legal config but halts brief preparation

Done criterion: AC4 / brief criterion 4 ("`supplied_facts` is optional per site ... empty fields infer nothing") and D5 (all fields optional, no `minProperties` in the plan interface).

Concrete defect, reproduced: config schema `$defs/supplied_facts` accepts `{ supplied_facts: {} }` (all three fields optional, no `minProperties`). `prepare-briefs.ts` threads the object verbatim (`siteGeos` → `siteInputs` → `briefJson` spread), so the brief carries `supplied_facts: {}`, which `page-brief.schema.json` rejects on `minProperties: 1`, and `briefJson` halts `BRIEF_SCHEMA_INVALID` for every brief of that site. One legal config line turns into a hard stop at prep time. `verify-network.ts` `repairBrief` emits the same `{}` verbatim into repair briefs (not schema-validated at write, but any downstream consumer validating against the brief schema breaks identically).

Direction, not prescription: the two schemas must agree on `{}` — either drop empty objects during threading in both emit paths, or add `minProperties: 1` to the config `$defs/supplied_facts` so the invalid input is rejected at the config boundary.

### N1 (Nit) — stale allowlist provenance in `page-kind-about.md`

`proper_noun_allowlist[]` is still described as "from `persona_path`" while the code and the revised `write-satellite-content/SKILL.md` paragraph say the allowlist is built from dossier geography + `supplied_facts.author_name` + persona. One-line doc correction.

## Verdict: fix

One Fix (F1), one Nit (N1). R2/R3/R4 deviations judged as preserved-criteria errata, not defects.

---

## Re-check after check.fix (repair head `93510db81`, diff 40ab0405b..93510db81)

F1 confirmed fixed: `normalizeSuppliedFacts` in `content-weaver-contract.ts` maps `undefined` and `{}` to absent; both entry points normalize (`prepare-briefs.ts` `siteInputs`, `verify-network.ts` `loadSite`), so prep briefs and both repair-brief fallback paths omit `supplied_facts` rather than emitting `{}`. Populated objects pass through by identity. New tests cover the normalization helper, the `{}` prep path (no halt, no `supplied_facts` key in any brief), and the `{}` repair-fallback path. N1 confirmed fixed: the about doc's allowlist line now names the brief field and its three build sources.

No defect introduced by the repair: `repeatFindings` normalization still skips empty values, and a `{}` config contributes nothing there, matching the skip-semantics.

Rerun evidence on `93510db81`: `bun test` on prepare-briefs + verify-network + content-weaver-contract → 41 pass / 0 fail; e2e → 2 pass / 459 expects (`E2E_TEMP_ROOT /tmp/editorial-identity-e2e-mnCk0t`); `hooks:parity` exit 0; `contracts:verify` ok (pre-existing warns only).

Re-check verdict: ready.

---

## Merge (slot A)

Rebase target: `origin/main` = `3a947aa30` (pushed past `ead88a177` mid-merge; rebased onto it, one doc conflict in `arch-plan-satellite-network/SKILL.md` resolved keeping upstream collision text + our identity sentences). Prior reviewed head: `40ab0405b` (repair head `93510db81`). Resolved head: `eb6171d5a`. New `AKROGON_BASE`: `3a947aa30becf2a3e9b1890527196de9173c1dee`.

`git range-diff dfaefb46b..40ab0405b ead88a177..ea121f0df`: all 11 commits re-applied (10 same-patch, the rest differing only where conflicts were resolved); no dropped or duplicated patches.

Conflicts resolved keeping both true sides:
- `page-brief.schema.json`: upstream `planned_topn_slug` (optional, not in `required`) + our `editorial_identity` (required) and `supplied_facts`.
- `prepare-briefs.ts` `briefJson`: upstream `planned_topn_slug: inputs.plannedTopnSlug` + our `editorial_identity`/`supplied_facts` spread.
- `content-weaver-contract.test.ts`: upstream deleted the assembly helpers and dry-run test; our `buildReviewProperNounAllowlist` import kept, helpers dropped (their staged-brief `editorial_identity` line was moot once the helpers are gone); catalog count resolved to 22 (upstream's 21 + our `shared/disclaimer-instruction` row).
- 5 `page-kind-*.md` files: upstream replaced `[[DILUTOR_PLACEHOLDER_*]]` mechanics with direct `[worded anchor](url)` links; our `Disclaimer rule` pointer lines appended.
- `verify-network.ts` `ITEM_KIND`: upstream's new link/binding item codes kept + our `cross_site_sentence_repeat: 'paragraphs'`.
- `verify-network.test.ts`: both test sets kept — upstream's outbound-link/claim-binding/QK-O1 tests plus our repeat-check and author-name tests.
- `network-plan.ts`: upstream `peerRecordIds`/`drawnRecordIds` pre-scan kept + our `identityBlacklist`.
- `write-satellite-content/SKILL.md`: upstream removed the prep/validation/finalize route rows and dropped `output_dir` from the startup line; our proper-noun paragraph and single `shared/disclaimer-instruction` row kept.
- `review-page-contracts.test.ts`: upstream removed `stageAssembly`; our only changes were inside it, so upstream's version stands whole.
- `dev-render-satellite` 5 files: upstream froze `1.0.1`; our `1.1.0` kept as current — `renderers/1.1.0/render.js` is byte-identical to `1.0.1` and only the bundled persona schema const differs (1.0.1 validates 1.0.0 personas, 1.1.0 validates 1.1.0); upstream's `renderers/1.0.1/` freeze kept alongside.

Post-rebase repairs (both in `7d10b8c74`):
- `editorial-identity-e2e.fixtures.ts`: upstream's D10 page-record exclusion made the e2e's byte-identity check unreachable — record-backed peers (4/5) were cloned `info_or_blog` sites whose frozen record ids are now excluded from every affected redraw, so site-3's redraw legitimately differed. Peers switched to `local_qa` (record-free); the shared `pool-observations.json` ships only 25 page-records against a 48-record need, so each group is cloned 3x with a unique alpha lead word (record_id is the slug; the smell gate keys titles on the first 5 non-numeric tokens, so numeric suffixes collide).
- `readable-outbound-links` briefs: upstream's fixture briefs lacked `editorial_identity`, now required by `page-brief.schema.json`; `ed-01`/`ed-02` blocks added.
- `network-plan.test.ts` `writeProviders`: upstream `providers.schema.json` now requires `google_business_profile`; `null` added (folded into `489bc3b72`).

Checks run on `eb6171d5a` with `AKROGON_BASE=3a947aa30`:
- `hooks:parity` 17 pass; `contracts:verify` ok (pre-existing warns only); `hooks:selftest` 1885 pass; `skills:typecheck` clean.
- `arch-plan-satellite-network` per-file pass except 3 `appended-page-records-e2e` fails, identical on `3a947aa30` (upstream fixture debt: `citations` missing `probe` — verified in a clean clone); `arch-define-entity` 27/0 incl. e2e 2 pass / 477 expects; `write-satellite-content` all AC5/e2e pass — only 3 `phase-close` fails remain, identical on `3a947aa30` (pretool `effort-pin-missing` env noise, unrelated to this merge).
- `arch-differentiate-satellite-anatomy` 8 fails identical on `3a947aa30` (same `probe` fixture debt), not merge-introduced.
- Combined `bun test` invocations across skill dirs produce cross-file pollution on both base and worktree; per-directory runs are the comparison of record.

Merge verdict: ready for fast-forward push to `origin/main`.