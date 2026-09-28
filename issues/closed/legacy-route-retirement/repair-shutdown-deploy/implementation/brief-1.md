# Brief U1: Deploy shutdown contract foundation

## 1. Goal

Add the deploy-side contract pieces the shutdown operation needs. Implements plan D1 (handoff types), D2 (unknown-mode code), D7 (receipt schema), steps 1 to 4. Covers acceptance C1 and C2 foundations.

## 2. Numbered acceptance criteria

AC1. `scripts/libraries/halt-codes.ts` HALT_CODES array ends with `SHUTDOWN_UNKNOWN_MODE` and `SHUTDOWN_BASELINE_MISMATCH` in that order. The `HaltCode` type covers both.
AC2. `data/deploy-error.schema.json` `properties.error_code.enum` includes both new codes, produced by running the repo regen script, not by hand editing the enum.
AC3. `data/deploy-log.schema.json` allows optional `link_removed` (boolean) and `link_removed_at` (string date-time or null). The `required` array is unchanged.
AC4. `scripts/libraries/contracts.ts` exports the five shutdown types with exact field names from section 4. `DeployLog` gains optional `link_removed` and `link_removed_at`. No existing type changes shape.
AC5. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` decisions D1, D2, D7 plus Needed interfaces (copy field names exactly)
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`
- `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`
- Skill folder `ponytail.md` (reuse over invention; this unit is additive types only)
- Pattern to copy: the existing `SatelliteHandoff` shape for `ShutdownHandoff` structure
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites that must land first: none. This unit builds from the plan alone.
Paths this unit owns (no other unit touches them):
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`
Shared test resource or consumed output: none.

Exact additions.

halt-codes.ts: append `"SHUTDOWN_UNKNOWN_MODE"` then `"SHUTDOWN_BASELINE_MISMATCH"` to HALT_CODES.

deploy-error.schema.json: run `bun .claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` from the worktree root after the halt-codes edit. Do not hand edit the enum.

deploy-log.schema.json: add to `properties` only: `"link_removed": {"type": "boolean"}` and `"link_removed_at": {"type": ["string", "null"], "format": "date-time"}`. Do not touch `required`.

contracts.ts: append these exports after the `Handoff` type:

```ts
export type ShutdownRouteLink = {
  url: string;
  anchor_text: string;
  position: "footer" | "body";
};
export type ShutdownRoute = {
  slug: string;
  route_path: string;
  dist_file: string;
  live_url: string;
  client_links: ShutdownRouteLink[];
};
export type ShutdownHandoffInputs = {
  mode: "link-removal-only" | "restore-link";
  site_id: string;
  site_root: string;
  deploy_log_path: string;
  dry_run?: boolean;
  routes: ShutdownRoute[];
  restore_source_dist?: string;
};
export type ShutdownHandoff = BaseHandoff & {
  inputs: ShutdownHandoffInputs;
};
export type ShutdownSiteReport = {
  site_id: string;
  link_removed: boolean;
  link_removed_at: string | null;
  deploy_log_path: string;
};
```

Extend `DeployLog` with two optional fields: `link_removed?: boolean;` and `link_removed_at?: string | null;`.

## 5. Do-not, reasons and exceptions

DN1. Do not change any existing type shape or required schema field. Reason: normal satellite and pitch behavior must stay identical. Exception: none.
DN2. Do not edit `deploy-core.ts`, `run-per-site.ts`, or preflight. Reason: U4 owns dispatch and shutdown logic. Exception: none.
DN3. Do not edit teardown files. Reason: U2 and U5 own them. Exception: none.
DN4. Do not hand edit the error schema enum. Reason: the generator owns it and hand edits drift. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are contract stability and unit ownership. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Edit halt-codes.ts for AC1.
S2. Run the regen script for AC2, then read the schema diff to confirm only the enum grew.
S3. Edit deploy-log.schema.json properties for AC3, confirm `required` untouched.
S4. Edit contracts.ts for AC4, confirm existing exports untouched via diff.
S5. Run the section 7 command for AC5 and paste output.
S6. Commit only the four owned paths with message `repair-shutdown-deploy u1: shutdown contract types and schemas`.

Advisory size: 4 files, under 16 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. This is the only test command.

## 8. Done-when, evidence and report

Done when AC1 to AC5 hold. Evidence is the pasted section 7 output plus the commit ID. No end-to-end artifact is owed by this unit. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
