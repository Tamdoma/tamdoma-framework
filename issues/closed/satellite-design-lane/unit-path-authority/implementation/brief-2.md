# Brief 2 — design-prep.ts: manifest spec_path adopts the repo-relative spelling

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-path-authority-u2` (detached at `fb3c571e0`, your cwd).

## 1. Goal

Plan decision D2: design-prep's manifest `spec_path` spells the same repo-relative path its handoff items already carry (`seo/satellite-network/<net>/00-network/homepage-design-specs/<name>.yaml`), built through one shared expression so item and manifest cannot drift (brief: "design-prep's manifest and handoff items adopt one spelling").

## 2. Acceptance criteria

1. Both `renderManifest` call sites emit `spec_path` as `netRel + '/00-network/homepage-design-specs/<name>.yaml'` (sites: `site-1.yaml`; network-plan: `network-plan.yaml`).
2. The same expression feeds `siteHandoff`'s `inputs.spec_path` + `work.items[].spec_path` and `planHandoff`'s `work.items[].spec_path` — one construction per unit kind, no duplicated literal.
3. `path`, `output_dir`, handoff builders' other fields, `writeSpec`, `pruneHandoffs`, `consume` unchanged.
4. Targeted run: `bun test --test-name-pattern "design-prep \\+ evaluator" ./.claude/hooks/tests/unit-path-authority.test.ts` → the manifest `spec_path` and item `spec_path` asserts (test lines ~194–202) pass; the test may fail later at the `disposition 'complete'` assert, which waits on a sibling unit's resolver change and is not yours — report it as unverified.
5. No regressions in the named suite (§7).

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `renderManifest` + its two call sites (~L357–368 network-plan stage, ~L546–555 site stage), `siteHandoff` (~L248–285), `planHandoff` (~L214–243), `netRel`/`manifestRel` consts (~L66–75).
- `.claude/hooks/tests/unit-path-authority.test.ts` — T1 asserts `unit.spec_path === item.spec_path === netRel + '/00-network/homepage-design-specs/site-1.yaml'` and `item.path` resolves to `netRel + '/' + unit.path`.
- `ponytail.md` in the implement-issue skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Only file: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`.

- Add near the `netRel` consts (~L70): `const siteSpecRel = (siteId: string): string => netRel + '/00-network/homepage-design-specs/' + siteId + '.yaml';` and `const networkPlanSpecRel: string = netRel + '/00-network/homepage-design-specs/network-plan.yaml';` (must sit after `netRel` is initialized).
- Site `renderManifest` call site (~L548): `spec_path: '00-network/homepage-design-specs/' + unit.siteId + '.yaml'` → `spec_path: siteSpecRel(unit.siteId)`.
- Network-plan `renderManifest` call site (~L364): `spec_path: '00-network/homepage-design-specs/network-plan.yaml'` → `spec_path: networkPlanSpecRel`.
- `siteHandoff`: replace both literal `netRel + '/00-network/homepage-design-specs/' + unit.siteId + '.yaml'` occurrences (in `inputs.spec_path` and the item) with `siteSpecRel(unit.siteId)`.
- `planHandoff`: replace the item's literal `netRel + '/00-network/homepage-design-specs/network-plan.yaml'` with `networkPlanSpecRel`.
- Do not change `path` strings, `output_dir` (stays `'/' + netRel`), `inputs.spec_path` semantics (same value, shared construction), or `writeSpec` (writes to `specsDir` — the on-disk location is already `00-network/homepage-design-specs/`).
- Shared test resource: the committed test file — you run it, never edit it.

## 5. Do-not, reasons and exceptions

- Do not touch `unit-outcomes.ts` — owned by the sibling worker; the `disposition 'complete'` assert failing there is expected, not your repair.
- Do not edit any test file — a red or wrong expectation is a mismatch, not a worker fix. Exception: none.
- Do not change `path`, `output_dir`, handoff ids, log paths, `request_manifest_path`, or pruning — request identity and batch-lane sync binding depend on them. Exception: none.
- Do not restructure `renderManifest` or add a manifest writer helper — minimal diff. Exception: none.
- If the criteria cannot be met by these edits, return a mismatch naming the conflict and evidence. Exception: a revised brief from A.
- Reasons restated: one spelling via one construction; every exclusion protects a locked field or sibling-owned path; the only escape is a mismatch report to A.

## 6. Ordered steps

1. `cd` to the worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `design-prep.ts` around the named lines; apply §4 (criteria 1–3).
3. `bun test --test-name-pattern "design-prep \\+ evaluator" ./.claude/hooks/tests/unit-path-authority.test.ts` — expect the `spec_path`/item asserts to pass and the run to fail later at `disposition 'complete'` (`missing:` doubled path, sibling unit pending). Before your edit it failed at the `unit.spec_path` assert (criterion 4).
4. Run the §7 suite → all pass (criterion 5). `bun run hooks:typecheck` clean.
5. Commit only `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` on the detached HEAD: `fix(unit-path-authority): spell design-prep manifest spec_path repo-relative`; return the commit id.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun test --test-name-pattern "design-prep \\+ evaluator" ./.claude/hooks/tests/unit-path-authority.test.ts`
- `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`
- `bun run hooks:typecheck`
- Keep output via `akrogon run-check --name u2-<label> -- <cmd>` run from `/home/ivan/Work/infra/tamdoma/framework` (the registered checkout; cite the `check <label>: <exit> <path>` line it prints).

## 8. Done-when, evidence and report

Criteria 1–3, 5 met; criterion 4 reported as noted; commit id returned; report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
