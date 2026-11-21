# Review B, round 1: bun-1-4-5-runtimes (direct route)

- Date: 2026-11-20. Slot B, standalone review.
- Base: 23039a69584787a52d925862e2ceed65d43e845b
- Reviewed head: 1eef83a79484d19caf56af7f1c1a0fc398a62040 (worktree clean at this head)
- Host Bun: 1.4.5
- Criteria source: CHART.md `## Destination`, forks/settled.md `## Taken`, direct/plan.md. The chart holds no draft brief or design file.

## Verdict

ready

## Findings

No Fix. No Nit.

## Evidence

### The diff

- One commit, 51 files, all `.claude/skills/dev-render-satellite/renderers/<v>/runtimes.json`. 51 renderer folders exist, so every frozen renderer is covered.
- Every changed line is one of three forms: a trailing comma added after the previous last entry (`"1.4.3"` in 14 files, `"1.4.4"` in 37), or the new line `"1.4.5"` (51 files). Nothing else changed.
- Head contents fall into four lists, each ending in `1.4.5`, with the earlier entries and their order untouched. That matches `record-expectations.ts`, which pushes `Bun.version` to the end of the list (`runtimes.bun.push`, in the block after the per-site mismatch throw).
- No hand edit is visible: the output is what the script's `writeJson` produces, and my rerun on the head left the tree clean.

### The sanctioned path

- `record-expectations.ts` throws `expectation mismatch <version> <site>` before it reaches the append, so a version gains `1.4.5` only after every site of that version reproduced. Read in the worktree.
- `render-sites.ts` refuses with `RENDERER_RUNTIME_UNTESTED` when `Bun.version` is not in the renderer's list. With `1.4.5` listed, that refusal no longer fires on this host.

### Proof runs

A's kept logs (direct/):

- `record-expectations-1.4.5.log`: 56 PASS lines, 0 lines matching fail or mismatch. It ends with `current source reproduces frozen 1.18.1`, `scenario old-pin` and `scenario removed-module`.
- `satellite-fixture-network-1.4.5.log`: ends with `CHAIN_NEGATIVE PASS`.

A's runs were taken on the uncommitted tree, so I reran both on the committed head:

- `check B-record-expectations: 0 direct/check-B-record-expectations-1795175110093-486458.log` (`bun .claude/skills/dev-render-satellite/test/record-expectations.ts`). The tree stayed clean afterwards, which is plan step 3.
- `check B-satellite-fixture-network: 0 direct/check-B-satellite-fixture-network-1795175146597-571898.log` (`bun run test:satellite-fixture-network`). This is plan step 4 and the scenario the destination names.

### Plan and report

- Plan steps 1 to 4 are each matched by a report line and a kept log. No proof command was corrected.
- No test, fixture expectation or runner configuration changed, so nothing skips or filters a planned test.
- `Test-Change:` trailers in base..head: none, and none is needed. No existing test file changed.

### Docs

No documented behavior changed. The diff adds a tested runtime to data files and changes no script, skill text or contract.

### Not covered by this review

- The full `framework:verify:cheap` run is the landing check and belongs to the door. I ran only the one script the destination names.
- The decision not to downgrade Bun and to stop on any mismatch is the operator's, relayed in INTAKE.md. No mismatch occurred, so the stop clause was not exercised.

## Operator actions

None.
