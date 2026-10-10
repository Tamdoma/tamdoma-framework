# Worker brief u7 — spine stage 5 (plan U7, D10)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D10 verbatim). Lane HEAD carries U1 (staging/adapter), U4 (probe), and U5's committed recording under `.claude/hooks/tests/fixtures/mockup-video/` (delivery/, recordings/, evidence/mockup-video/walk.json, README.md). Brief done-criteria 8-9.

## 1. Goal

`media-intake-spine.test.ts` gains the real stage 5 — recorded builder replay, then the real staging extension and adapter on the video group — and the `stage-5-video-group.standin.json` stand-in is deleted.

## 2. Numbered acceptance criteria

1. The STANDINS entry `{file: 'stage-5-video-group.standin.json', owner: 'mockup-video-delivery'}` and the fixture file are removed; the stage-6 stand-in stays.
2. Stage 5 test block (one `test(...)` mirroring the stage-4 describe): replays the committed recordings — per stage dir, `session.json` exists, dispatch `skill` matches the recorded stage, `checkChildTier` passes against the skill's SKILL.md frontmatter pin (same `skillPin` idiom stage 4 uses), and the b1/b2 transcripts contain zero binary Write/Edit under declared output windows (reuse the stage-4 `BINARY_WRITE_EXTS` scan logic if it's exported/factored in the test file, else a local equivalent).
3. The recorded delivery replays through the real chain in a temp spec root: copy the committed `delivery/media/` tree into the root's `.spec/shared/business/media/`, run real `stageMockupBundle(specRoot, outDir)`, assert `assets/provenance.json` `video_groups[]` carries both `bg-loop` (background) and `intro-clip` (content) with the committed hash-bound members; run real `resolveReviewedBundle` and assert every group's member bytes verify and `text_alternative`/`captions[].srclang|label` are present where seeded.
4. The recorded pages' video references resolve: for each recorded HTML page in `delivery/pages/`, every `src|data-src|poster|<source src>|<track src>` local ref (the file's own `pageAssetRefs` helper already in the test file) names a staged `delivered_path`; `data-video-role`/`data-use-id` attributes are present per seeded use (`bg-loop` background, `intro-clip` content); `<track kind="captions">` appears on the content video; no `use_id` appears in an `images[]` context (assert by content scan of the recorded page/assignments artifacts if present, or the provenance/`video_groups` vs `files[]` kind check — no `video`-file delivered path has `kind` image/photo).
5. `bun run hooks:selftest` stays green (the spine test runs inside it).
6. Keep the test-file header table accurate: stage 5 row now describes the real stage (update the comment lines 4-20 — stage 5 "runs as" text stays; the "Stages 5-6 remain labelled hand-written stand-ins" line becomes stage 6 only).

## 3. Read-first list

- `.claude/hooks/tests/media-intake-spine.test.ts` — stage-4 block (:636-910) is the pattern: `readMockupSession`, `readMockupTranscript`, `skillPin`, `copyInto`, `pageAssetRefs`, staging + adapter calls.
- `.claude/hooks/tests/fixtures/mockup-video/` — `delivery/` (media tree + staged assets + pages), `recordings/<stage>/session.json|transcript.jsonl`, `evidence/mockup-video/walk.json`, `README.md`.
- `.claude/skills/_shared/scripts/mockup-bundle.ts` (landed `video_groups` API).
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/media-intake-spine.test.ts`, deletes `.claude/hooks/tests/fixtures/media-intake/stage-5-video-group.standin.json`. Nothing else.

Interfaces (landed): `stageMockupBundle`, `resolveReviewedBundle` returning `{files, video_groups}`; `checkChildTier`, `extractFrontmatter`, `TranscriptEntry` already imported in the file.

## 5. Do-not, reasons and exceptions

- Do not modify any committed recording or fixture under `fixtures/mockup-video/` — replay consumes them read-only. Exception: a fixture that is itself broken on its own terms comes back as a mismatch.
- Do not edit `mockup-bundle.ts` or the probe — landed units. Exception: revised brief.
- Do not weaken an assertion to make the stage pass; a real failure returns as evidence. Exception: revised brief.
- Do not touch the stage-6 stand-in or other stages. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read the stage-4 block and the committed fixture layout.
2. Write the stage-5 test + delete the stand-in + STANDINS entry.
3. Run `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` to green; then the changed-tests command.
4. Commit (test-file changes carry `Test-Change:` trailers: `media-intake-spine.test.ts` — stage 5 added, existing expectations unchanged; the deleted stand-in names its replacement).

Advisory size: 1 file + 1 deletion, under 40 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts
```

## 8. Done-when, evidence and report

Stage 5 real and green, stand-in deleted, pasted outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
