# Sub-brief U2: selection-conflict refusal in resolveChosenVariant (leaf lens-review-hub-publish, D6)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u2

## 1. Goal

Make the recorded mockup selection authoritative over a caller-supplied `chosen_variant_path`: when `orchestrator/state.md` carries `selected_artifact_path` and a supplied value (user overlay or draft-handoff input) differs, resolution must refuse the override by reporting a conflict instead of silently using the supplied path. Plan decision D6, brief done-criterion 6.

## 2. Numbered acceptance criteria

1. `resolveChosenVariant` in `.claude/hooks/infrastructure/handoff-resolver.ts` reads the recorded selection whenever it exists. When a caller-supplied `chosen_variant_path` (overlay or draft input) exists AND differs from the recorded path, resolution produces an AMBIGUOUS field keyed `chosen_variant_path` (the page-assembly surface uses `page_assembly_fidelity_source` per existing code — match that surface's existing key pattern) with a reason like `chosen_variant_path_conflicts_with_selection` naming both the recorded and supplied paths, and does NOT resolve the differing value into the draft handoff.
2. A supplied value equal to the recorded selection resolves as before (RESOLVED, recorded path).
3. No recorded selection → today's behavior unchanged (supplied path wins; glob candidates when neither).
4. The existing test 'page-assembly explicit overlay chosen variant beats the selection record' (~line 1117 of `handoff-resolver.test.ts`) is rewritten: it now asserts the conflict (AMBIGUOUS, conflict reason, draft handoff does not adopt the differing overlay path). Cited source: leaf brief done-criterion 6 — "A caller-supplied path that differs is refused" (design Q2-2a: "no caller-supplied path overrides it").
5. Add a case: overlay value equal to the recorded selection still RESOLVES.

## 3. Read-first

- `.claude/hooks/infrastructure/handoff-resolver.ts:386-481` — `confirmedChosenVariantPath`, `recordedSelectedArtifactPath`, `resolveChosenVariant`, `ChosenVariantResolution`, `applyPageAssemblyFidelityDerivation`.
- `.claude/hooks/tests/handoff-resolver.test.ts:830-1190` — selection tests, `writeSelectionState`, `dependencyRegistry`, `writeActiveWorkspaceState` fixtures.
- `.claude/hooks/infrastructure/handoff-resolver.ts` `makeField`/`AMBIGUOUS` usage (~line 450) for how conflicts are surfaced.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `handoff-resolver.ts`: extend `ChosenVariantResolution` (internal type) with an optional conflict marker (`{ recorded: string; supplied: string } | null`) or equivalent; in `resolveChosenVariant`, compute `recordedPath` unconditionally (not only when `confirmedPath` is absent); when both exist and differ, return `existingCandidates: [recordedPath]` plus the conflict marker and let `applyPageAssemblyFidelityDerivation` emit the AMBIGUOUS field with reason `chosen_variant_path_conflicts_with_selection` and the two paths in `candidates`/message. Do not set `draftHandoff.inputs.chosen_variant_path` to the differing supplied path.
- `handoff-resolver.test.ts`: rewrite the overlay-beats-selection test per criterion 4; add the equal-path case per criterion 5.

Owned paths: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`. No shared test resource. No prerequisites.

## 5. Do-not, reasons and exceptions

- Do not change the no-selection path or glob-candidate behavior — only the conflict case changes.
- Do not widen the conflict rule to non-recorded selection fields or other inputs — scope is `chosen_variant_path` only.
- Do not touch `select-mockup.ts`, blueprints, or any other consumer — other units own them.
- Field key/status conventions must match the surrounding code (AMBIGUOUS + reason string), not a new error type — the resolver report has only RESOLVED/AMBIGUOUS/MISSING.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

Reasons restated: the refusal must be narrow (recorded selection vs supplied path only), surface through the existing report shape, and leave every other resolution path untouched.

## 6. Ordered steps

1. Read the code and tests; rewrite the named existing test to expect the conflict refusal (red first — run it and capture the failure showing today's overlay-wins behavior).
2. Implement the conflict branch.
3. Add the equal-path test.
4. Run the changed-tests command and the targeted test file; paste results.

Advisory size: 2 files, under 30 turns.

## 7. Commands

```bash
export AKROGON_BASE=e077b26b850e1f83bc53cf3be1a7e827193283c1
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u2
bun install
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/handoff-resolver.test.ts
```

## 8. Done-when, evidence and report

Criteria 1–5 hold with pasted test output (red-before on the rewritten test, green after). Commit on the worktree HEAD with a conventional message; a commit changing the existing test file needs a `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts <source and reason>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
