# Brief U6: repair review-B F1 + F2 (bound slug fidelity, conflict sweep)

## 1. Goal

Repair the two `fix` findings in `review-B.md` (same folder as this brief) per plan notes R-D1 and R-D2, without weakening criteria or failing tests. Both defects live in `.claude/hooks/infrastructure/handoff-resolver.ts`; regressions land in its test file.

## 2. Numbered acceptance criteria

1. F1: bound drafts with `offer_slug` `offer--a` and `offer-a-` resolve `[project_slug]` to the exact bound value (`offer--a`, `offer-a-`), while `[project]` already does; unbound drafts slugify exactly as today (existing fallback test stays green unchanged).
2. F2a: a conflicting original phase input (`phaseInputs.project_name: 'offer-b'`) masked by an agreeing existing value throws `PROJECT_BINDING_CONFLICT`.
3. F2b: supplied non-required project keys are enforced: conflicting overlay/existing/phase values for optional or undeclared `project_name`/`project_slug` throw `PROJECT_BINDING_CONFLICT`; agreeing values pass through.
4. All 62 existing `handoff-resolver.test.ts` tests plus the new regressions pass; `bun run hooks:typecheck` and the section 7 command pass.

## 3. Read-first list

- `review-B.md` F1/F2 (reproductions included; re-run them as red proof before fixing).
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `interpolatePattern` (l.256), `boundProjectValue`, `draft()` normalization, `createDraftHandoff` merge (l.621), `resolveImmediateEntry` project block, `applyRemainingOverlayInputs`, `effectivePhaseInputs`.
- Plan R-D1/R-D2 (appended 2026-09-30): the exact repair contracts to implement.
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Chunks that must land first: U1-U5 (all landed in this worktree). Paths this unit owns: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`. Shared test resource: none.

Repair contracts (names byte-exact):

```ts
interface ResolverInput { boundProject?: string; /* rest unchanged */ }
// interpolatePattern: projectSlug = input.boundProject ?? slugify(project) as today
// draft(): projectInput carries project: bound AND boundProject: bound; unbound omits both additions
// draft(): single pre-resolution sweep when bound !== undefined — for each key of
//   project_name/project_slug, assertProjectBindingAgrees over existingHandoff.inputs[key],
//   userOverlay.inputs[key], effectivePhaseInputs(input, blueprintContext)[key],
//   blueprintContext.blueprintBindings[key] (each only when hasValue)
// resolveImmediateEntry project block: keep position and source, reduce to writing the bound
//   value (detection now lives in the sweep); keep the excluded/skipped early return
```

`hasValue`, `assertProjectBindingAgrees`, `effectivePhaseInputs`, `PROJECT_BOUND_KEYS` already exist; reuse them. `boundProject` is the validated bound value (pattern check stays where it is).

## 5. Do-not, reasons and exceptions

- Do not change the slug pattern text or entry validation: the pattern is locked in criterion 4; `offer--a` stays accepted and must now survive end to end. Exception: none.
- Do not alter unbound resolution by one byte: criterion 2's unchanged fallback is acceptance-tested. Exception: none.
- Do not enforce conflicts for keys with no supplied value: absent inputs stay absent. Exception: none.
- Do not touch any other production or test file, and do not touch `.claude/hooks/checksums.json`: A regenerates checksums after landing. Exception: none.
- Do not weaken existing tests to fit the repair: all 62 stay green as written. Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: locked pattern, byte-identical unbound behavior, no absent-key enforcement, owned files only, no checksums, no test weakening, without a revised brief.

## 6. Ordered steps

1. Reproduce (AC1-AC3): run review-B's F1/F2 reproductions against the landed code; paste the incorrect outputs as red proof.
2. `handoff-resolver.test.ts` (AC1-AC3): add the agreement test (consecutive/trailing hyphens on both placeholders) and the two F2 regressions; show red.
3. `handoff-resolver.ts` (AC1-AC3): `boundProject` provenance plus slug preservation (R-D1); pre-resolution sweep plus simplified write block (R-D2); show green.
4. Run the full targeted file, `bun run hooks:typecheck`, and the section 7 command.
5. Commit only the two owned files.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted red proof, green runs, and command output. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
