# Sub-brief U4: video intake approval gate + blueprint step

## 1. Goal

New `.claude/hooks/validation/validate-video-intake.ts` exporting
`evaluateVideoIntakeGate(state)`, wired beside the photo gate at
`hook-state-checkpoint.ts:306` (plan D11), the info-gathering step text in the
four blueprints (D13), and
`.claude/hooks/tests/validate-video-intake.test.ts` proving hold semantics
through the real `resolveCheckpointGate({action:'approve'})` path.

## 2. Numbered acceptance criteria

- AC1 (C3/C4/C5-hold): in each of the four blueprints (`local-business-website`,
  `national-brand-website`, `ecommerce-website`, `advertising-landing-page`),
  `approveCheckpoint` at `info-gathering` refuses when: the map is missing,
  unparseable, `recipe_version` stale, a use's source hash or output hash
  mismatches live bytes, a caption file's hash mismatches, a managed-tree file
  is unlisted, or `video-uses.json` gained a use absent from the map.
  An empty-intake result (no sources, no uses, no holds) passes like photos.
- AC2 (C5-hold): every unresolved `holds[]` entry becomes one triage problem
  (leftover kind, location `use_id`, obligation `video-intake-convert`,
  evidence reason+remedy, evidence_revision = source hash); open/fix
  disposition blocks approval; operator `proceed`/`accepted` disposition
  passes it (residue rule T4-wide).
- AC3 (C6-hold): because the optimizer already drops stale reviews into
  `holds[]`, the gate needs no review logic — prove via a map fixture with a
  missing-review hold that approval blocks until the triage answer is
  recorded, and passes after it.
- AC4 (C4-hold): an image-subtitle hold and an oversize-output hold block
  identically through the same triage path.
- AC5 (blueprint text): the four blueprint info-gathering steps gain one
  paragraph mirroring the existing photo sentence — declare
  `video-uses.json` from the brief (`role` may be `uncertain`), run
  `bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root
  <project>` after the photo optimizer, checkpoint approval refuses without a
  current complete result, holds go through residue triage with their named
  remedies, and listening reviews are recorded into `video-uses.json` before
  rerunning the optimizer.

## 3. Read-first list

- `.claude/hooks/validation/validate-photo-intake.ts` — mirror wholesale
  (parseMap, sha256File, walkSourceFiles, leftoversFor, gate shape).
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — exported
  `VIDEO_USES_REL`, `SOURCE_VIDEOS_REL`, `MANAGED_VIDEOS_REL`, `VIDEO_MAP_REL`,
  `RECIPE_VERSION`, `VideoMap`/`VideoHold` types; lazy-require pattern.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:290-330` — the photo
  call site to mirror.
- `.claude/hooks/tests/validate-photo-intake.test.ts` — test shape to copy.
- `.claude/workspaces/website/blueprints/local-business-website.md:640-660`
  (and the same step in the other three blueprints).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns ONLY:
- `.claude/hooks/validation/validate-video-intake.ts` (new)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (the D11 hunk only)
- `.claude/hooks/tests/validate-video-intake.test.ts` (new)
- `.claude/workspaces/website/blueprints/{local-business-website,
  national-brand-website,ecommerce-website}.md` and
  `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
  (the step-4 paragraph only)

Interfaces:
- `evaluatePhotoIntakeGate(state)` returns `{approved: true} | {approved:
  false; message}`; mirror the export and call shape. Obligation id
  `video-intake-convert`, phase `info-gathering`, blueprint set = same
  `PHOTO_INTAKE_BLUEPRINTS` (reuse the exported constant rather than
  duplicating if it is exported; else mirror the four names locally as
  `VIDEO_INTAKE_BLUEPRINTS`).
- `buildTriageProblems({leftovers, gateFindings: [], unrunChecks: [],
  hardBreaks: []}, {phase})`, `applyTriageProblems(state, ...)`,
  `triageProblemId('leftover', location, obligation, evidence_revision)`,
  `residueDisposition(state, id, readResidueFreshness())`.
- For use-membership staleness compare declared `uses` and `holds` in the map
  against `video-uses.json` use_ids plus unlisted source files under
  `SOURCE_VIDEOS_REL` (walk it; a source absent from the map is stale).
- Tests stage a temp spec root (mkdtempSync), write map/uses/videos bytes,
  and drive the real gate call; reset any repo-root cache per the
  operator-photos-repo-root-cache lesson if the module under test reads
  `repoRoot()` (the photo test shows how).

## 5. Do-not, reasons and exceptions

- Do NOT change `evaluatePhotoIntakeGate` or its call — regression.
- Do NOT add review-field validation to the gate — the optimizer owns that
  binding (D2/D9); the gate only maps `holds[]` to triage.
- Do NOT let an empty use+source set with holds pass — holds always triage.
- Do NOT edit other blueprint steps or unrelated doc text.
- Restating: conflicts are a mismatch return with evidence; the exception is
  a revised brief from A.

## 6. Ordered steps

1. Write the validator mirroring the photo gate (map parse via the optimizer's
   types by lazy require; refuse missing/invalid/stale; sync leftovers from
   `holds[]`; read dispositions; block on open/fix).
2. Wire the call in `hook-state-checkpoint.ts` beside the photo gate: when the
   photo result approves and blueprint is in the set and phase is
   info-gathering, also require `evaluateVideoIntakeGate(state).approved`;
   return the same invalid-gate shape on refusal.
3. Add the blueprint paragraph to all four files.
4. Write the test file (temp spec root, real gate path) and run
   `bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts`.
5. Run section 7.

Advisory size: ~6 files, under ~40 turns.

## 7. Commands

```bash
AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5 \
bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts && \
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run from the worktree root. NOTE: `bun run` may fail under system bun 1.4.2
(pinned-runtime postinstall 404); use `node_modules/.bin/bun` for the `bun
run` steps if so. Report any red that is not yours with output.

## 8. Done-when, evidence and report

ACs green, commit lands in your worktree, then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
