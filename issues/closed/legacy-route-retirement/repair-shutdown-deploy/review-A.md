# Review A: repair-shutdown-deploy

Phase: `check.review` (initial, slot A). `debate: no`, so no positions/rebuttals exist — expected.

Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
Reviewed head: `d6d4bcce7` (9 commits, worktree clean)

## Verification evidence (all rerun this pass)

- `AKROGON_BASE=58f3701ef… bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — ok (only pre-existing test-audit-backlink-portfolio warnings)
- `bun run test:satellite-shutdown-proof` — `SHUTDOWN_PROOF PASS root=/tmp/shutdown-proof-YSADUs`; both fixtures stage1+cooldown+stage2+abort, 4 negatives
- `bun run test:satellite-network-decommission` — 26 PASS, 0 FAIL including `default stage 1 deployer entrypoint succeeds`
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 98 pass, 1 skip (credentials), 0 fail
- `bun run hooks:selftest` — 1895 pass, 0 fail
- AREA.md files touched by diff: none (diff --name-only | grep AREA.md → empty)
- Repo grep for `deployer-mock` / `client_payload_signature` / `link_bearing_urls` / `restore_source_path` under both owned skills: clean except an intentional negative assertion in `run-fixtures.ts`

## Criterion-by-criterion

- C1: `run-per-site.ts` peeks `inputs.mode` and dispatches to `shutdown-core`; both discriminators → `INVALID_HANDOFF`, bad mode → `SHUTDOWN_UNKNOWN_MODE`; satellite/pitch path untouched. Old failure case replaced by `default stage 1 deployer entrypoint succeeds`. Holds.
- C2: `readReceipt` gates required receipt fields, baseline `treeHash(07-build/dist)` vs `_deployed_dist_tree_hash` → `SHUTDOWN_BASELINE_MISMATCH` with both hashes. Resolver accepts only `schema_version 0.1.0` — verified against `link-plan.schema.json` and `link-allocator.ts` (0.3.0 is the ledger version, no other plan shape exists on disk; `client_link` is required per page). Unresolved slug/dist file → `LINK_TARGET_UNRESOLVED` with slug. Surgical edit runs on a mkdtemp work copy, exact href match, strips inner tags, keeps other bytes; proof asserts dilutor anchors survive, anchor text kept, stripTags equality, source/content/persona hashes unchanged, receipt fields preserved, `_deployed_build_record_hash` unchanged. Holds.
- C3: abort seeds work copy from `restore_source_dist` (snapshot dist), asserts copy hash == snapshot hash, receipt `link_removed: false` / `link_removed_at: null`. Proof `abort-restore` asserts hash equality per site for both fixtures. Holds.
- C4: no ledger/index/build/audit writes; no build invoked; `dry_run` skips whoami through the existing branch, no new skip flag. Holds.
- C5: proof drives real `runTeardown` + real `run-per-site.ts` subprocess (unknown-mode case) with only registrar/Pages-archive/Worker-delete/browser mocks at the boundary; ledger reaches `cooldown` → `archived`; early stage 2 refuses `COOLDOWN_NOT_ELAPSED`; negatives halt with named codes; output under `/tmp/shutdown-proof-*`. Holds.
- C6: auth code path unchanged (`assertWhoami` signature widened to take the runner; same account comparison); mocks return no auth/quota results; `network-0-3-0` fixture is checked in. Holds.
- C7: both configured checks pass (above).

## Findings

### Fix

F1 — `.claude/skills/admin-satellite-network-decommission/subroutines/phases/stage-1.md:42` still reads "Refuse cooldown on any remaining payload signature." The payload-signature mechanism was deleted by this diff; live verify now checks per-route client-link anchor absence (teardown-core.ts:704+; `deploy-link-removed.md` and `post-deploy-live-verify.md` were updated accordingly). The doc page describing the changed stage-1 behavior makes a wrong claim about the mechanism and names a field (`client_payload_signature`) that no longer exists anywhere. Repair: reword step 11 to the anchor-absence check.

### Nits

N1 — `assertRoute` in `shutdown-core.ts` validates `url` but not `anchor_text`/`position`, while the D1 contract type marks them required. Harmless today: teardown is the sole producer and always emits them, and deploy never reads them. A producer-side malformed text would survive into live verify's eval expression. Cheap to extend the guard; not blocking.

N2 — `restore-link` trusts `restore_source_dist` as-is; the work-copy hash is checked against the source dir itself, not against the stage-1 snapshot manifest. A non-teardown caller could point it at arbitrary bytes and get a Workers deploy that bypasses ledger/quota/build checks — i.e. the C4 "not an ordinary deploy" boundary relies entirely on the producer. This matches D8 verbatim (deploy trusts teardown's snapshot path), so it is a hardening suggestion for a later leaf, not a defect here.

N3 — `teardown-core.ts` still honors `TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT` (stage-1/abort) though the mock was retired and the updated quickref no longer lists it among fixture overrides. Keeping the escape hatch is consistent with `deploy-link-removed.md`'s "env override for fixtures" wording; flagging only because the env var is now undocumented in the quickref list while peers' overrides are documented.

## Verdict

`fix` — F1 is a wrong claim in a doc describing the changed behavior (skill rule: a wrong claim on the doc page is a Fix). All code-side criteria C1–C7 hold with the evidence above; the single repair is the stage-1.md wording.

---

## Re-check after check.fix — repair diff `d6d4bcce7..a920e2f17`

Inspected only the repair diff (1 commit: `a920e2f17`).

### Earlier findings

- F1 confirmed fixed: `stage-1.md:42` now reads "Refuse cooldown while any client link anchor remains on a resolved route." Aligned stale wording also corrected in decommission `SKILL.md` route table and `kit/quickref.md` `LIVE_VERIFY_FAILED` line, and deploy `SKILL.md` `phases/shutdown` row.
- N1 accepted: `assertRoute` now validates `anchor_text` and `position` per the D1 contract.
- N2, N3 left as nits (documented limitations, not repaired).

### Repair-diff defects

None. The stricter `assertRoute` cannot reject teardown-emitted links (`ShutdownResolvedLink` is non-nullable, position constrained to footer|body) — confirmed by tests below.

### Re-verification (this pass)

- `bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — ok (same pre-existing warnings)
- `bun run test:satellite-shutdown-proof` — `SHUTDOWN_PROOF PASS root=/tmp/shutdown-proof-pzlig0`
- `bun run test:satellite-network-decommission` — 26 PASS, 0 FAIL
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 98 pass, 1 skip, 0 fail

## Verdict

`nits` — N2 and N3 remain open as nits; no blocking findings.

---

## Merge pass (slot A)

- Worktree clean at merge start; rebased `repair-shutdown-deploy` onto `origin/main` = `ce0e1b655` (10 commits replayed, no conflicts). Rebased head: `c52e78ff5`.
- `AKROGON_BASE` refreshed to `ce0e1b6550c7b1f96a034209234c829cf349d4f5` post-rebase.
- Post-rebase checks (AKROGON_BASE exported): `hooks:parity` 17 pass / 0 fail; `contracts:verify` ok; `hooks:selftest` 1895 pass / 0 fail. `test`/`test_changed` are the same two commands — covered.
- Lesson recorded in registered checkout `learnings/` (uncommitted for operator): N2 mechanism — `2026-09-28-bypass-lane-producer-trusted-path.md` + LESSONS.md line.
