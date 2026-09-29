# Brief 5r: fixture remainder — config size, D7 manifests, runner exports (plan checklist 11-12)

## Amendment (2026-09-26, B resolution of worker mismatch)

Criterion 1 is amended: the fixture config keeps schema-valid `package.size: 5` with 4 declared sites.
Reason: `satellite-network-config.schema.json` fixes the size enum to `[5,10,15]`, and the design
locks "No ledger or config contract change" (plan-script owns init/contracts). Widening the enum would
violate locked scope; a 5th site would violate plan D1. The length==size rule belongs to foundation-init,
which the fixture never runs (init is plan-script's exclusion); no runtime reader consumes `size`. The
worker records this in its report as a known limitation with this rationale.

## 1. Goal

Repair three defects in the worker-5 delivery so brief 6 can build on it: config `package.size` must
equal the site count (plan D1), recorded weave manifests must follow the plan D7 contract (not the stale
`weave-manifest.schema.json`), and the runner must export the step API the negative suite composes (plan
Implementation notes). Nothing else changes.

## 2. Numbered acceptance criteria

1. Fixture config has `package.size: 4` with 4 sites (and any seeded ledger/p readiness copies agree);
   the full runner stays green.
2. All four recorded weave manifests follow the plan D7 contract exactly (section 4 shapes);
   `body_sha256` values equal the sha256 of the actual final page-body bytes; per-site and
   network-comparison audits stay green.
3. The runner exports `FixtureStep`, `buildSteps()`, one async executor per real step sharing an exported
   `Ctx` type, and `executeSteps()`; a `phases/` dir exists under the fixture tree with an editable phase
   list the runner executes (empty = no-op); CLI behavior and output are unchanged, runner green.
4. The section 7 changed-test command is green; the report fills all four section 8 lines.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D1, D2, D7, D8 plus Implementation notes (runner exports, manifest checker):
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- The worker-5 delivery in this worktree: `.claude/workspaces/seo/satellite-network/test/fixture-network/`
  (`control/satellite-network-config.json`, `sites/*/04-content/weave-manifest.json`,
  `sites/*/04-content/pages/*.md`) and `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  (internal `StepDef`/`exec` structure to export without behavior change).
- Readers of `weave-manifest.json` (grep first; brief 4 found no schema validation, only readers).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- `control/satellite-network-config.json`: `package.size` 5 -> 4. Grep the fixture tree for other
  size-5/count-5 assumptions (seeded ledger, readiness) and fix.
- The four `weave-manifest.json` files. Page entries become exactly:
  `{ slug, kind, generation: { source: 'session', session_id, tool_use_id, body_sha256 }, links,
  anchor_judgments_body_sha256, anchor_judgments: [{ anchor_text, target_url, verdict: 'YES'|'NO',
  rationale, session_id, tool_use_id }] }`.
  Keep each page's existing `links` array bytes. `body_sha256` and `anchor_judgments_body_sha256` both
  equal sha256 over the final page-body bytes (body = page file after the front-matter block, exact bytes
  as hashed by the runner/contract test — use the same byte definition the plan's gate rule uses).
  Author one `anchor_judgments` entry per link with matching `session_id`/`tool_use_id`.
  Top level: `{ _schema_version: '1.0.0', site_id, placed_dilutor_urls, pages }`; keep an extra top-level
  key only if a grep-found reader consumes it, and name it in the report.
- `run-fixture-network.ts`: export the step API without changing behavior:
  ```ts
  export interface FixtureStep { name: string; kind: 'script' | 'model' | 'external'; run: { mode: 'real' } | { mode: 'recorded'; paths: string[] }; reads: string[]; writes: string[] }
  export function buildSteps(): FixtureStep[];
  export async function executeSteps(steps: FixtureStep[], ctx: Ctx): Promise<void>;
  // plus one exported async executor per real step, sharing the exported Ctx type
  ```
  Map the internal `StepDef` list onto this shape (recorded steps carry their checked-in paths).
  Create `test/fixture-network/phases/` with an editable phase list the runner imports and executes after
  the steps (empty list = no-op, same output as today).
- No other files.

## 5. Do-not, reasons and exceptions

- Do not change step behavior, draw order, hashes, or report format. Reason: the runner is green; this
  unit only exports and corrects. Exception: none.
- Do not re-author page bodies, dist, or link plans. Reason: only the manifest envelope is wrong.
  Exception: none.
- Do not write the contract test, negatives, enum check, or wiring. Reason: brief 6 owns them.
  Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: brief 6
  builds on these shapes. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: green runner stays behavioral-identical, only the manifest envelope is wrong, brief 6
owns its files, brief 6 builds on these shapes, code-only branch, no credentials. Exceptions: a revised
brief from B for scope/interface conflicts; nothing else has an exception.

## 6. Ordered steps

1. Fix config size (+ seeded copies by grep); rerun the runner green (criterion 1).
2. Grep `weave-manifest.json` readers; rewrite the four manifests per section 4 with a script that hashes
   actual page bodies; rerun the runner green including both audits (criterion 2).
3. Add the runner exports + `phases/` list; prove CLI output identical (diff run output before/after
   apart from timings) and temp-prove `buildSteps`/`executeSteps` importable from a `/tmp/` script with
   one step flipped to `recorded` failing as specified; delete temp files (criterion 3).
4. Run the section 7 changed-test command (criterion 4).

Advisory size: about 6 files, under 16 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` and the `/tmp/`
export probe. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted runner + export-probe output. Name any kept extra manifest
top-level key with its reader, and confirm the four sites' distinct archetypes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
