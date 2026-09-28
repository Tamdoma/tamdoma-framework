# Brief U2: Teardown link-plan resolution

## 1. Goal

Add teardown-side version handling and route resolution that emits the normalized shutdown route list. Implements plan D4 plus the teardown halt code, steps 8 to 9. Covers C2 resolution and the C5 verification input. No deploy code is touched.

## 2. Numbered acceptance criteria

AC1. `scripts/contracts.ts` adds `LINK_TARGET_UNRESOLVED` to the `HaltCode` union and the `HALT_CODES` array. No existing code changes.
AC2. New `scripts/link-resolution.ts` exports `resolveShutdownRoutes(siteRoot, deployLogPath)` with the section 4 signature. It accepts link plan version 0.1.0 plus the frozen 0.3.0 shape when that shape differs on disk, and returns `LINK_PLAN_SCHEMA_UNSUPPORTED` with the found version otherwise. The return records which versions were accepted and the evidence paths inspected.
AC3. Every link plan page slug resolves through `03-ia/sitemap.json` to a `url_path` and then to a dist HTML file under `07-build/dist`. A slug absent from the sitemap or a resolved file absent from dist returns `LINK_TARGET_UNRESOLVED` with the slug. Mapping is `/` to `index.html`, `/foo` to `foo/index.html`, deeper paths by analogy.
AC4. The module imports nothing from `teardown-core.ts` and nothing from any deploy skill file. Version and target failures are returned as `ok: false`, never thrown.
AC5. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` D4 plus Needed interfaces
- `.claude/skills/admin-satellite-network-decommission/scripts/contracts.ts`
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` lines 1 to 120 only, for the `TeardownHalt` shape and the `HandoffParseResult` return pattern to copy
- `.claude/skills/write-network-link-plan/link-plan.schema.json` plus `examples/link-plan.example.partner_business.json`
- `.claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key/sitemap.json` for sitemap shape
- `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` around line 210 for the 0.1.0 plan as used by legacy tests
- Skill folder `ponytail.md`
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites that must land first: none. This unit builds from the plan alone.
Paths this unit owns (no other unit touches them):
- `.claude/skills/admin-satellite-network-decommission/scripts/contracts.ts`
- `.claude/skills/admin-satellite-network-decommission/scripts/link-resolution.ts` (new)
Shared test resource or consumed output: none. U5 consumes the landed `ShutdownResolution` shape.

Exact contract for the new module:

```ts
export type ShutdownResolvedLink = {
  readonly url: string;
  readonly anchor_text: string;
  readonly position: "footer" | "body";
};
export type ShutdownResolvedRoute = {
  readonly slug: string;
  readonly route_path: string;
  readonly dist_file: string;
  readonly live_url: string;
  readonly client_links: readonly ShutdownResolvedLink[];
};
export type ShutdownResolution =
  | { readonly ok: true; readonly routes: readonly ShutdownResolvedRoute[] }
  | { readonly ok: false; readonly code: "LINK_PLAN_SCHEMA_UNSUPPORTED" | "LINK_TARGET_UNRESOLVED"; readonly detail: string; readonly context: Record<string, string> };
export const resolveShutdownRoutes = async (siteRoot: string, deployLogPath: string): Promise<ShutdownResolution> => ...
```

Reads: `<siteRoot>/04-content/link-plan.json`, `<siteRoot>/03-ia/sitemap.json`, receipt `live_url` from `deployLogPath`. Version is `link_plan_schema_version ?? schema_version`. Route `live_url` is the receipt base with trailing slash stripped plus `route_path`, with `/` producing a trailing slash. Frozen discovery: inspect the evidence paths above plus one grep for any other link plan producer. When the frozen shape equals 0.1.0, accept only `0.1.0` and record the evidence. When it differs, accept both versions with an explicit branch and record the differing fields. Either outcome satisfies AC2 when recorded.

## 5. Do-not, reasons and exceptions

DN1. Do not edit `teardown-core.ts`. Reason: U5 owns the caller and maps the result to `TeardownHalt`. Exception: none.
DN2. Do not import deploy files or duplicate deploy logic. Reason: teardown owns resolution and deploy consumes the JSON list. Exception: none.
DN3. Do not add producer fields or marker logic. Reason: the plan forbids both. Exception: none.
DN4. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and contract stability. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Edit contracts.ts for AC1.
S2. Write link-resolution.ts for AC2 to AC4, following the `HandoffParseResult` return pattern.
S3. Record the frozen-shape finding with evidence paths in the return report.
S4. Run the section 7 command for AC5 and paste output.
S5. Commit only the two owned paths with message `repair-shutdown-deploy u2: teardown link resolution`.

Advisory size: 2 files, under 12 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. This is the only test command.

## 8. Done-when, evidence and report

Done when AC1 to AC5 hold. Evidence is the pasted section 7 output, the commit ID, and the frozen-shape finding with evidence paths. No end-to-end artifact is owed by this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
