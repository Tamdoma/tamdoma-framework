# Plan: satellite-writer-contract

Slot A synthesis, plan.synthesis, 2026-11-11. Brief and design agree; no conflicts held.

## Decisions

- **D1** — Retire `methodology_note_missing` in `content-weaver-contract.ts`: drop the `RefusalReason` union member (line ~41), drop the `runReviewPageChecks` entry that runs `assertMethodologyNote` (line ~1598), and delete `assertMethodologyNote` (~L1508) once its only caller is gone. Delete the `methodology_note_missing` row in `verify-network.ts` ITEM_KIND (~L157). In `page-kind-topn_list.md` and `repair-review.md` the methodology note stays as advice; every enforce-wording restatement in quickref, SKILL.md and repair docs is removed.
- **D2** — Retire `RANK_ITEM_LINK_FORBIDDEN` at `assertPageLinks` (~L1304–1312): delete the throw for non-client links inside a rank item so an approved link (recorded provider profile target, assigned dilutor) inside a numbered item falls through to the same target checks every other link gets (`PROVIDER_WEBSITE_LINKED`, `PROVIDER_LINK_WRONG_TARGET`, `OUTBOUND_LINK_UNPLANNED`, `DILUTOR_*`). The `CLIENT_LINK_MISPLACED` branch is untouched. Remove the code from `CLAIM_BINDING_FAIL_CODES` (~L685), the `ASSEMBLY_FINDING` kind map in `assemble-page.ts` (~L114), and `verify-network.ts` `rank_item_link_forbidden` (~L185). Writer wording in `page-kind-topn_list.md` becomes "approved links may stand in rank items"; repair docs lose the forbidding line.
- **D3** — Retire `RAW_URL_IN_TEXT` at both call sites: delete `assertNoRawUrl` (~L1058) and its call, remove the code from `CLAIM_BINDING_FAIL_CODES` (~L679) and from `home-display.ts` `FIELD_CHECK_CODES` (~L95), the `assemble-page.ts` kind map (~L106), `verify-network.ts` `raw_url_in_text` (~L176), and stale wording in `repair-display.md`, `repair-paragraphs.md`, `repair-review.md`, `display-copy.md`, and the three page-kind "Citation rule, literal" blocks ("Never print a raw URL"). `DISPLAY_LINK_FORBIDDEN` stays: a real markdown link in display text is still refused. The `createLinkParser` comment is updated to say linkify stays off so a plain address stays text in the render — the behavior criterion 3 now relies on.
- **D4** — Script owns the draft slug: `EvidenceDraft.slug` becomes optional in `assemble-page.ts`; the `draft.slug !== slug` `evidence_slug_mismatch` finding (~L406) is deleted; assembly stamps `slug` (already from `brief.slug`, ~L471/L664/L697) into the evidence it writes, overwriting any stale draft value. `finalize-network.ts` `loadSite` keeps `doc.slug ?? filename` — legacy drafts with a slug and sluggless drafts both key correctly; the unassembled-draft brief lookup stays filename-based (already is, ~L174). `write-satellite-batch/SKILL.md` draft-field list (~L74) drops `slug`; `kit/quickref.md` drops the slug from evidence-draft fields. Verify's saved-evidence `evidence_slug_mismatch` is untouched.
- **D5** — New shared writer text `subroutines/shared/citation-rule.md` holds the corrected citation rule once, matching the rule `assertClaimBindings` actually runs: Google-form bindings (rating, review count, ranking evidence) credit the provider's Google profile; a `fact` binding's credit names the fact's source host; a figure inside a heading needs a resolved binding plus a matching credit in that section; name masking is no exemption; digits inside a provider name need no binding. The page-level `Source:` line stays accepted, is not offered as new guidance. `context-build.ts` injects the file once, guarded to the subroutines criterion 7 names: selected `targeted/page-kind-topn_list`, `targeted/page-kind-comparison`, `targeted/page-kind-provider_review`, `targeted/repair-paragraphs`, `targeted/repair-links`, `targeted/repair-review`. Every other unit type, repair kind and route builds byte-identical context (criterion 8). The identical "Citation rule, literal" blocks in the three page-kind docs are replaced by the include.
- **D6** — Hub wording in `page-kind-topic_hub.md` and `page-kind-topic_cluster.md`: "every child is linked" with count and wording left to the writer; the `verify-network.ts` `hub_child_link_missing` check is untouched.
- **D7** — `subroutines/shared/cross-site-copy-rule.md` keeps its one Rule statement plus the Exempt list and drops the two restatements; `cross-site-copy-rule.test.ts` derives expectations from the file itself so the edit is re-pinned, not loosened.
- **D8** — Test-first: every changed or new test case is shown red under the current code with its failing output recorded beside its criterion below, committed on the leaf branch before product code (`Test-Change` trailer on cases added to existing test files), then the scripts and docs land, then the planned tests rerun green.
- **D9** — Paid run, one attempt: after the product commit, `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-2/water-heater-installers --max-sessions 4` through `akrogon run-check`, with the grant count line recorded below before launch. A failed or session-limited run is not retried: the leaf stops for the operator (stop_line honored).
- **D10** — Re-render staging (from design, checked route): stage the complete fixture network (config `control/satellite-network-config.json`, `00-network`, all `sites/*`, a schema-valid `control/ledger.json`) plus `homepage-chain/audit-evidence` recorded inputs in a temp folder, symlink `.claude` and `node_modules`, set `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`, run `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network <fixture-network-id> --sites site-2 --frozen-time 2026-05-10T12:00:00.000Z --audit-evidence-dir <staged audit evidence>` so `resolveRendererVersion` keeps site-2's pinned `1.11.3` and `renderSiteRecorded` rewrites `build-record.json`; copy back only `sites/site-2/07-build/`; delete staging. No runner is committed.
- **D11** — Renderer expectations: run `bun run test:renderer-expectations`; re-record only the version file(s) whose site-2 `dist_tree_hash` moved (expected: `test/fixtures/renderer-expectations/1.11.3.json` only) with `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record 1.11.3`. Bun is 1.4.4, matching `recorded_with_bun`, so the record stays on the tested runtime.

## Open-for-the-plan answers

- Remaining statements of the retired rules live in: `page-kind-topn_list.md` (methodology + rank-item + raw URL), `page-kind-comparison.md`/`page-kind-provider_review.md` (raw URL in the literal citation block), `page-kind-about/article/blog_post/contact/home/service/service_city/thank_you/topic_cluster/topic_hub` (slug-writing or link wording under their writer sections — each re-read before edit), `repair-links.md`, `repair-paragraphs.md`, `repair-review.md`, `repair-display.md`, `display-copy.md`, `kit/quickref.md`, `SKILL.md`, `write-satellite-batch/SKILL.md`, `subroutines/phases/verify.md` (cross-site-copy reference only), `subroutines/units/dilutor-choice.md`.
- Credit branches in `content-weaver-contract.ts` to read whole before writing D5 text: `assertClaimBindings` (google-rating/google-review-count/ranking-evidence Google-form credit, `namesHost` source-host credit, `sentenceCredit`, `headingBySentence`, the page-level `Source:` pattern, `maskProviderNames`).
- Citation include reaches: create contexts for `topn_list`, `comparison`, `provider_review` page kinds, and every page repair kind (`paragraphs`, `links`, `review` units) — repair units select `targeted/repair-*` docs, not page-kind docs, so the guard keys on the six selected names in D5. `topic_hub` and every other page kind build byte-identical context (criterion 8).
- Draft fields reach the writer through `write-satellite-batch/SKILL.md` line ~74 (the `evidence_path` field list) and `write-satellite-content/kit/quickref.md`; the slug line goes from both.
- Re-render staging is D10; the affected renderer expectation file is D11 (`1.11.3.json` expected; verified by the verify run, not assumed).

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — union L41, CLAIM_BINDING_FAIL_CODES L679–688, assertNoRawUrl L1058, assertPageLinks L1280–1330, assertMethodologyNote L1508, runReviewPageChecks L1560–1614.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — finding kind map L100–120, draft check L399–420, evidence write L660–700.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — loadSite L159–180, slugOrder L198–205.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — ITEM_KIND L152–190, checkPage + evidence_slug_mismatch ~L668, hub_child_link_missing.
- `.claude/skills/write-satellite-content/scripts/home-display.ts` — FIELD_CHECK_CODES L95, homeDisplayFieldErrors.
- `.claude/skills/_shared/scripts/context-build.ts` — guarded includes.
- `.claude/skills/write-satellite-batch/SKILL.md` L74–92 — draft fields, hash snippets (`b.slug` reads the brief, unchanged).
- Docs: every file listed under Open-for-the-plan answers above.
- `.claude/workflow/scripts/record-fixture-weave.ts` — parseArgs `--max-sessions` L179–206, `recordAttempt` L639+, batch guards.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `resolveRendererVersion` L187, `renderSiteRecorded` L405, `evidencePaths` L505.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `recordExpectations` L961, `--record` flag L1054.
- Fixture: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/` (04-content brief/body/evidence, 07-build + RERECORD.md), `homepage-chain/audit-evidence/{v1,v2}/site-2/`.
- Tests: `content-weaver-contract.test.ts`, `review-page-contracts.test.ts`, `readable-outbound-links-e2e.test.ts`, `assemble-page.test.ts`, `finalize-network.test.ts`, `verify-network.test.ts`, `home-display.test.ts`, `cross-site-copy-rule.test.ts`, `ranking-label-contract.test.ts`, `chrome-label-context.test.ts` (pattern for the new context test), `content-batch-contract.test.ts`, `batch-sentinel-instruction.test.ts`.
- `.claude/hooks/tests/fixture-weave-recorder.test.ts`, `fixture-weave-recorder-repair.test.ts`.
- `learnings/LESSONS.md` lines: chrome-repair-rounds, batch-evidence-glob, ranked-list-labels.

## Interfaces

- `runReviewPageChecks(page, written, ctx)` — returns refusal list; after D1 holds `unsourced_number` + `unknown_proper_noun` entries only.
- `assertPageLinks` — rank-item branch: client-link check only, then shared per-link target checks.
- `buildContext({ skillName, handoffPath })` / `buildSlotRender` — context-build.ts; the citation include is added under a guard keyed to the three page-kind subroutines.
- `record-fixture-weave.ts` CLI: `--grant <literal> --units site-2/water-heater-installers --max-sessions 4`; grant literal already asserted by tests.
- `renderSites(networkId, siteIds?, { frozen_time_iso, audit_evidence_dir })` via `run-sites.ts` flags `--network --sites --frozen-time --audit-evidence-dir`.
- `record-expectations.ts [runRoot] --record 1.11.3` rewrites `test/fixtures/renderer-expectations/1.11.3.json`.

## Waves and units

Every wave holds one unit: the sequence is serial-solo (each step's input is the previous step's output, and the paid run must see the final commit). implement-issue's serial-solo rule applies — A implements, no workers.

- **W1/U1 — tests.** Owns: every test file under read-first plus the new writer-context test file. Shared resource: none. Depends on: nothing.
- **W2/U2 — scripts + docs.** Owns: `content-weaver-contract.ts`, `assemble-page.ts`, `finalize-network.ts` (unchanged, verified), `verify-network.ts`, `home-display.ts`, `context-build.ts`, `write-satellite-content/data/page-evidence.schema.json` (draft `slug` required-drop — confirm whether draft schema is the same file; the shared schema's `slug` requirement binds the FINAL evidence, keep it there), `subroutines/shared/citation-rule.md` (new), all docs under Open-for-the-plan answers, `write-satellite-batch/SKILL.md`, `kit/quickref.md`, `write-satellite-content/SKILL.md`. Depends on: U1.
- **W3/U3 — paid recorder run + recorded artifacts.** Owns: `fixture-network/sites/site-2/04-content/{pages,bodies,briefs,evidence,weave-manifest,recording-meta}`, `fixture-network/sites/site-2/07-build/`, `dev-render-satellite/test/fixtures/renderer-expectations/1.11.3.json` (only if moved), plus an appended `RERECORD` note only if the record method changes. Shared resource: paid grant + the committed fixture tree every consumer replays. Depends on: U2 (the writer must read new guidance at the leaf commit).
- **W4/U4 — fixture consumer reruns at the final commit.** Owns: `implementation/report.md` criterion observations. Depends on: U3.

## Criteria proofs

Runner: `bun run test:satellite-content` covers the write-satellite-content test dir; new/changed cases run individually through `akrogon run-check --name <label> -- bun test --isolate <file>`.

### C1 — methodology label retired

- Observation: `runReviewPageChecks` on a ranked page whose methodology is explained in the writer's own words returns no failure; `rg -n "methodology_note_missing|METHODOLOGY_NOTE_MISSING|assertMethodologyNote" .claude/skills --glob '!**/test/**'` and the doc scan return nothing.
- Command: `bun test --isolate .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts .claude/skills/write-satellite-content/test/review-page-contracts.test.ts` plus `akrogon run-check --name c1-scan -- bash -c '! grep -rn "methodology_note_missing" .claude/skills --include="*.ts" --exclude-dir=test && ! grep -rln "methodology note is required\|Methodology note" .claude/skills/write-satellite-content .claude/skills/write-satellite-batch --include="*.md" || exit 1'`.
- Size: seconds. Rerun trigger: any edit to content-weaver-contract.ts or the named docs.
- New/changed cases: `ranking-label-contract.test.ts` 'methodology note requires the label' (~L190) becomes "method explained without the fixed label passes" (stored label, derived label, raw criterion, free-form all accepted on topn_list/comparison); `assemble-page.test.ts` raw-criterion methodology cases (~L1261, ~L1393) flip from `methodology_note_missing` to `ASSEMBLY_OK`; `review-page-contracts.test.ts` missing-methodology test (~L175) flips to no methodology failure. Shown red at planning: each flipped expectation fails under current code (label absent → METHODOLOGY_NOTE_MISSING).
- Condition check: decision D1 cannot reachably leave a second methodology enforcement — the union member and the only assert are deleted and the scan is part of the proof; no stored state carries the reason (RefusalReason is compile-time).

### C2 — approved links inside rank items

- Observation: `assertPageLinks` accepts a rank item holding the client link at client rank, a provider-profile (gbp) link, and an assigned dilutor link, and still throws CLIENT_LINK_MISPLACED (client link at wrong rank), PROVIDER_WEBSITE_LINKED, PROVIDER_LINK_WRONG_TARGET, OUTBOUND_LINK_UNPLANNED, DILUTOR_LINK_MISSING.
- Command: `bun test --isolate .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`.
- Size: seconds. Rerun trigger: edits to assertPageLinks or link-plan inputs.
- Changed cases: `content-weaver-contract.test.ts` RANK_ITEM_LINK_FORBIDDEN assertions flip to accept for approved targets plus planted kept-refusal cases inside rank items (provider website, wrong provider target, unplanned outbound); `readable-outbound-links-e2e.test.ts` 'link inside a non-client rank item' (~L579) flips to `ASSEMBLY_OK` linking the provider's recorded GBP URL; `verify-network.test.ts` gains a positive rank-item-link verify case beside 'earned-rank'. Shown red at planning: provider-profile link inside a rank item throws under current code.
- Condition check: D2 widens acceptance only inside the item branch — trace: removing the early throw routes the link into the same per-link checks non-item links already pass, so a provider-website or wrong-target link in an item is still refused; case: planted PROVIDER_WEBSITE_LINKED inside an item stays red.

### C3 — plain-text addresses

- Observation: body with `https://…` as text assembles and verifies; rendered dist holds no `<a>` for that address; display field with a plain address passes `homeDisplayFieldErrors` and renders text-only; a markdown link in display text still throws DISPLAY_LINK_FORBIDDEN.
- Command: `bun test --isolate .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts .claude/skills/write-satellite-content/test/review-page-contracts.test.ts .claude/skills/write-satellite-content/test/home-display.test.ts`; rendered side via `bun test --isolate .claude/skills/dev-render-satellite/test/home-display-render.test.ts` plus a new assertion in the render test or `site-dist-frontmatter.test.ts` that the recorded body address produces no anchor (the recorded site-2 dist after D9 carries the fresh body — the no-anchor case runs on the re-rendered dist under criterion 10's consumer suite).
- Size: seconds (render suite: minutes). Rerun trigger: contract/home-display/render edits.
- Changed cases: `review-page-contracts.test.ts` ~L159 raw `Source:` URL rejection flips to no-raw-url-finding (the recorded bodies keep their raw `Source: https://…` lines); `content-weaver-contract.test.ts` ~L823 RAW_URL_IN_TEXT assertion flips to throws-nothing; `readable-outbound-links-e2e.test.ts` raw-URL and code-span cases (~L564–570) flip to `ASSEMBLY_OK`; `home-display.test.ts` gains plain-address pass + real-link refused; `render-page.test.ts` (dev-render-satellite) gains bare-URL-renders-as-text. Shown red at planning: each flipped case fails under current code (RAW_URL_IN_TEXT thrown).
- Condition check: D3 leaves no other raw-address refusal — the only assert + both list memberships are deleted; linkify stays off (parser unchanged), so the render never makes the address an anchor — case: rendered dist contains the address text and zero `<a>` elements pointing at it.

### C4 — script-owned slug

- Observation: assembly accepts a draft with no `slug`, a draft with another page's slug is overwritten to the unit's slug, a legacy draft with the right slug still assembles; finalizer's `loadSite` keys both legacy and sluggless evidence (its filename fallback at L164); verify still throws `evidence_slug_mismatch` for saved evidence belonging to another page.
- Command: `bun test --isolate .claude/skills/write-satellite-content/test/assemble-page.test.ts .claude/skills/write-satellite-content/test/finalize-network.test.ts .claude/skills/write-satellite-content/test/verify-network.test.ts`.
- Size: seconds. Rerun trigger: assemble/finalize/verify or schema edits.
- New cases: draft-without-slug and wrong-slug draft assemble to `ASSEMBLY_OK` with stamped slug (assemble-page.test.ts) and finalize through the unstamped-draft path (finalize-network.test.ts ~L578); `evidence_slug_mismatch` on saved evidence gets its first pinning case in verify-network.test.ts (no test asserted it before — verify-network.ts L668 is the kept guard). Shown red at planning: sluggless draft currently emits `evidence_slug_mismatch`.
- Condition check: D4 cannot lose the saved-evidence guard — the deleted check reads the DRAFT before assembly writes final evidence (stamped slug), while verify's mismatch check reads SAVED final evidence against the manifest — different files, different times; case: the new verify-network.test.ts evidence_slug_mismatch case stays.

### C5 — citation text vs the real check

- Observation: one honest example per named branch (Google-profile credit, other-source host credit, heading figure with binding + credit) passes `assertClaimBindings`; each planted break is refused; digits-in-name needs no binding, unbound figure outside name refuses; linked page-level `Source:` line accepted.
- Command: `bun test --isolate .claude/skills/write-satellite-content/test/review-page-contracts.test.ts .claude/skills/write-satellite-content/test/category-total-credit.test.ts`.
- Size: seconds. Rerun trigger: assertClaimBindings or citation-rule.md edits.
- Cases: examples written from the writer text (not the check) — the criterion's own wording; planted breaks per branch. Shown red at planning where current text/check disagree (e.g., profile-credit example written from the old doc fails UNKNOWN/missing-credit today).
- Condition check: D5 is doc + include only; the check is unchanged so no decision can weaken it — trace: criterion names branches the text claims; each branch gets one pass and one refuse case in the same process that runs the check.

### C6 — hub linking

- Observation: hub body linking every child, one twice, one with non-title anchor verifies; omitting one child throws `hub_child_link_missing`.
- Command: `bun test --isolate .claude/skills/write-satellite-content/test/verify-network.test.ts`.
- Size: seconds. Rerun trigger: hub check or doc edits.
- Changed cases: 'a topic_hub missing a child link fails; linked and childless hubs pass' (~L1102) pass body links child-a twice with differing anchors. The check already asks only every-child-linked, so the pass shape is green at planning — the red half stays the missing-child refusal; the doc wording is what changes.
- Condition check: D6 touches docs only; check untouched — cannot break its own refuse path; case kept.

### C7 — writer context holds the new text once; retired wording gone

- Observation: `buildContext` output for create on each touched kind and each page repair kind contains the citation text, hub text (kinds with children), and the cross-site rule exactly once each; no doc/quickref/remedy carries retired wording; reviewer instructions demand none of the retired rules.
- Command: new test `writer-contract-context.test.ts` in the content suite + `bun test --isolate .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` + a doc scan (`akrogon run-check --name c7-scan`).
- Size: seconds. Rerun trigger: context-build.ts or any writer doc edit.
- New cases (new `writer-contract-context.test.ts`, modeled on `chrome-label-context.test.ts` incl. its `createLinkedRepo` base harness): `## Subroutine: shared/citation-rule` exactly once per create context for the three citation kinds and per paragraphs/links/review repair context; hub context holds every-child wording and no `exactly once`; copy rule bullet once per create and repair context; retired-literal scan over writer-facing docs. Shown red at planning: no `citation-rule.md` exists and retired strings sit in the docs today.
- Condition check: D5's guarded include could double-inject — case: occurrence count === 1 per touched kind; could leak to untargeted kinds or repair kinds — case: topic_hub/article create, chrome/display repair, dilutor_choice and non-page routes asserted byte-identical to base in the same file; could under-inject — case: each touched kind asserted by name.

### C8 — untouched routes byte-identical

- Observation: `buildContext`/`buildSlotRender` output for every skill/route this leaf does not name equals the base build's output byte-for-byte (chrome-label-context.test.ts's linked-repo base-vs-live harness pattern).
- Command: the new `writer-contract-context.test.ts` includes the base-vs-live comparison cases: chrome and display repair batches, `dilutor_choice`, `topic_hub`/`article` create batches, and the `verify`/`finalize`/`default` write-satellite-content routes.
- Size: minutes (linked repo build). Rerun trigger: any context-build.ts or shared subroutine edit.
- Condition check: D5's guard is the only include change — a missing guard would alter untouched contexts; case: base-vs-live diff asserted empty for named-untouched routes; a guard leaking to chrome/dilutor/display or untargeted page kinds fails this case.

### C9 — one paid recorder run

- Observation: the run completes with the unit accepted: `fixture-network/sites/site-2/04-content/pages/water-heater-installers.md`, `evidence/water-heater-installers.json`, merged `weave-manifest.json` and `recording-meta.json` rewritten; `recording-meta.json` shows sessions ≤ 4, the grant literal, the leaf commit as source_revision; the implementation report states which changed rules the fresh body exercised (client link in rank item exercised by construction — the brief puts client_link at body position rank 1; third-party and heading credit only if the body carries them).
- Command: `akrogon run-check --name c9-record -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-2/water-heater-installers --max-sessions 4`.
- Model-facing inputs that changed: `page-kind-topn_list.md`, `shared/citation-rule.md`, `shared/cross-site-copy-rule.md`, the slug-less draft contract in `write-satellite-batch/SKILL.md` + `kit/quickref.md`, repair docs. Recording: `recording-meta.json` + the rewritten 04-content tree; replayed by `test:satellite-fixture-network`, `fixture-weave-recorder*.test.ts`, `test:recording-replay`.
- Size: ~1 hour wall (prior full-record 59 min; a 1-unit create run is much shorter but its verify waves bound it). Rerun trigger: none — one attempt under the grant; failure is an operator stop.
- Condition check: D9's bound is enforced by the recorder's own session guard (`--max-sessions` in batchSeams.launch); the seat's count line is recorded below before launch; a second attempt is not a plan path.
- Grant count line (completed after the run): grant `fixture-weave re-record under the 2026-11-11 operator grant` from readiness.yaml; bound: one recorder invocation, unit `site-2/water-heater-installers`, ≤ 4 sessions, ~USD 2.30 typical / ~USD 4 ceiling; prior use: none — leaf's first paid launch, the recorder has never run on this leaf (earlier artifacts hold no count lines); count: 1 of 1.
- **Outcome — failed before sessions (leaf stops for the operator).** The one granted invocation (`akrogon run-check --name c9-paid-recorder-run`, check log `implementation/check-c9-paid-recorder-run-*.log`) exited 1 inside `synthesizeEvidence` at `record-fixture-weave.ts:836` — `CLAIM_BINDING_WRONG_PROVIDER: 356` — during the keep-set evidence synthesis loop that runs **before the first session launch** (batch launches begin at ~L871; the log shows no session lines, so USD spend was zero). Root cause traced free: `providers-maps-read` (commit `8045efe1d6`, on the base before this leaf) added `google_business_profile` to every provider in `00-network/provider-observations.json`, so the dossier the recorder builds now resolves review-count bindings to GBP-profile credit; the recorded bodies credit `maps.example` hosts instead. `synthesizedBindings` pushes a `google_review_count` binding whose `sentenceCredit` requires the GBP link the bodies never carried. The fault is independent of this leaf's diff (`covered()`/`sentenceCredit` untouched) and lives in excluded surfaces (`record-fixture-weave.ts` and the fixture control inputs). Per the binding rule — a failed paid run is not retried — the leaf stops here for the operator: either fix the dossier/recordings drift and grant a new run, or accept the stop.

### C10 — re-render + consumer suite at the final commit

- Observation: staged `run-sites.ts` run per D10 produces a new `sites/site-2/07-build/` (recorded renderer `1.11.3`, `built_at` `2026-05-10T12:00:00.000Z`, recomputed `dist_tree_hash` + `input_hashes`); `test:renderer-expectations` reports which expectation files moved; only those are re-recorded per D11; all consumers pass on the final commit:
  - `bun run test:satellite-fixture-network` (fixture run + recorded 04-content replay + audit replay)
  - `bun run test:renderer-expectations`
  - `bun run test:render-satellite`
  - `bun run test:satellite-content`
  - `bun test --isolate .claude/hooks/tests/fixture-weave-recorder.test.ts .claude/hooks/tests/fixture-weave-recorder-repair.test.ts`
  - `bun run test:recording-replay`
- Size: fixture run ~1 min, renderer suite minutes, recorder tests seconds — the leaf is slow-run bounded; restart boundary: U3 (post-commit artifacts) is the only non-idempotent step; every W4 command is rerunnable.
- Condition check: D10 copies back only the owned 07-build tree and deletes staging — no runner committed; case: `git status` clean of staging artifacts and the committed dist matches the staged output hash-for-hash (build-record.json `dist_tree_hash` equals the recomputed tree hash).

## Docs affected (one line each)

Agent-facing docs changed: `write-satellite-content/SKILL.md`, `kit/quickref.md`, `subroutines/shared/cross-site-copy-rule.md`, new `subroutines/shared/citation-rule.md`, all `subroutines/targeted/page-kind-*.md` carrying retired wording or slug lines, `subroutines/targeted/repair-{links,paragraphs,review,display}.md`, `subroutines/targeted/display-copy.md`, `subroutines/phases/verify.md` (reference only, unchanged if no retired wording), `subroutines/units/dilutor-choice.md` (slug line if present), `write-satellite-batch/SKILL.md`. Human docs: none. `fixture-network/sites/site-2/07-build/RERECORD.md` gains a note only if the method deviates from the recorded route.

## Test plan executed (plan.synthesis evidence)

Tests committed first on the leaf branch, commit `635c83d321` "test(satellite-writer-contract): pin retired-refusal acceptances and the slug-less draft" — 11 test files, +619/−124, `Test-Change` trailer per file. Only test files committed; no product code or doc touched.

Red evidence, run through `akrogon run-check` on the unmodified code (logs under `implementation/`):

- C1: `check c1-methodology-red: 1` — ranking-label-contract 8 red (raw criterion, free-worded, heading-only and case-changed methodology pass on ranked kinds) + review-page-contracts 2 red (no methodology finding; no raw-url finding on `Source:` lines).
- C2: `check c2-e2e-red: 1` — readable-outbound-links-e2e 4 red (prose URL, code-span URL, provider-profile link and assigned dilutor link inside rank items all refuse today as raw_url_in_text / rank_item_link_forbidden); `check c23-contracts-red: 1` covers the content-weaver rank-item acceptances (3 of its 6 reds).
- C3: same `c23-contracts-red` — content-weaver bare/code-span URL + home-display plain-address + cross-site one-bullet pin (6 red total across the three files); `check c3-render-green: 0` — the bare-URL render case is GREEN at planning because `linkify` is already off; it pins the renderer invariant the retired check no longer owns.
- C4: `check c4-slug-red: 1` — assemble-page slug-less/wrong-slug drafts (evidence_slug_mismatch today) + raw-criterion bodies; finalize-network unstamped drafts without/with wrong slug; 7 red total.
- C6/C7/C8: `check c6-verify-red: 1` — verify-network 3 red (in-item links + plain URL verify clean, methodology repair shapes); `check c7-context-red: 1` — new `writer-contract-context.test.ts` 7 red / 3 green (citation file + delivery once, retired-wording scan, hub wording); byte-equality case green now and must stay green.

Condition-check demonstrations (temporary edits, reverted after the run):

- D5 guard (C7/C8): appended an unguarded `shared/citation-rule` section push to `buildContext` → `check demo-unguarded-include-red: 1`, all 10 cases red including byte-equality; reverted.
- D4 saved-evidence guard (C4): dropped the `evidence.slug !== slug` check in `verify-network.ts` → `check demo-slug-guard-red: 1`, the new saved-evidence-mismatch case fails; reverted.
- C3 render no-anchor: `SATELLITE_MARKDOWN_OPTIONS.linkify: true` → `check demo-linkify-red: 1`, the bare-URL render case fails (address becomes an `<a>`); reverted.
- C1/C2/C6: no separable violation survives — each retired check is deleted whole and the flipped tests themselves are the violation case (they fail red under the kept check).
- C5: planted-break rows are the violation cases by construction; no temporary edit needed.
- C9/C10: no test; the recorder's own `--max-sessions` guard and the copy-back-only staging are the kept state.

Full per-case enumeration: `/tmp/writer-contract-test-report.md` (ephemeral; the committed diff plus cited check logs are the durable record).

## Notes for review

- `page-evidence.schema.json` still requires `slug` — correct: it schemas the final assembled evidence, which assembly stamps. Confirm during U2 whether the draft consumes the same schema; if the draft is validated against it anywhere, the draft path needs its own acceptance (design binds only the final-evidence consumers, which stay unchanged).
- Criterion 6's pass-shape already holds in the check — the pass half is green at planning; only the docs move.
- The render-side bare-URL case (`render-page.test.ts`) is green at planning for the same reason: `linkify` has been off all along; it stays as the pinning case.
- A failed or session-limited recorder run ends the leaf for the operator; the plan has no retry path.
