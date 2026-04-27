# Position

Codex's implementation position is that issue 04 should implement the synthesized planning contract directly, not the older draft implementation brief. The current execution plan should be a small, deterministic verification feature:

```text
skill files on disk
  -> scanner reads line counts and static shape
  -> tracker table explains temporary size exceptions
  -> framework:verify fails new debt and tracker drift
```

The key implementation choice is to make the umbrella tracker the visible exception source while keeping scanner-critical data in explicit table columns. The scanner should not introduce a separate JSON baseline unless implementation proves the tracker table cannot be parsed strictly enough. Planning already resolved this: add a `line-budget` column to `issues/skill-shape-migration/README.md` and parse that column by header.

The live repo supports this direction:

- `package.json` already has `hooks:verify`, `contracts:verify`, `integrations:verify`, and `framework:verify`; `skills:scan` should join that chain after `contracts:verify`.
- Existing enforcement utilities live under `.claude/hooks/scripts/`.
- Existing self-tests live under `.claude/hooks/tests/test-*.ts`.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` and `.claude/hooks/infrastructure/skill-registry.ts` already provide reusable frontmatter and skill discovery patterns.
- The current oversized set is exactly six skills above 500 lines: `dev-build-astro` 2136, `design-create-components` 769, `design-create-mockup` 667, `meta-create-skill` 646, `test-audit-technical-seo` 639, and `arch-design-landing-wireframe` 533.

This issue should not migrate any skill. Its job is to install the ratchet: existing oversized skills remain allowed only while the tracker says so, cannot grow past their recorded ceiling, and lose the exemption automatically as later issues migrate them.

# Recommended Direction

Implement `.claude/hooks/scripts/scan-skill-shape.ts` as a read-only TypeScript script with a reusable core function that tests can call directly. Keep the command-line wrapper thin:

- no side effects beyond stdout/stderr and process exit;
- no auto-fix mode;
- no network;
- no runtime hook observation;
- no semantic scoring of prose.

The scanner should return a typed result with:

- `thresholds: { fail: 500 }`;
- per-skill records with `skill`, `path`, `lines`, `size`, `shape_checks`, and optional `exempt_via`;
- `violations`;
- `regressions`;
- `tracker_orphans`;
- `scanner_errors`.

Exit codes should be:

- `0`: clean, no violations, regressions, or tracker orphans;
- `1`: scanner ran successfully and found repo violations;
- `2`: scanner could not trust its inputs, such as a missing tracker, malformed tracker table, unknown status, or malformed `line-budget`.

The implementation should migrate `issues/skill-shape-migration/README.md` `## Migration Status` from:

```text
skill | owning subissue | status | notes
```

to:

```text
skill | owning subissue | status | line-budget | notes
```

For `oversized` and `in-migration`, `line-budget` is a required integer and means "current allowed maximum line count." For `migrated`, `intentionally-deferred`, and `exempt`, use `-` unless the implementation plan explicitly needs a ceiling. The initial six oversized rows should be populated from a fresh measurement at implementation time.

The static checks should be exactly mechanical:

- `SKILL.md` line count must be <= 500 unless tracker status allows a temporary size exemption.
- Exempt oversized skills must not exceed their `line-budget`.
- Partitioned skills must have a `## Subroutines` catalog.
- Catalog IDs must match `^[a-z0-9-]+/[a-z0-9-]+$`.
- Catalog IDs and on-disk `subroutines/<partition>/<name>.md` files must match as sets.
- Partitioned `SKILL.md` files must mention `handoff.subroutines`.
- Framework skill files must not contain singular field residue such as `handoff.subroutine`.
- Subroutine files must not contain literal `Task(`, `Agent(`, or their own `subroutines:` array.

Do not implement the rejected local-planning keyword heuristic. The scanner should not fail because wording does not include "best-fit", "local plan", or another favored phrase. The mechanical contract is enough: catalog plus plural field visibility.

Wire the script with:

- `package.json`: add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"`;
- `package.json`: insert `bun run skills:scan` into `framework:verify` after `bun run contracts:verify`;
- `package.json`: add `.claude/hooks/tests/test-scan-skill-shape.ts` to `hooks:selftest`.

Add documentation with narrow scope:

- `.claude/hooks/README.md`: one operator paragraph explaining `skills:scan`, `EXEMPT`, and how to add a temporary tracker exception.
- `.claude/workflow/skill-shape-contract.md`: one cross-reference under "What This Contract Does Not Govern" saying issue 04's scanner owns threshold enforcement. Do not add new contract clauses.

# Risks

1. Tracker parsing can become a hidden config language.

The fix is explicit columns and strict parsing. Do not parse `line-budget` out of free-form notes. Header drift and malformed row data should exit `2`, not silently disable exemptions.

2. The scanner may duplicate runtime validation from issue 03.

Keep this scanner file-system-only. It can inspect `SKILL.md` and subroutine markdown, but it must not validate handoff JSON, blueprint execution, resolver behavior, or runtime target correctness.

3. Shape checks can become semantic prose scoring.

Keep them syntactic. Require catalog existence, ID shape, ID set equality, plural field visibility, singular residue absence, and leaf-static constraints. Do not judge whether catalog descriptions are good.

4. Tests can become brittle if they depend on the live repo for every scenario.

Use fixture directories or temp trees for violation classes. Include exactly one live integration test that proves the real tracker parses cleanly.

5. `framework:verify` can become noisy during migration.

The scanner should print stable, concise lines: `COMPLIANT`, `EXEMPT`, `FAIL`, `REGR`. Existing oversized skills should be visible but not fail solely for size while correctly tracked.

6. The line budget can become permanent debt.

The no-growth ceiling is temporary. Later migration issues should remove or flip their tracker row; migrated rows must regain full enforcement.

# Simpler Alternative

The smallest viable alternative is size-only enforcement: count `SKILL.md` lines, parse tracker exceptions, enforce no-growth, and skip subroutine shape checks.

Codex rejects that alternative for this issue because planning already made shape checks part of the scanner's purpose. Issues 05-08 need one guardrail that catches missing catalogs, stale singular field names, and broken catalog-to-disk mappings while skills are being partitioned.

The acceptable simplification is narrower: keep the local-planning check to plural `handoff.subroutines` visibility and catalog presence. Do not implement keyword proximity or prose-quality heuristics.

# Checklist

- [ ] Create `.claude/hooks/scripts/scan-skill-shape.ts`.
- [ ] Structure it with a testable scanner function plus a thin CLI wrapper.
- [ ] Reuse `normalizeNewlines` from `.claude/hooks/infrastructure/frontmatter-utils.ts` for line and markdown parsing consistency.
- [ ] Reuse or mirror `skill-registry.ts` skill discovery rules, excluding `_template` and non-skill directories intentionally.
- [ ] Parse `issues/skill-shape-migration/README.md` `## Migration Status` strictly by required headers.
- [ ] Extend the tracker table to `skill | owning subissue | status | line-budget | notes`.
- [ ] Add a schema note above the tracker table explaining `line-budget`.
- [ ] Populate initial line budgets from fresh measurements:
  - [ ] `dev-build-astro`: 2136 unless remeasurement changes it.
  - [ ] `design-create-components`: 769 unless remeasurement changes it.
  - [ ] `design-create-mockup`: 667 unless remeasurement changes it.
  - [ ] `meta-create-skill`: 646 unless remeasurement changes it.
  - [ ] `test-audit-technical-seo`: 639 unless remeasurement changes it.
  - [ ] `arch-design-landing-wireframe`: 533 unless remeasurement changes it.
- [ ] Enforce a single 500-line hard threshold.
- [ ] Allow size exemptions only for tracker statuses `oversized`, `in-migration`, `intentionally-deferred`, or `exempt`.
- [ ] Enforce `line-budget` no-growth for `oversized` and `in-migration`.
- [ ] Treat `migrated` rows as full-compliance rows and report failures as regressions.
- [ ] Report tracker rows whose skills are missing on disk as orphans.
- [ ] Detect partitioned skills by non-empty `subroutines/` directories excluding `_shared`.
- [ ] Enforce `## Subroutines` catalog presence for partitioned skills.
- [ ] Enforce catalog ID shape and catalog-to-disk set equality.
- [ ] Enforce plural `handoff.subroutines` visibility for partitioned `SKILL.md` files.
- [ ] Reject singular field residue without rejecting prose uses of the noun "subroutine".
- [ ] Reject `Task(`, `Agent(`, and own `subroutines:` arrays in subroutine files.
- [ ] Ensure tracker exemptions never bypass shape checks.
- [ ] Implement stable `--json` output.
- [ ] Implement human output with `COMPLIANT`, `EXEMPT`, `FAIL`, and `REGR` markers.
- [ ] Add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"` to `package.json`.
- [ ] Wire `bun run skills:scan` into `framework:verify` after `contracts:verify`.
- [ ] Add `.claude/hooks/tests/test-scan-skill-shape.ts`.
- [ ] Add the scanner test to `hooks:selftest`.
- [ ] Cover compliant skill, non-partitioned skill, oversized allowlisted skill, grown allowlisted skill, untracked oversized skill, missing catalog, bad ID, catalog/disk mismatch, missing plural field, singular residue, leaf-static violations, missing tracker, tracker header drift, unknown status, malformed line budget, orphan row, migrated regression, and exemption-not-bypassing-shape.
- [ ] Add one live tracker parse test.
- [ ] Add a runtime budget assertion or targeted performance smoke for full repo scan under roughly one second on a developer machine.
- [ ] Add the operator note to `.claude/hooks/README.md`.
- [ ] Add the scanner cross-reference to `.claude/workflow/skill-shape-contract.md`.
- [ ] Run `bun run skills:scan`.
- [ ] Run `bun run hooks:selftest`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Manually smoke the violation classes listed in `implementation/plan.md` and revert each temporary mutation.
- [ ] Update `issues/skill-shape-migration/README.md` issue 04 row only when durable state, done evidence, dependencies, or migration status changes.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. This independent implementation position does not change durable state, but implementation must update `issues/skill-shape-migration/README.md` for the `line-budget` schema migration and later done evidence.

## Rebuttal Addendum

Claude's implementation position is strong on concrete execution mechanics. I agree with the build order, the strict tracker parser, the fixture-first test strategy, `--root` / `--tracker` overrides, deterministic output ordering, and the need for precise line-count semantics. Those details should survive synthesis.

I would adjust four parts before turning it into the execution contract.

First, "one file, no exported functions" is too rigid. A single scanner file is fine, but tests should not be forced to exercise every case through a subprocess if the script can expose a pure `scanSkillShape(options)` function and still keep a thin CLI wrapper. Direct function tests make fixture assertions faster and cleaner, while one or two CLI tests can cover flags and exit codes. The better contract is "single implementation file with a testable pure core," not "closed CLI only."

Second, "re-uses no shared helpers" should soften to "reuse only helpers that fit exactly." The repo already has `normalizeNewlines` in `.claude/hooks/infrastructure/frontmatter-utils.ts`, and using it for line and markdown parsing consistency is safer than reimplementing newline normalization. I agree there is no existing full skill walker that fits this scanner exactly; inlining that walker is fine. But the implementation should not ban useful local helpers just to keep the script self-contained.

Third, dropping the `.claude/hooks/README.md` operator note conflicts with the planning synthesis deliverables. The planning decision explicitly includes a one-paragraph hooks README note. Replacing it with `--help` alone is a scope change, not an implementation detail. The README note can be tiny, but it should stay: operators looking at hook verification docs should see `skills:scan`, what `EXEMPT` means, and where tracker exceptions live. A `--help` output is a good addition, not a replacement.

Fourth, the strict parser should avoid turning ordinary markdown edits into gratuitous exit-2 failures. I agree with failing closed on header drift, unknown statuses, malformed `line-budget`, and row-width mismatch. I would not require collapsing spaces in cells or over-specifying separator details beyond normal markdown table shape. The parser should be strict about contract fields and permissive about harmless formatting. That keeps the tracker from becoming a brittle hidden config file.

On regex details, Claude's fenced-code state machine is the right direction, but the final plan should specify fixtures rather than hard-code every exact regex in prose. The invariant is what matters:

- prose noun `subroutine` must not fail;
- `handoff.subroutine` field syntax must fail;
- YAML/JSON `subroutine:` selected-target examples must fail;
- subroutine files must fail on literal `Task(`, `Agent(`, and own `subroutines:` arrays.

If a proposed regex misses `handoff.subroutineRef` or a realistic old-shape variant discovered during implementation, the implementer should tighten the rule with a fixture rather than treat the draft regex as sacred.

I agree with Claude's `--root` and `--tracker` flags. They are small and unlock clean fixtures. I would add that the JSON schema should be asserted by tests at the object-field level rather than with a giant golden output, so future diagnostic text can improve without rewriting broad snapshots.

Finally, Claude correctly noticed a worktree/main planning-plan drift: the worktree has the synthesized planning plan, while the main checkout still has the short seed brief. That should be fixed before implementation synthesis or execution. It does not change this rebuttal's recommendation, but it is a real workflow hygiene issue because implementation inheritance should not depend on which checkout a consultant reads.

Recommended synthesis adjustment: adopt Claude's detailed parser/test/build-order work, keep Codex's pure-core testability, keep the hooks README note required by planning, reuse `normalizeNewlines`, and add an explicit pre-execution sync item to reconcile the planning `plan.md` drift between the worktree and main checkout.

### Deeper Rebuttal Addendum

Claude's rebuttal resolves most of the practical disagreement. I agree with its concessions on the exported scanner core, `scanner_errors`, and the README discoverability compromise. I would make three final adjustments before synthesis.

First, dropping `--root` and `--tracker` entirely is an overcorrection. Exporting `scanRepo({ root, trackerPath })` is the right primary test surface, but the CLI override flags are still useful as low-cost diagnostics and as one integration path for the test harness. They do not need to be advertised as the normal operator workflow, but keeping them documented as test/debug flags gives implementers a way to reproduce fixture failures from the shell without writing a tiny wrapper. The synthesis can say: tests should primarily import the pure core, and one CLI test should cover `--json --root --tracker`.

Second, importing from `skill-registry.ts` needs care. `normalizeNewlines` from `frontmatter-utils.ts` is an obvious reuse. `parseYamlObject` is only needed if the scanner parses YAML fenced blocks; for this scanner, detecting a forbidden YAML key may be simpler and less brittle as line-oriented text inside fenced blocks. `findSkillFiles` may be useful, but it recursively walks and encodes registry semantics, including `_template` exclusion and valid skill-name filtering. That is probably acceptable, but the implementation must verify it does not accidentally skip a real skill directory that the scanner should measure. The safest synthesis wording is: reuse `normalizeNewlines`; consider `findSkillFiles` only if its exclusion rules exactly match the scanner contract; otherwise keep the local walker small and explicit.

Third, the README compromise should become the final doc decision. The hooks README gets a one-line discoverability entry, while the scanner `--help` carries the detailed operator instructions. That preserves the planning deliverable without duplicating long instructions across files.

One more workflow point: Claude's rebuttal still mentions planning-plan drift between the worktree and main checkout. This has moved from "note" to "must fix before synthesis or execution." The implementation synthesis should include a first checklist item to reconcile the synthesized planning `plan.md` into the main checkout or otherwise confirm the main checkout already has the same content. Without that, future consultants can inherit different planning decisions depending on checkout, which breaks the consult workflow's state-sync rule.

Recommended final merge:

- One scanner file with exported pure core plus thin CLI.
- Keep `--json`, `--help`, and retain `--root` / `--tracker` as test/debug flags.
- Reuse `normalizeNewlines`; reuse skill-registry discovery only after confirming its exclusions match this scanner.
- Keep structured `scanner_errors`.
- Keep the hooks README one-line pointer and scanner `--help` detailed operator content.
- Add a pre-synthesis/pre-execution sync step for planning `plan.md` drift across worktree and main.

## Addendum Log

- 2026-04-26: Added Codex deeper implementation rebuttal against Claude's rebuttal. Accepts exported core, structured `scanner_errors`, and README/`--help` compromise; recommends retaining `--root`/`--tracker` as test/debug flags and treating planning-plan drift as a must-fix sync item.
- 2026-04-26: Added Codex implementation rebuttal against Claude's independent implementation position. Accepts strict parser/test/build-order details, pushes back on closed-CLI-only testing and dropping the hooks README note, and records the planning-plan drift as a pre-execution sync item.
- 2026-04-26: Rewritten as Codex's independent implementation position after planning synthesis approval. Aligns execution with `.claude/hooks/scripts/scan-skill-shape.ts`, tracker `line-budget` column, single 500-line threshold, mechanical shape checks, and `framework:verify` wiring.
