# Brief U1: chrome-plan allocation + planner integration (plan D1, D2)

## 1. Goal

Implement plan D1 and D2: the per-site `03-ia/chrome-plan.json` contract, the
pure allocation module, its unit test, `network-plan.ts` integration, and the
`arch-plan-satellite-network/SKILL.md` doc line.

## 2. Numbered acceptance criteria

1. `schemas/chrome-plan.schema.json` validates
   `{_schema_version:"1.0.0", site_id, header_behaviour, mobile_menu}` with
   `header_behaviour` in `pinned|pinned-bar|static` and `mobile_menu` in
   `drawer|overlay|sheet`; anything else fails validation.
2. `scripts/chrome-plan.ts` exports `planChrome` and `parseChromePlan` per
   section 4 and allocates exactly the plan quotas: static 0 when N<3 else
   `min(max(1,round(N/5)),floor((N-1)/2))`; remainder even pinned/pinned-bar
   with the odd seat to pinned; menus `floor(N/3)` each with remainder to
   drawer, overlay, sheet in that order.
3. Non-affected peers reserve first (their recorded files read once up front in
   config order); affected sites fill remaining seats in config order; a peer
   set exceeding any quota halts `CHROME_MIX_IMPOSSIBLE` naming the behaviour
   or menu, the quota, and the offending peer site ids.
4. Two runs on identical inputs write byte-identical files (no hash rotation,
   no wall-clock input).
5. `network-plan.ts` writes each affected site's `chrome-plan.json` through the
   existing `.plan-tmp`-then-rename pattern, covers the bytes in the
   `network-plan` entry output hash, never overwrites a peer file, and halts
   `CHROME_MIX_IMPOSSIBLE` before any site work when peers already break quota.
6. New unit test `test/chrome-plan.test.ts` covers quotas (N=1,2,3,5,6,7),
   peer reservation, the halt, and rerun-identical; green.
7. `SKILL.md` plan route documents the allocation, quotas, peer reservation
   and halt in one short paragraph.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  (site loop, `.plan-tmp` rename, output-hash file list, peer pre-scan
  precedent for editorial identities, fail-fast halts before site work)
- `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
  (schema style to copy)
- `.claude/skills/_shared/libraries/chrome-copy.ts` (`parseChromeJson` error
  style to copy: specific halt class carrying code + site + message)
- `.claude/skills/arch-plan-satellite-network/SKILL.md` (plan route paragraph)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: `variant-assignment.ts` `assignNetworkPairs`
  occupancy probing for the reserve-then-fill shape (but this unit uses fixed
  config order, no hash rotation).

## 4. Change list and needed interfaces

Files:

- NEW `schemas/chrome-plan.schema.json`
- NEW `scripts/chrome-plan.ts`
- NEW `test/chrome-plan.test.ts`
- EDIT `scripts/network-plan.ts` (allocation call + per-site file entry)
- EDIT `SKILL.md` (one paragraph in the plan route)

Interfaces (binding; the renderer U2 and e2e U7 consume these exact shapes):

```ts
interface ChromePlan {
  _schema_version: "1.0.0";
  site_id: string;
  header_behaviour: "pinned" | "pinned-bar" | "static";
  mobile_menu: "drawer" | "overlay" | "sheet";
}
planChrome(networkId: string, configSiteIds: string[],
  readPeerPlan: (siteId: string) => ChromePlan | null,
  isAffected: (siteId: string) => boolean): Map<string, ChromePlan>
parseChromePlan(value: unknown, siteId: string): ChromePlan
class ChromePlanHalt extends Error { code: "CHROME_MIX_IMPOSSIBLE" | "CHROME_PLAN_INVALID" }
```

N=7 worked example (e2e fixture): static quota 1, pinned 3, pinned-bar 3;
menus drawer 3, overlay 2, sheet 2.

Chunks that must land first: none. Paths this unit owns:
`.claude/skills/arch-plan-satellite-network/`. Shared test resources: none.
Consumed output: none.

## 5. Do-not, reasons and exceptions

1. Do not touch the renderer, `variant-assignment.ts`, build-record, capture
   or review files; other units own them and parallel edits would conflict.
   Exception: none.
2. Do not change the quota formulas or remainder orders; they are locked plan
   decisions tested by U7's fixture. Exception: return a mismatch with
   evidence instead.
3. Do not add hash rotation or randomness; rerun-identical is an acceptance
   criterion. Exception: none.
4. Do not write peer files; peers are read-only inputs. Exception: none.
5. Do not invent a second allocation entry point; one module, called once per
   plan run. Exception: none.
6. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: parallel units share the lane, so file ownership is strict;
quotas and determinism are cross-unit contracts; mismatches go back to B, never
around the plan.

## 6. Ordered steps

1. Schema file for criterion 1; validate a good and bad sample with `ajv`
   before code that reads it.
2. `chrome-plan.ts` allocation + parser for criteria 2-4 (pure, no ledger
   imports).
3. `chrome-plan.test.ts` for criterion 6; run red (module absent), then green.
4. `network-plan.ts` integration for criterion 5: compute once after
   config/ledger load, fail fast on peer overflow, add the per-site bytes to
   the same file list that feeds the output hash and `.plan-tmp` writes.
5. `SKILL.md` paragraph for criterion 7.
6. Run the new test plus section 7 command.

Advisory size: about 5 files, under 20 turns.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted unit check during development:

```bash
bun test ./.claude/skills/arch-plan-satellite-network/test/chrome-plan.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with the unit test green and section 7 passing.
Paste both command results in the return. E2e proof belongs to U7, not here.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
