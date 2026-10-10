# Brief-5: U5 media spine (wave 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/photo-intake-optimizer-u5`
Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/media-intake/photo-intake-optimizer/plan.md`

## 1. Goal

Create the media chain spine test with stage 1 running real. Binding decision:
D13. Proves C9.

## 2. Numbered acceptance criteria

- AC1: `.claude/hooks/tests/media-intake-spine.test.ts` exists and passes under
  `bun run hooks:selftest`, with the six-stage table from the design's media chain
  spine in its header comment (owners and runs-as columns).
- AC2: stage 1 (photo intake) runs real: it invokes U1's landed `runPhotoIntake`
  on generated fixture images and asserts a current map plus managed outputs.
  No recorded replay, no hand-written map for stage 1.
- AC3: stages 2-6 are committed fixtures under
  `.claude/hooks/tests/fixtures/media-intake/`, each labelled hand-written
  stand-in, asserting shape only loosely (formats are provisional until each
  owner leaf lands and replaces its stand-in).
- AC4: one deliberate break (e.g. delete the stage-1 map assertion) turns the test
  red, then revert; no mutation score.

## 3. Read-first list

- Leaf `plan.md` decision D13 and the design's media chain spine table.
- U1's landed `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`
  (`runPhotoIntake`, map types; reuse).
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (pattern to copy: header table,
  stand-in labelling, temp-root handling, cache resets).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/hooks/tests/media-intake-spine.test.ts` (new).
- `.claude/hooks/tests/fixtures/media-intake/` (new; stage-1 real fixtures plus
  labelled stand-ins for stages 2-6).

Stage table (copy into the header): 1 photo intake (photo-intake-optimizer, real);
2 video intake (video-intake-optimizer, real ffmpeg); 3 assignment
(image-slot-assignment, checker plus manifest real); 4 mockup bundle
(mockup-asset-bundle, staging/map/bundle/adapter real); 5 video group
(mockup-video-delivery, staging/adapter extension real); 6 site publisher
(site-media-publisher, real).

Chunks landing first: U1 (real stage-1 runner). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch the optimizer, validator, checkpoint, gate, blueprints, or
  consumers: sibling units own those paths. Exception: none.
- Do not define other owners' formats: stages 2-6 stand-ins stay loose and
  labelled until each owner replaces its own. Exception: return a mismatch with
  evidence instead.
- Do not hand-write stage 1 outputs: stage 1 runs the real optimizer or the spine
  proves nothing. Exception: none.
- Restated: stay inside the two owned paths because parallel units share the lane;
  return a mismatch with evidence rather than changing scope; only a revised brief
  from A authorizes such a change.

## 6. Ordered steps

1. Test file plus fixtures: write AC1-AC3 first, watch stage-1 assertions fail
   without the runner wired.
2. Wire the real `runPhotoIntake` call with generated fixtures (AC2 green).
3. Add labelled stand-ins for stages 2-6 (AC3 green).
4. Deliberate-break check (AC4), then revert.
5. Run the section 7 command.

Advisory size: about 2 paths, under 10 turns.

## 7. Commands

Run from the worktree root only:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus targeted proof during development:
`bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts`.
A runs full criterion proof and every `checks` command separately; do not run them.

## 8. Done-when, evidence and report

Done when AC1-AC4 pass and the section 7 command is green. Commit only the owned
paths. New test file needs no cited source and no trailer. Return the commit ID
with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
