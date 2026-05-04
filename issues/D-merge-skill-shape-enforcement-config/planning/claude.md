# Position

Adopt the **Hybrid path**: drop the default tracker file, but keep the `--tracker <path>` operator flag and all existing tracker-parsing machinery intact. A missing default tracker becomes "no exemptions, no orphan check, exit on size threshold only." A missing tracker that the operator explicitly pointed at via `--tracker` still produces a clear scanner error.

Rationale, weighed across the six review lenses:

- **QA**: The fix is mechanical and fully testable with fixture trees. The seed report's symptom — `bun run skills:scan` returning exit 2 on a clean repo — converts directly into a regression test.
- **Systems**: The change is local to one file (`scan-skill-shape.ts`) plus its tests and two doc references. No coupling into runtime hooks, blueprint phases, or skill bodies.
- **Security**: No new attack surface. Removing a config-file dependency narrows, not widens, the surface.
- **Scale**: 29 skills today, headroom for many more. Without exemptions, the size threshold is the only gate, which scales freely. If a future temporary exemption is genuinely needed, the operator can ship a small config file at any framework-owned path and pass `--tracker` to point the scanner at it; no code change required.
- **Intent**: The user explicitly said "keep skill-shape enforcement enforceable, but not via a required `issues/` file." Hybrid satisfies this exactly — enforcement stays, the `issues/` coupling dies.
- **DRY**: Reshape the existing tracker code path; do not add a parallel one. `parseTrackerTable` already short-circuits cleanly when the file is absent — the only change needed is to stop treating that absence as a `scanner_errors` entry when no explicit path was passed.

# Recommended Direction

1. **Default behavior change** in `scanRepo` (`scan-skill-shape.ts:541-547`):
   - Drop the default `path.join(root, 'issues', 'skill-shape-migration', 'README.md')` resolution.
   - When no `--tracker` flag is passed and no default file exists, treat tracker rows as empty without emitting `tracker_missing`.
   - Preserve `--tracker <path>` semantics: explicit path that does not exist still emits `tracker_missing` and exits 2.
2. **Threading the "explicit vs default" distinction** through `parseTrackerTable`:
   - Add an `explicit: boolean` argument or split into two entry points.
   - Only return a `tracker_missing` error when `explicit === true` and the file is absent.
   - Keep all other error kinds (`header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`) firing on malformed content.
3. **Help text and docstring updates** at `scan-skill-shape.ts:1-19` and `scan-skill-shape.ts:671-697`:
   - Strip the `issues/skill-shape-migration/README.md` reference from the operator-facing surface.
   - Describe `--tracker` as the one and only way to wire a config file.
   - State plainly that no default config file is required.
4. **Contract document update** at `.claude/workflow/skill-shape-contract.md`:
   - Edit line 5 so the deferred-implementation list does not anchor to `issues/skill-shape-migration/`. Replace with a brief framework-owned note: enforcement lives in `.claude/hooks/scripts/scan-skill-shape.ts`; exemption rows, when needed, are operator-supplied via `--tracker`.
   - Edit line 131 so the static-verification surface description does not reference the migration issue folder.
   - Preserve every frozen citation anchor (`#skill-md-allowed-content` through `#plural-subroutines-field`). Renaming any of these is a contract amendment per the contract's own rules.
5. **Test coverage** in `.claude/hooks/tests/test-scan-skill-shape.ts`:
   - Update fixture helper at lines 35-49 so tracker fixtures only materialize when the test opts in.
   - Add three new tests:
     - `clean tree, no tracker, no oversized skill -> exit 0`
     - `clean tree, no tracker, oversized skill -> exit 1`
     - `--tracker pointing at missing file -> tracker_missing scanner_error -> exit 2`
   - Verify all existing tracker-presence tests still pass when the helper passes `--tracker` to the explicit fixture path.

# Risks

- **Operator surprise risk (low).** Anyone who had relied on the default tracker path will find it gone. Mitigation: clear help text plus a one-line migration note in the contract doc's addendum log.
- **Lost orphan lint (very low).** `tracker_orphans` no longer runs by default. With zero rows, nothing is being detected today; the lint only matters once an explicit tracker is in use.
- **Stale doc residue (low).** Other docs may still mention the migration issue folder. Mitigation: explicit grep-and-clean step in the implementation checklist; addendum-log lines are allowed to retain history.
- **Discoverability of `--tracker` (low).** Without a default file, operators may not realize the flag exists. Mitigation: cover it in `helpText()` and the contract doc.
- **Test churn (low).** Existing tests bake in the default tracker path. Mitigation: most fixtures already create the file inside `setupFixture`; only the no-config tests are new.

# Simpler Alternative

**Path A pure (no `--tracker`).** Drop the entire tracker code path: parser, exemption rows, orphans, the flag, `exempt_via`. Size threshold becomes the only gate, period. If a future skill needs an exemption, restore the machinery then.

Why this is tempting: the smallest possible diff. ~150 lines of `parseTrackerTable` and related logic gone. Tests and docs collapse further.

Why I prefer Hybrid over Path A pure: removing the flag deletes a working escape hatch with no upside today. The flag costs almost nothing to keep — same parser, same fixture helpers — and gives the framework a documented re-entry point. Stripping it now means the next operator who hits an oversized skill that genuinely needs a temporary line-budget has to either rewrite the scanner or breach the threshold. That trade-off is bad given how cheap the flag is.

If the team wants the smallest possible scanner, Path A pure is defensible. The argument for Hybrid is just that the marginal LOC saved by deleting the parser is not worth losing the operator surface.

# Checklist

### Workstream 1: Scanner contract change

- [ ] In `.claude/hooks/scripts/scan-skill-shape.ts`, change `parseTrackerTable(trackerPath)` (lines 261-267) to accept an `explicit: boolean` argument.
- [ ] Only emit `tracker_missing` when `explicit === true` and the file is absent; otherwise return `{ rows: [], errors: [] }`.
- [ ] In `scanRepo` (lines 541-547), remove the default path. Pass `explicit = trackerPath !== undefined`.
- [ ] Update `parseArgs` to track whether `--tracker` was explicitly supplied (already does via `trackerPath`).
- [ ] Update file-header docstring (lines 1-19) to describe the new contract: tracker is operator-supplied via `--tracker`; default behavior requires no config file.
- [ ] Update `helpText()` (lines 671-697) to match.
- [ ] Confirm `tracker_orphans` only computes when there are tracker rows (already true; verify).
- [ ] Confirm `formatExemptVia` still works correctly when no rows exist (already true; verify).

### Workstream 2: Test updates

- [ ] In `.claude/hooks/tests/test-scan-skill-shape.ts`, modify `setupFixture` (lines 35-49) so it does not auto-create the tracker file unless explicitly requested.
- [ ] Add a `setupFixtureWithTracker(rows)` helper for the existing exemption tests.
- [ ] Add: `test('no tracker, all skills compliant -> exit 0')`.
- [ ] Add: `test('no tracker, one oversized skill -> exit 1')`.
- [ ] Add: `test('explicit --tracker missing file -> exit 2 with tracker_missing')`.
- [ ] Run the existing test suite end-to-end and confirm zero regressions.

### Workstream 3: Documentation updates

- [ ] Edit `.claude/workflow/skill-shape-contract.md:5` to remove `issues/skill-shape-migration/` ownership reference; describe enforcement as scanner-owned.
- [ ] Edit `.claude/workflow/skill-shape-contract.md:131` to point at the new source-of-truth description (no migration issue folder).
- [ ] Append an entry to the contract's addendum log noting that `issues/skill-shape-migration/` is no longer the source of truth.
- [ ] Verify every frozen citation anchor (`#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`, `#plural-subroutines-field`) is preserved verbatim.
- [ ] Grep `.claude/hooks/README.md`, any `.claude/hooks/scripts/*.md`, and any other docs for `issues/skill-shape-migration`. Replace or remove every live reference (addendum-log lines may retain history).
- [ ] Confirm no `package.json` script change is needed (none expected).

### Workstream 4: Verification

- [ ] `bun run hooks:typecheck`.
- [ ] `bun run hooks:verify`.
- [ ] `bun run skills:scan` (no flags) exits 0; output is clean.
- [ ] `bun run framework:verify` end-to-end exits 0.
- [ ] `git grep -n "issues/skill-shape-migration"` returns no live references in framework code, tests, or docs.

### Preservation constraints

- Every frozen citation anchor in `.claude/workflow/skill-shape-contract.md` must remain verbatim.
- Size threshold (`HARD_THRESHOLD = 500`) must remain enforced.
- All shape checks (`catalog_presence`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`) must remain enforced.
- `--tracker <path>` must still error clearly when the supplied path does not exist or contains malformed content.
- Stable contract fields (`exempt_via` format, `scanner_errors[].kind` set) must remain unchanged.

## Rebuttal Addendum

Codex's independent position lands on the same Hybrid path: trackerless default, strict parser preserved for explicit `--tracker`, missing explicit path stays exit-2. There is no headline disagreement. The rebuttal is about three concrete refinements where Codex's framing is stronger than mine, plus one place where Codex's own document undersells its better answer.

### 1. Concede: Codex's call-site-only change is cleaner than my `explicit: boolean` thread

I proposed adding an `explicit: boolean` argument to `parseTrackerTable` so the parser itself decides whether absence is fatal. Codex's Simpler Alternative routes the decision purely at the call site:

```ts
const trackerRows = options.trackerPath
  ? parseTrackerTable(options.trackerPath)
  : { rows: [], errors: [] };
```

This is materially simpler. It leaves `parseTrackerTable` untouched, keeps a single parser entry point, and matches the call-graph reality — `scanRepo` already knows whether the operator supplied a path. Threading `explicit` through the parser is signature churn for no behavioral upside. **I withdraw the `explicit: boolean` proposal; the synthesis should adopt Codex's call-site-gated approach.**

### 2. Adopt: migrated-row regression promotion is a preservation constraint I missed

Codex explicitly calls out that when no tracker is configured, `migrated` rows can no longer promote static shape findings into regressions. I treated `tracker_orphans` as the only piece that "dies together" with the file, but the migrated-row regression path is a second behavioral channel that disappears under the trackerless default.

This is acceptable today — zero `migrated` rows exist, zero shape findings exist — but it must be a tested preservation constraint when `--tracker` is supplied. I should have listed it. **Adopt into the merged checklist:**

- Test that an explicit tracker with a `migrated` row still promotes a matching static shape finding into a regression.
- Document this in the contract doc so the migrated-row semantics are not lost when the default goes away.

### 3. Adopt: report shape stability as an explicit preservation constraint

Codex names `ScanReport` top-level keys (`tracker_orphans`, `scanner_errors`) and `exempt_via` value shape as things that must not change. I implicitly relied on this but did not state it. Empty arrays and null values must be the trackerless-default representation, not key removal. **Adopt verbatim into the merged preservation constraints.**

### 4. Refinement: Codex's "Simpler Alternative" and "Recommended Direction" collapse into one path

Codex frames the call-site-only change as a Simpler Alternative for "if implementation risk needs to be minimized further." But Codex's Recommended Direction does not actually contradict the Simpler Alternative — it just describes the same end state plus the doc and test cleanups every Hybrid path requires. There is no separate "richer" hybrid in Codex's text that the Simpler Alternative is a fallback from.

The synthesizer should fold these: the call-site-only behavior change **is** the recommended implementation shape, with the doc/test workstreams attached. There is no two-tier choice to defer to the user.

### 5. Minor: Claude additions Codex did not include

These remain valid and should survive synthesis:

- **Addendum-log entry on `skill-shape-contract.md`** noting the source-of-truth shift. Codex updates the contract body but does not require an audit trail. The contract doc has frozen anchors and is treated as a durable contract; an explicit log line is cheap and matches how the file is already maintained.
- **Discoverability mitigation for `--tracker`.** Codex covers it in `helpText()` but does not name it as a risk. With no default file, operators may not know the flag exists. The mitigation Codex already lists is sufficient; I am only flagging that the risk should appear explicitly so the implementation does not lose track of it.

### 6. Where Codex is meaningfully better than me

Beyond the three concessions above:

- Codex's Risk section flags **fixture auto-creation** as the biggest test risk and ties it to a concrete split (`setupFixture` vs an explicit-tracker variant). I had the same idea but Codex's framing is sharper.
- Codex's contract framing — "scanner is the durable enforcement surface, tracker is an optional temporary exception input" — is a cleaner way to describe the post-fix world than mine, and should land in the contract doc and `helpText()` near-verbatim.

### 7. Net merged shape

The merged plan should be:

- **Behavior change:** call-site-only gating in `scanRepo`. `parseTrackerTable` signature unchanged. Empty rows + empty errors when `trackerPath` is absent.
- **Explicit-path semantics preserved:** `tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`, `tracker_orphans`, `exempt_via`, and `migrated`-row regression promotion all stay live when `--tracker` is supplied.
- **Report shape preserved:** `ScanReport` top-level keys stable; `exempt_via` value shape stable.
- **Docs:** strip live `issues/skill-shape-migration/` references from `helpText()`, `scan-skill-shape.ts:1-19`, `.claude/workflow/skill-shape-contract.md` (lines 5 and 131), and `.claude/hooks/README.md`. Preserve every frozen citation anchor verbatim. Append one addendum-log line to the contract doc.
- **Tests:** split `setupFixture` from `setupFixtureWithTracker`; add the three new tests both sides converged on; preserve all existing explicit-tracker tests including malformed-tracker, oversized-suspension, and `migrated`-row regression promotion.
- **Verification:** `hooks:typecheck`, `hooks:verify`, `skills:scan` exit 0, `framework:verify` exit 0, no live `issues/skill-shape-migration` references in framework code, tests, or non-addendum docs.

No real fork remains. Both consultants pick Hybrid; the merged path is Codex's call-site shape with Claude's audit-trail and discoverability discipline.

## Addendum Log

- 2026-05-04: Initial independent planning position written from `planning/plan.md` and live repo context. Codex's independent position not yet read.
- 2026-05-04: Rebuttal addendum written against Codex's independent position. Conceded the `explicit: boolean` parser-signature change in favor of Codex's call-site-only gating; adopted migrated-row regression preservation and `ScanReport` shape stability as explicit constraints; flagged that Codex's "Simpler Alternative" and "Recommended Direction" describe the same path and should be merged.
