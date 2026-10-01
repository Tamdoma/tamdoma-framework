# Brief R1: repair review-B F1 and F2

## 1. Goal

Fix the two precedence defects review B traced in `handoff-resolver.ts` at head `469f9368e`, per the repair notes in `plan.md`. F1: strategy binding uses overlay-first client order while handoff resolution uses existing-first, so a resumed distill handoff can read one client's audit and write another client's folder. F2: binding runs before overlay application, so an unused phase template throws even when the overlay supplies a concrete strategy path. Refines plan D3 and D9. No criterion is weakened.

## 2. Numbered acceptance criteria

1. F1: with existing inputs `{scope: distill, client_slug: acme}`, overlay `{client_slug: globex-corp}`, the real distill phase template, and workspace `website`, `draft()` returns `client_slug: acme` and `strategy_output_path` bound to `.../acme/distilled/`. Handoff client and path client agree.
2. F1b: when the explicit `clientSlug` param and the handoff-derived client both exist and differ, `draft()` throws `STRATEGY_BINDING_CONFLICT` instead of returning a mismatched handoff.
3. F2: with the real `information-architecture` contribution template as phase inputs and overlay `{strategy_path: <concrete distilled path>}` without any `client_slug`, `draft()` returns RESOLVED with the concrete value. No throw.
4. Existing behavior kept: all six committed tests in `strategy-output-relocation.test.ts` still pass unchanged in intent (explicit-only matrix, three rejection cases, discovery, scan). Unresolved placeholders in the selected effective value still throw.
5. `bun run hooks:typecheck` passes for the touched file.

## 3. Read-first list

- `.claude/hooks/infrastructure/handoff-resolver.ts` (interpolation, `resolveStrategyClientSlug`, `applyStrategyPathBinding`, both call sites in `draft()`, `resolveImmediateEntry` precedence)
- `.claude/hooks/tests/strategy-output-relocation.test.ts` (existing helpers `loadStrategyTemplates`, `draftStrategy`)
- `.claude/workflow/orchestrator/handoff-drafting.md` (existing-handoff first precedence)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/strategy-output-relocation/review-B.md` (F1 and F2 traces, copy the failing inputs from there)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: the existing `STRATEGY_BINDING_CONFLICT` throws and the field/action patch loop in `applyStrategyPathBinding`.

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Paths owned: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/strategy-output-relocation.test.ts`, `.claude/hooks/checksums.json` (surgical entries for those two files only).

Chunks that must land first: none. Single repair unit; no parallel worker shares these files.

Repair shape (smallest coherent change):

- Remove the pre-resolution `applyStrategyPathBinding` call in `draft()`; call binding once after `applyRemainingOverlayInputs`, against the effective values in `draftHandoff.inputs`.
- Resolve the binding client from the post-resolution handoff: `draftHandoff.inputs.client_slug`, else `blueprintBindings.client_slug`, else explicit `input.clientSlug`. Phase-input and existing clients are already merged into `draftHandoff.inputs` by then. Throw `STRATEGY_BINDING_CONFLICT` when explicit and handoff-derived clients both exist and differ.
- Keep `interpolateStrategyPathValue` throws (missing client, missing workspace, leftover token) and the resolved-field plus verification-action patch loops, including the concrete-over-template sync branch.
- Add two committed regressions mirroring the review-B traces: F1 with existing-plus-overlay conflict resolving to the existing client in both fields; F2 with concrete overlay over the real contribution template and no client. Extend the existing test helpers rather than adding files.

Surgical checksums via exported `generateChecksum` for the two touched files only. No full regen.

## 5. Do-not, reasons and exceptions

- Do not change binding for non-strategy keys. Reason: blast radius; redirect templates must keep passing. Exception: none.
- Do not weaken any done-criterion or existing test intent. Reason: repair must not hide regressions. Exception: revised brief from A.
- Do not touch the discovery Nit (review-B F3); Nits get no separate work. Reason: check.fix scope is Fixes only. Exception: none.
- Do not edit extension, skill, or discovery files. Reason: the defects are resolver-only. Exception: revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.

Restated: strategy keys only, no weakened tests, no Nit work, three files only, mismatch goes back to A.

## 6. Ordered steps

1. Reproduce F1 and F2 from the review-B traces against the current lane code and confirm the failure modes (AC1, AC3).
2. Move binding to a single post-overlay pass with effective-client resolution plus explicit-conflict throw (AC1-AC4).
3. Add the two regressions to the existing test file (AC1, AC3).
4. Run the new-test file plus Commands plus typecheck; confirm the six prior tests still pass (AC4, AC5).

Advisory size: about 3 files and under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root. This is the only suite command for this unit. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold and the Commands section passes, with before (reproduced failure) and after (green) evidence for each fix.

Report links F1 and F2 to their regression test names and evidence. No end-to-end artifact needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
