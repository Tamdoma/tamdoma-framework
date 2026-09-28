# Brief U5: re-record fixture artifacts with the canonical recorder

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-geometry-u5`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/variant-geometry/plan.md` (see N3, N5, N6)

## 1. Goal

Re-record the satellite fixture's model/external artifacts by running `fixture-network/tools/record-model-artifacts.ts` unmodified against fresh producer output. Delivers coherent 04-content, weave manifests, 07-build/dist, and 07-project for the new page draw (AC5/AC7 path).

## 2. Numbered acceptance criteria

- R1: A seeded run root (real `execNetworkInit` + provider build + pool build + `execNetworkPlan`) feeds `bun .claude/workspaces/seo/satellite-network/test/fixture-network/tools/record-model-artifacts.ts --artifact-root <dir> --control-root <dir>`, run exactly as checked in. Fixture `sites/*/04-content`, `sites/*/07-build/dist`, and `sites/*/07-project` are its verbatim output. If the recorder cannot run as-is (schema drift, missing input), stop and return a mismatch with the exact error instead of patching the tool.
- R2: `bun run test:satellite-fixture-network` passes fully in the worktree.
- R3: `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renders all sites"` passes, `bun test ./.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts` passes fully, and the fast unit files (`variant-assignment`, `variant-geometry`, `render-page`) pass. Do not run `record-expectations` (source-drift red until the freeze; B runs it post-freeze).
- R4: The diff touches only `test/fixture-network/sites/**`; `tools/` is byte-identical. The report records the exact recorder command, per-site page counts before/after, and any site whose page set is unchanged (expect site-1 near-identical).

## 3. Read-first list

- `test/fixture-network/tools/record-model-artifacts.ts` (the whole tool; note it writes 04-content, dist, project and preserves `_astro/site.css` + `logo.svg`)
- `test/fixture-network/README.md` (step table: which steps are recorded)
- `run-fixture-network.ts` producer exec fns (to build the seeded run root U3/U4-style)
- Plan N3, N5, N6; this skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `test/fixture-network/sites/**` only. Chunks that must land first: U3's remap (on lane HEAD; the recorder overwrites it canonically). Shared resources: none. Consumed output: none (the recorder derives everything from fresh producer output).

Needed interfaces: recorder CLI `--artifact-root <runRoot>/seo/satellite-network/<networkId> --control-root <runRoot>/.spec/workspaces/seo/satellite-network/<networkId>` (verify against its arg parsing); run-root layout per `fixture-ctx.ts` (`makeRunRoot`) or U3's approach.

## 5. Do-not, reasons and exceptions

- Do not modify `tools/record-model-artifacts.ts`: fixture bytes must equal canonical tool output or the next drift cannot be fixed by re-running it. Exception: return a mismatch with the exact failure.
- Do not hand-edit recorded bytes: same reason. Exception: a revised brief from B.
- Do not touch producers, renderer, harness, schemas, or `08-domain`: this unit is recorder output only. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: the recorder is the single source of truth for these bytes and producers are correct; the only way past any exclusion is a revised brief from B.

## 6. Ordered steps

1. Build the seeded run root with the real producer chain; confirm per-site sitemap page counts (R1).
2. Run the recorder exactly as checked in; inspect the diffstat (expect 04-content churn on sites 2-4, dist + project updates, site-1 near-identical) (R1).
3. Run R3 gates; iterate only on failures the recorder output should have fixed (R3).
4. Run R2 to green (R2).
5. Run section 7 commands; verify `git status` shows only owned paths and `tools/` is untouched; commit only owned paths.

Advisory size: recorder output only, under 12 turns; R2/R3 suites are slow, run each once per iteration.

## 7. Commands

Run in the worktree. First `bun install`. Then with the base exported:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts ./.claude/skills/dev-render-satellite/test/render-page.test.ts
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renders all sites"
bun test ./.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts
bun run test:satellite-fixture-network
```

## 8. Done-when, evidence and report

Done when R1-R4 hold with pasted green R2/R3 runs, the commit touches only owned paths, and the report carries the recorder command, per-site before/after counts, and the scratch run-root path (left uncommitted).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
