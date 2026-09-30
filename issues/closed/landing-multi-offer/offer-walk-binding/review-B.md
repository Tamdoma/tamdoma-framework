# Review B: offer-walk-binding

Verdict: **fix**

- Base: `633e9b22046d03d2540198eac737f433f8005951`
- Reviewed head: `b34bdc4e308058e10149981cbe7c12e58906751c`
- Worktree: clean before and after verification.
- Initial review, blind. No peer review read or peer contacted. No debate artifacts exist on this `debate: no` leaf.

## Fixes

### F1: Accepted offer slugs collapse to another offer's `[project_slug]` paths

Done criteria 2 and 4 require paths to use the bound value and accept `^[a-z][a-z0-9-]*$`. `draft()` forwards the validated binding as `project` (`handoff-resolver.ts:886-896`), but `interpolatePattern()` still collapses consecutive hyphens and removes trailing hyphens (`handoff-resolver.ts:256-263`). Consequently `offer-a`, `offer--a`, and `offer-a-` are distinct accepted bindings that all resolve `[project_slug]` to `offer-a`. The literal `project_slug` input still contains the original binding. This breaks offer isolation and makes path identity disagree with handoff identity.

Reproduced against the real exported `draft()` in a temporary project, using its supported explicit blueprint context:

```ts
const input = {
  skillName: 'dev-build-astro', mode: 'blueprint', blueprint: 'explicit-context',
  blueprintPhases: [], projectBinding: 'offer_slug', workspace: 'landing-pages',
  blueprintBindings: { offer_slug: 'offer--a' },
  manifest: { required: [
    { key: 'slug_path', type: 'path', description: 'Bound slug path' },
    { key: 'project_slug', type: 'string', description: 'Bound identity' }
  ] },
  dependencyRegistry: { input_producers: {
    slug_path: { output_path_pattern: '/.spec/[project_slug].md' }
  } },
  fileExists: () => true
};
draft(input).draft_handoff.inputs;
// { slug_path: '/.spec/offer-a.md', project_slug: 'offer--a' }
```

The same reproduction with `offer-a-` returned path `/.spec/offer-a.md` and identity `offer-a-`. Both values pass the shared exported pattern. Preserve accepted bound identities in both placeholders while retaining current unbound behavior. Add an agreement test covering consecutive and trailing hyphens. The present tests use only canonical single-hyphen slugs and miss this failure.

### F2: Project conflict checking misses original phase inputs and non-required project inputs

Done criterion 3 requires refusal when any existing, overlay, or programmatic project value differs from the binding. `resolveImmediateEntry()` checks the merged draft rather than the original phase inputs (`handoff-resolver.ts:738-742`). `createDraftHandoff()` merges existing inputs over phase inputs (`handoff-resolver.ts:621`), so an agreeing existing value hides a conflicting programmatic value.

Reproduction through real `draft()`, with `offer_slug: offer-a`, `projectBinding: offer_slug`, explicit empty phases, and a required string `project_name`:

```ts
phaseInputs: { project_name: 'offer-b' },
existingHandoff: {
  $schema: 'handoff-v1', id: 'existing', mode: 'blueprint',
  skill: 'dev-build-astro', inputs: { project_name: 'offer-a' }
}
```

Actual result: `RESOLVED`, with `project_name: offer-a`. Expected: `PROJECT_BINDING_CONFLICT` for the original `offer-b` phase input.

The same rule is bypassed when a supplied project key is not an active required manifest entry. With an optional string `project_slug` and `userOverlay: { inputs: { project_slug: 'offer-b' } }`, the bound `offer-a` draft returns `RESOLVED` with `project_slug: offer-b`. Only required entries reach the new check, and `applyRemainingOverlayInputs()` copies the optional conflicting value afterward (`handoff-resolver.ts:858-867`). Existing and phase inputs absent from the active required list likewise remain in the draft without checking.

Check each supplied source independently before merging, and enforce the shared project conflict rule on supplied project keys regardless of required-entry status. Add regressions for an agreeing existing value masking a conflicting phase input, and for supplied non-required project keys. Existing conflict tests exercise one source at a time with a required key.

## Verification

- Independently ran `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/walk-receipt.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`: **121 pass, 0 fail**, 556 assertions, 20.26 seconds.
- The four temporary-project resolver reproductions above ran successfully and printed the incorrect results. They invoke the unit under review directly without mocking it. Temporary projects were removed.
- Relied on the implementation report's green `hooks:typecheck`, `hooks:parity`, `contracts:verify`, `hooks:selftest` (1970 pass), and `hooks:verify` evidence at the unchanged reviewed head. No code changed and no concern calls for repeating the full suite.
- Traced entry through the real CLI, lease, `withProgression`, and `enterBlueprintChecked`. The replay suite verifies invalid bindings, completion receipts, refusal on an unwritable receipt directory, repeated walks, and extension reset against written files.
- D6's final-advance retention is necessary for completion receipts. Intermediate record deletion remains the plan's explicit L1 limitation. Receipt contents include workspace step commits as required by criterion 5.
- D10 matches the live manifests: Astro and analytics expose project identity, Astro's component-build subroutine exposes project paths, and deploy has no project surface.
- Opened the affected documentation through `docs/reference-index.md`: hook/workflow area pointers, phase lifecycle, input manifests, state-and-modes, blueprint selection, shared extension selection, and the landing blueprint. No previously documented behavior changed; the new later-offer command is valid. No `AREA.md` appears in the diff.

## Nits and unresolved questions

None. F1 and F2 are reproducible contract violations, not uncertainty or additional debate criteria.

## Repair round 1 re-check (2026-09-30)

Verdict: **ready**

- Repair base / prior reviewed head: `b34bdc4e308058e10149981cbe7c12e58906751c`
- Reviewed repair head: `37ca7c8d231cb6d030451097d692de0b79b553c5`
- Scope: only the repair diff in `handoff-resolver.ts`, its tests, and the two checksum entries. Worktree remained clean.

F1 resolved: `draft()` carries the validated bound value into interpolation, and `[project_slug]` now preserves it exactly. The new regression checks both `[project]` and `[project_slug]` for `offer--a` and `offer-a-`. Unbound interpolation retains its existing normalization.

F2 resolved: the shared conflict sweep checks existing handoff, overlay, original effective phase inputs, and literal binding values before the draft merges sources. It runs independently of required-entry status and uses the phase identity resolved by `resolveDraftIdentity()`. Regressions cover a conflicting phase value hidden by an agreeing existing value, optional and undeclared project keys, agreeing optional values, and an inferred active phase with conflicting inputs.

Verification:

- Independently ran `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`: **66 pass, 0 fail**, 181 assertions.
- Independently ran `bun run hooks:typecheck`: exit 0.
- `git diff --check` for the repair: exit 0. Both changed checksum entries match the corresponding files' SHA-256 hashes.
- The repair report records green parity (17/17), contracts, selftest (1974/0), and `hooks:verify` on the reviewed repair head. No missing evidence or remaining concern requires another full-suite run.
- No documented behavior changed in the repair. No `AREA.md` changed.

No new defect introduced by the repair, remaining Fix, Nit, or unresolved question.

## Merge verification (2026-09-30)

- Remote and target: `origin/main`, fetched at `633e9b22046d03d2540198eac737f433f8005951`.
- Prior reviewed and post-rebase head: `37ca7c8d231cb6d030451097d692de0b79b553c5`. `git rebase origin/main` reported the branch already up to date. No conflict or code change.
- Refreshed `AKROGON_BASE` from post-rebase `akrogon config`: `633e9b22046d03d2540198eac737f433f8005951`.
- Worktree clean. No outstanding scoped code changes to commit.

Every configured blocking check ran on this head:

| Check | Command | Result |
|---|---|---|
| parity | `bun run hooks:parity` | 17 pass, 0 fail, exit 0 |
| contracts | `bun run contracts:verify` | `contracts: ok`, exit 0 |
| test | `bun run hooks:parity && bun run contracts:verify` | 17 pass, contracts ok, exit 0 |
| test_changed | `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | Base exported as above, 17 pass, contracts ok, exit 0 |
| selftest | `bun run hooks:selftest` | 1974 pass, 0 fail, 11194 assertions, 127 files, 83.40 seconds, exit 0 |

Contract verification emits the previously reported `test-audit-backlink-portfolio` manifest warnings. No configured advisory commands and no new blocking finding.

Push confirmed: `git push origin HEAD:main` exited 0 and advanced remote main from `633e9b220` to `37ca7c8d2` with a fast-forward. Pushed head: `37ca7c8d231cb6d030451097d692de0b79b553c5`.
