# Plan: slice-boundary-anchors

Test-effectiveness repair under protected-text 4a: replace the unchecked two-`indexOf` slice in `.claude/hooks/tests/orchestrator-wrapper.test.ts` with one local checker function that asserts both anchors, their order, the slice start, and the `path_class` prohibition, then proves it with the four-part scripted proof. Scope: the one test file only. No skill-file edits, no new modules, no exports.

## Decisions

**D1. One void checker, all asserts inside.** `checkProducerOutputPathEntry(producer: string): void` lives in the test file and contains every guard assert — fence extraction (preserved verbatim), both anchor presence, order, slice `startsWith`, and `!includes('path_class')`. Live test and counterexample tests call the identical function, so no caller can skip part of the guard. Resolves positions-A C1 + rebuttal-A F1/F2 toward B's shape.

**D2. Preserve the frontmatter extraction exactly.** `producer.slice(0, producer.indexOf('\n---', 4))` stays. B's rebuttal D1 wins over A's position: a whole-document fallback lets body text satisfy frontmatter anchors, and fence validation is outside this leaf's anchors. Recorded as a limitation below.

**D3. `captureThrownMessage` + substring match for negatives.** The existing file helper (lines 80-87) returns the thrown message; negative tests match a diagnostic substring (`includes(...)`), never exact prose. B's D3 concedes this style; it also forces a throw — an empty return string fails the `includes` match.

**D4. Anchor asserts use `expect` inside the helper.** Bun registers helper-internal expects in the run summary, keeping the count floor meaningful. Diagnostic messages:

- missing output_path: `producer frontmatter must contain '- key: output_path'`
- missing business_name: `producer frontmatter must contain '- key: business_name'`
- order: `'- key: business_name' must follow '- key: output_path' in producer frontmatter`

**D5. Counterexample text is a mutated copy of the live file.** `readRepoFile(SATELLITE_PRODUCER_SKILL)`, then string mutations; the real file is never touched (design: "counterexample runs on a string copy"). Mutations are verified before the guard runs so a no-op mutation cannot green a negative test (B's A2/F2).

**D6. Mutation set (one chain, four variants).** `const injected = live.replace("- key: output_path", "- key: output_path\n      path_class: workspace-artifact-root")`:

- `dropped`: `injected` minus the `- key: business_name` entry lines → expects missing-anchor substring. Diagnostic repair, not a false pass (B's F3/F1: old code already fails this, on the wrong reason).
- `moved`: `injected` with the business_name entry cut and re-inserted before `- key: output_path` → expects order substring. **This is the named old-check false pass** (start=1932 > end=1907 → empty slice → `!includes` true).
- `missingStart`: `injected` minus the `- key: output_path` line → expects missing-anchor substring.
- `injected`: unchanged → asserts the path_class prohibition diagnostic fires (content check works when anchors are valid).

**D7. Single added test.** One new test (name like `the shared producer input guard reports missing or moved anchors on copies`) runs the four negative copies and their mutation-verification asserts. Test count 7 → 8; every original test and assertion preserved. Positions agreed one test file, no sibling-leaf collision (A's R2 verified against sibling briefs).

**D8. Checks scope.** `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` (selftest runs the target file — the gate the design names). No `merge_checks`, no `framework:verify`, nothing else.

## Read-first

- `brief.md`, `design.md`, `positions-A.md`, `positions-B.md`, `rebuttal-A.md`, `rebuttal-B.md` (this leaf folder)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — target test at ~lines 194-205; `captureThrownMessage` at 80-87; `readRepoFile`/`REPO_ROOT`/`SATELLITE_PRODUCER_SKILL` at 71-78
- `.claude/skills/design-create-design-system/SKILL.md` — anchors at lines 60 and 63 (read-only, never edited)
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` — protected-text 4a
- `package.json` (check scripts), `bunfig.toml` (test preload)
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — targeted runs need `./` prefix

## Interfaces needed

None. Local function only; no imports, exports, or shared fixtures added.

## Checklist

### Wave 1

**U1 — repair `orchestrator-wrapper.test.ts`.**
Owns: `.claude/hooks/tests/orchestrator-wrapper.test.ts`. No shared test resource, no prerequisite units.

1. Add `checkProducerOutputPathEntry(producer: string): void` near the other file helpers. Body: existing extraction verbatim; `expect` for each of missing output_path, missing business_name, `businessIndex > outputIndex`, slice `startsWith('- key: output_path')`, `!slice.includes('path_class')` — with the D4 messages.
2. Rewrite the existing test (keeps its current name `'the shared producer input keeps no workspace-artifact-root path class'`) to `checkProducerOutputPathEntry(readRepoFile(SATELLITE_PRODUCER_SKILL))`.
3. Add the D7 negative test implementing D5/D6: build `injected`, verify each mutation took effect (`expect` on `includes`/index relations in the copies), then `expect(captureThrownMessage(() => checkProducerOutputPathEntry(copy)).includes('<substring>')).toBe(true)` per variant.
4. No other lines change. No docs affected — the checklist affects no agent or human documentation.

## Verification

Baseline recorded at plan time: `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 7 pass, 0 fail, 43 expect() calls.

| Done-criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| C1a — old check passes falsely (4a part 1) | `bun -e` probe printing `start`, `end`, `sliceLength`, `oldCheck` on the `moved` copy (exact original expressions) | repair that skips documenting the vacuous pass | seconds | construction or anchor lines change |
| C1b — new check rejects counterexamples (4a part 2) | targeted `bun test --isolate` run: 4 negative variants throw their D4 substrings | a guard that slices unchecked or reports the wrong defect | seconds | helper or mutation code changes |
| C2 — check passes on today's text (4a part 3) | same run: live test green against `SKILL.md` anchors at :60,63 | over-tight guard rejecting valid text | seconds | skill frontmatter changes |
| 4a part 4 — counts don't shrink | runner summary: 8 pass, expect() calls ≥ 43; diff review shows no deleted test/assert | accidental removal masked by new asserts | seconds | any test-file edit |
| Configured checks | `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` | parity/contract drift, any hooks-test regression | minutes | implementation changes or rebase |

Full `hooks:selftest` output is recorded when actually run; only the targeted baseline is established now.

## Implementation report must record (4a proof)

1. The `bun -e` command verbatim with output showing the false pass on the `moved` copy.
2. Targeted run showing the four negative variants failing before the guard / passing as thrown diagnostics after — plus the live test green.
3. Runner summaries before/after proving 7→8 tests and expect() ≥ 43.
4. Exit codes for the three configured checks.

## Open limitations

- Unclosed frontmatter (missing second `---`) still misbehaves — the existing `slice(0, -1)` quirk is preserved per D2; not an anchor this leaf owns.
- Guard is textual for the two protected keys only: duplicate keys, YAML validity, and unrelated slices are out of scope (B's remaining limitation).
- Anchor pair stays protected until no test reads it, per 4a.
