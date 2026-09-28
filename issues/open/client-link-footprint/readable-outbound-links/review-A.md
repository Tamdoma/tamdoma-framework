# Review A — readable-outbound-links

Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
Reviewed head: `de5ffc48cf484513a80a573a1f0aa1956766346d`
Worktree: clean, no `issues/` diffs. `debate: no` — no positions/rebuttals exist, expected.

## Verification evidence (rerun on this head)

- `bun run hooks:parity` → 17 pass / 0 fail.
- `bun run contracts:verify` → ok (warnings in test-audit-backlink-portfolio are pre-existing, unrelated).
- `bun test ./.claude/skills/arch-discover-providers/test/` → 55 pass / 0 fail.
- `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` → 10 pass / 0 fail; prints `e2e stdout file: /tmp/readable-outbound-links-e2e-*/stdout.txt` (AC8 satisfied).
- `bun test ./.claude/skills/write-satellite-content/test/` → 150 pass / 3 fail, all in `phase-close.test.ts`. Reproduced at clean base (detached worktree at `58f3701ef`: 1 pass / 3 fail on the same file) — pre-existing, unrelated.
- `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` → full pass.
- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` → all PASS.
- `grep -rn "DILUTOR_PLACEHOLDER" .claude/skills/` → only the inert `dilutor_placeholder_token` config key (kept per D16). `grep -rn "Source: <url>" .claude/skills/` → no hits.
- Live repro run against `assertClaimBindings` for F1 below.
- No `AREA.md` in the diff; `docs/` holds only `reference-index.md`, whose pointers remain valid. No documented behavior outside the skill docs changed.

## What was checked

D1–D4 probe + pool rejection: `probe-source.ts` is minimal and correct (timeout, redirect, title regex, transport-only exit 1); schema gates missing `probe` as `POOLS_SCHEMA_INVALID` before `assertCitationsAccepted` halts `POOLS_SOURCE_REJECTED` naming `url -> reason` per URL; session `title` never consulted; frozen `citations.json` takes `fetched_title`. AC1 fixture test covers Cloudflare-title, 403, 404 in one halt. ✓

D9 GBP: schema fields on observations and frozen providers, `build-providers.ts` place/search validation with `PROVIDERS_GBP_INVALID` naming the provider, dossier loader enforces the same shape, mirror schema synced. ✓

D5–D8/D11–D14: `injectDilutors` and the token path are gone everywhere; writer links validated once-per-URL with nonempty non-URL anchors; outbound allowlist = dilutors + client URL + GBP URLs; manifest records writer anchors with title fallback; `claim_bindings` schema and generation-hash gating (`staleGen`/hash-match first, then binding checks) are implemented per D12; rank-item rule is `^\d+\.\s` with the QK-O1 planned-page exemption correctly fail-closed on null/absent `planned_topn_slug`; `planned_topn_slug` threads link plan → prep → brief → assemble/verify with null defaults. ✓

AC4/AC6/AC7: the three review page-kind files plus `per-site.md` step 3 carry the citation forms with examples; repair docs list every new code; renderer untouched; e2e asserts `LocalBusiness.url` websites and no raw URL in visible text. ✓

## Findings

### F1 (Fix) — numberless `fact` bindings are rejected as `CLAIM_BINDING_UNKNOWN_FACT`

`content-weaver-contract.ts` `resolveBinding`: for `dossier_ref.kind === "fact"` the fact is found by claim text, then `numbers = fact.claim.matchAll(/\d+/)` and `if (numbers.length === 0) fail()`. So a binding that names a real dossier fact with matching provenance is rejected solely because the fact contains no digits — the fact is known, so the code is wrong.

Repro (run against head): geography with provider `Alpha Services`, `google_business_profile: null`, `facts: [{claim: "Family owned and operated", source_url: "https://www.alphaservices.example/about", ...}]`; body `Alpha Services is family owned per www.alphaservices.example.`; binding `{provider: "Alpha Services", dossier_ref: {kind: "fact", key: "Family owned and operated"}, source_url, observed_at}` → throws `CLAIM_BINDING_UNKNOWN_FACT: fact Family owned and operated for Alpha Services` instead of passing.

Contract violated: plan D12/interfaces allow `kind: "fact"` keyed on the fact claim text with no digit requirement, and the writer contract (`per-site.md`, batch SKILL, repair docs) has the session record `claim_bindings[]` entries naming "a real dossier fact"; AC5 defines `CLAIM_BINDING_UNKNOWN_FACT` for unknown provider/kind/key/provenance — none applies here. Assembly and verify both hard-fail such drafts, blocking the page. Fix: drop the `numbers.length === 0` fail (a numberless binding simply contributes no number candidates), or define the restriction explicitly if intended.

### N1 (Nit) — `PROVIDER_LINK_WRONG_TARGET` fires on relative targets

Any anchor containing a provider name with a non-GBP, non-client target fails, including relative links like `[Alpha Services](/alpha-review)`. D7 says relative links keep existing behavior; nothing in the plan removes internal links. The new docs sentence "or the link does not exist" sanctions it, but the check is broader than the written contract. Consider restricting to `^https?://` targets.

### N2 (Nit) — link anchors are invisible to `RAW_URL_IN_TEXT`

`scanPageLinks` drops anchor text from `linkStripped`, and `prose` (which includes anchors) is only number-scanned, never URL-scanned. `[https://www.google.com/maps/place/X](that-gbp)` passes every check yet renders a raw URL in reader text — against the spirit of criteria 2 and 7. `DILUTOR_ANCHOR_IS_URL` covers dilutors only.

### N3 (Nit) — comment-vs-code: non-review pages do not actually run against an empty geography

`assemble-page.ts` `EMPTY_GEOGRAPHY` comment says "Non-review pages have no dossier requirement, so the claim-binding validator runs against an empty geography", but the call passes `brief.provider_context ?? EMPTY_GEOGRAPHY`, and prep populates `provider_context` for every page on a review site. Result: dossier-number binding enforcement (`CLAIM_BINDING_MISSING` on any printed dossier-equal number) and provider-link rules apply to `home`/`service`/`article` pages whose writer contract never asks for bindings — a false-positive surface the plan scoped to review kinds. Same in `verify-network.ts` (`site.geography ?? EMPTY_GEOGRAPHY`). Either narrow the geography to review kinds or fix the comment and document the intent.

### N4 (Nit) — session `title` remains schema-required on citations though nothing reads it

`pool-observations.schema.json` still requires `title` on `citationEntry`; post-D3 rejection keys only on `probe.*` and the frozen title is `fetched_title`. Dead required input; tolerable but worth noting.

## Verdict

`fix` — F1 is a reproducible defect against the D12/D13 contract; N1–N4 are nits.

---

## Re-check after check.fix (round 1)

Prior reviewed head: `de5ffc48cf484513a80a573a1f0aa1956766346d`
Repaired head: `cb4871241` — repair diff only (4 files, +50/-9).

- F1 confirmed fixed: the `numbers.length === 0` fail is removed; numberless `fact` bindings resolve, still gated on claim-key match plus `source_url`/`observed_at` provenance. Live repro now prints PASS; new unit test covers the null-GBP website form and the still-failing wrong-key/wrong-provenance cases.
- N1 fixed: `PROVIDER_LINK_WRONG_TARGET` now requires an `^https?://` target; `[Alpha Services](/alpha-review)` passes and a unit test pins it.
- N3 comment corrected to describe the populated-provider_context behavior; N2 and N4 deferred with recorded reasons — accepted as open nits.
- Unused `CLAIM_CHECK_KIND` import dropped from `verify-network.ts`; still used inside `assemble-page.ts` only. No new defect introduced: the repair narrows rejections, never widens acceptance of unplanned links or unbound numbers.
- Verification on `cb4871241`: `bun test` over `content-weaver-contract` + `assemble-page` + `verify-network` + e2e → 56 pass / 0 fail plus all assert-tests ok; `hooks:parity` 17/0; `contracts:verify` ok (same pre-existing warnings).

Verdict: `nits` — blocking finding resolved; N2/N4 remain open nits.

---

## Merge pass (slot A)

- Rebase target: `origin/main` `172cdc14cff486b9c2025d1d3c31dfb508b5d625` (AKROGON_BASE refreshed from `58f3701ef`).
- Prior reviewed head: `cb4871241` → resolved head `5b4e42b30` plus merge commit `773e3cbba`.
- Conflicts resolved keeping both true sides: `build-pools.ts` (RECORD_PAGE_KINDS + probe rejection), `build-pools.test.ts` (PageRecordEntry + probe fixture types), `content-weaver-contract.test.ts` (upstream deleted the dry-run test; we deleted stageAssembly callers — resolved to the intersection), `search-pools-citations.md`/`build-pools-file.md` (upstream page_records prose + probe/POOLS_SOURCE_REJECTED prose), `write-satellite-batch/SKILL.md` (upstream sentinel rule + claim_bindings/hash command), `SKILL.md` (upstream removed the solo-weave route table — kept upstream), and `DU` deletions accepted for `per-site.md`, `dilutor-injection.md`, `anchor-text-probe.md` (upstream deleted the solo-weave lane).
- `git range-diff 58f3701ef..cb4871241 172cdc14c..5b4e42b30`: every delta is a conflict resolution as above; u3/u5/b/r1 applied clean (`=` entries).
- Integration fix (merge commit `773e3cbba`): upstream's `page-records` pool requirement met — e2e `pool-observations.json` gained 28 grouped records (4 topn_list + 8 comparison + 4 topic_hub + 12 article, covering max draws), and upstream-broken `writePools` fixtures in `finalize-network.test.ts`/`content-batch-negative.test.ts` gained `page-records.json` (one line each, matching `prepare-briefs.test.ts`); those 4 failures reproduce at `172cdc14c` and are fixed forward here.
- Checks on resolved head: `hooks:parity` 17/0; `contracts:verify` ok (pre-existing warnings); `hooks:selftest` 1877/0; arch-discover-providers tests 62/0; e2e 10/0; write-satellite-content suite 139 pass / 3 fail = the pre-existing `phase-close.test.ts` failures also present at `58f3701ef` and `172cdc14c`; `run-fixture-network.ts` fails at `per-site-audit` (13 planned/11 present) identically at `172cdc14c` — upstream breakage outside this leaf, recorded not fixed (regenerating two fixture pages is separate work).

## Push evidence

- Push 1 rejected (non-ff): `unit-spec-yaml` landed `807730e90`. Rebased clean (9/9), AKROGON_BASE refreshed, parity 17/0 + contracts ok + touched suites 87/0, push 2 rejected again: `comparison-log` landed `38e6e4cfb`. Rebased clean again; final head `5bab11cbf`.
- Final checks on `5bab11cbf`: `hooks:parity` 17/0, `contracts:verify` ok.
- Push: `git push origin HEAD:main` → `38e6e4cfb..5bab11cbf HEAD -> main` (fast-forward).
