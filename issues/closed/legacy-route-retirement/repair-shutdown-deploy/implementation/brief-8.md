# Brief U8: Shutdown docs

## 1. Goal

Update the agent docs the plan names so they describe the landed shutdown contract. Implements plan step 17. No human doc is affected.

## 2. Numbered acceptance criteria

AC1. The 7 edited docs match the section 4 specs with exact field, code, and file names from landed code.
AC2. New `dev-cf-pages-deploy/subroutines/phases/shutdown.md` describes the 6 deploy shutdown steps accurately.
AC3. The 8 owned docs contain no stale `public_path`, `client_payload_signature`, or `link_bearing_urls` claims. Grep over the owned paths is clean.
AC4. `bun run skills:scan` passes. Paste the tail. Only shape-conformance edits beyond section 4 are allowed, each recorded.
AC5. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` step 17 plus D1 to D9 plus Needed interfaces
- Landed `scripts/shutdown-core.ts` step order, `scripts/link-resolution.ts` accepted versions, `scripts/teardown-core.ts` builder field names, `scripts/run-per-site.ts` dispatch
- Current text of the 7 docs to edit
- Retired-connector table row precedent in the deploy SKILL.md
- Skill folder `ponytail.md`
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: U4 and U5 code as the wording source.
Paths this unit owns (no other unit touches them):
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/shutdown.md` (new)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md`
- `.claude/skills/admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md`
- `.claude/skills/admin-satellite-network-decommission/subroutines/validation/post-deploy-live-verify.md`
- `.claude/skills/admin-satellite-network-decommission/subroutines/validation/post-deploy.md`
- `.claude/skills/admin-satellite-network-decommission/kit/quickref.md`
Shared test resource or consumed output: none.

Per-doc specs. Deploy SKILL.md: add a `phases/shutdown` table row in the retired-connector style noting script-entry only through `run-per-site.ts` with shutdown `mode`, plus a short body section with the same pointer; frontmatter inputs and routes unchanged. Deploy quickref: add the shutdown handoff fields `mode`, `site_id`, `site_root`, `deploy_log_path`, `dry_run`, `routes`, `restore_source_dist`, receipt fields `link_removed` and `link_removed_at`, halt codes `SHUTDOWN_UNKNOWN_MODE` and `SHUTDOWN_BASELINE_MISMATCH`, and shutdown evidence. New shutdown.md: the 6 steps parse and validate, baseline, work copy and edit, preflight and upload, receipt write, restore variant, with halt codes and the no ledger, no build, no index guards. Deploy preflight.md: note the shutdown branch resolves the account from the receipt, checks wrangler version and whoami unless dry run, and skips quota, ledger, and build checks. Deploy-link-removed.md: replace signature inputs and procedure with site root, resolver link plan versions, normalized routes, deployer entrypoint, and log path, with outputs deploy log plus site report and verification for unknown version, documented fields only, and untouched source. Post-deploy-live-verify.md: replace signature absence with per-route anchor absence by navigating each route `live_url` and evaling href presence with halt on found. Post-deploy.md: required evidence is receipt `link_removed` true with timestamp, tree hash, and live url. Decommission quickref: halt list gains `LINK_TARGET_UNRESOLVED`, fixture note gains the real deploy entry with no deployer mock plus `dry_run` and `CF_TEST_*` placeholders.

## 5. Do-not, reasons and exceptions

DN1. Do not touch other docs or any code. Reason: other units own them. Exception: none.
DN2. Do not change frontmatter inputs or routes. Reason: shutdown is script-entry only. Exception: the new file copies standard frontmatter from a sibling phase doc.
DN3. Do not invent behavior. Reason: wording must match landed code. Exception: none.
DN4. Do not edit run-fixtures or package.json. Reason: U6 and U7 own them. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual text, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and doc accuracy. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Deploy SKILL.md, quickref, and new shutdown.md for AC1 and AC2.
S2. Deploy preflight.md for AC1.
S3. The 4 decommission docs for AC1.
S4. Owned-path stale grep for AC3, then `skills:scan` for AC4 with recorded shape fixes only.
S5. Run the section 7 command for AC5 and paste output.
S6. Commit only the 8 owned paths with message `repair-shutdown-deploy u8: shutdown docs`.

Advisory size: 8 docs, under 20 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. The S4 scan is this unit's targeted verification with pasted output, not the full suite.

## 8. Done-when, evidence and report

Done when AC1 to AC5 hold. Evidence is the stale grep output, the scan tail, the section 7 output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
