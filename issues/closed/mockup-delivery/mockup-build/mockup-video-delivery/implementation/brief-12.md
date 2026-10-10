# Worker brief u12 — harden contract, longer clips, re-record, re-verify (criteria 2-4)

Leaf: mockup-video-delivery. Lane HEAD carries everything including the current three-use fixture. The U6 Playwright spec found the recorded builder output violates `kit/video-playback.md` on three points:

1. **pause persistence**: variant-01's background controller calls `video.play()` on every IntersectionObserver re-entry — no user-pause flag, so a visitor pause is lost (contract violated).
2. **denial affordance**: variant-01's `play()` rejection path is an empty catch — no controls, no play button; variant-02 shows a `<button id="bg-toggle">` unconditionally (always visible, and it lacks a `data-video-toggle` marker the spec asserts).
3. **clip length**: content/silent clips are ~1.0s, so play-progress assertions can't observe playback before the clip ends — content and silent-tour cases fail on duration alone.

## 1. Goal

Make the recorded output genuinely satisfy D4: pin a verbatim controller in the contract, re-record, re-run spec + spine to green. Brief criteria 2, 3, 4, 8.

## 2. Numbered acceptance criteria

1. `kit/video-playback.md` background section gains a verbatim reference controller (one fenced script builders may adapt but whose required behaviors are non-negotiable): deferred `data-src` binding on first on-screen entry only when `matchMedia('(prefers-reduced-motion: reduce)')` is false; `userPaused` flag set on user `pause()`/toggle, checked before any `play()` call so a visitor pause persists across re-entry; `play()` rejection → `video.setAttribute('controls','')` AND reveal a `<button data-video-toggle hidden>` affordance. Content section states `controls preload="metadata"` + `<track kind="captions">` + never `autoplay`/`muted`. Keep it short — one script block, behavior bullets.
2. The builder-facing lines in `build/variant-builder.md`, `build/page-builder.md`, `phases/whole-skill-page-mockups.md` that currently paraphrase the contract instead point at the verbatim controller ("use the contract's reference controller for background video"). Minimal edits.
3. `record-mockup-video.ts`: bump generated clip durations — content (`intro-clip`) and `silent-tour` to ≥4s (bg can stay ~1-2s; it loops anyway). Assertions unchanged.
4. Re-run `bun .claude/workflow/scripts/record-mockup-video.ts` (fresh rebuild from HEAD) to completion; commit script+contract+doc edits and the regenerated `fixtures/mockup-video/` tree.
5. Then verify downstream: run `MOCKUP_VIDEO_PROOF_DIR=$PWD/.temp/mockup-video-e2e MOCKUP_VIDEO_WALK_JSON=<repo>/​.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --trace=on --output=$PWD/.temp/mockup-video-e2e/output` — all tests must pass or skip only where genuinely inapplicable. If the spec still fails on markup, iterate ON THE CONTRACT/SEED and re-record (the spec is the acceptance — do not edit it to pass; a spec assertion that is itself wrong vs the contract is a mismatch to report).
6. Run `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` — if it fails only because it hard-codes the previous recording's emitted structure (e.g. `aria-describedby` vs literal text, use list), fix those assertions to match the new recorded evidence and cite the recording as the source in the `Test-Change:` trailer. If it fails because the recording violates the contract, re-record instead.
7. `bun run hooks:selftest` green before you finish.

## 3. Read-first

- `.claude/skills/design-create-mockup/kit/video-playback.md` (current contract)
- The U6 spec `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` (what's asserted — the acceptance)
- `.claude/workflow/scripts/record-mockup-video.ts` (seeds + assertions to extend)
- `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/*.html` (current emitted markup — the violations to eliminate)
- `.claude/hooks/tests/media-intake-spine.test.ts` stage-5 block
- `<skill-folder>/ponytail.md`

## 4. Change list

Owns: `kit/video-playback.md`, the three builder-instruction docs, `.claude/workflow/scripts/record-mockup-video.ts`, `.claude/hooks/tests/fixtures/mockup-video/**` (regenerated), and only-if-needed spine assertion updates in `.claude/hooks/tests/media-intake-spine.test.ts`.

## 5. Do-not, reasons and exceptions

- Do not edit `mockup-video-playback.spec.mjs` to make failures pass — it's the acceptance; if an assertion is genuinely wrong vs the contract return it as a mismatch. Exception: none.
- Do not hand-patch recorded output. Exception: none.
- Do not weaken the spec's expectations in the contract either — contract may only add/pin required behaviors, never drop the reduced-motion/persistent-pause/denial semantics. Exception: revised brief from A.
- Do not change the probe (`playback-probe.mjs`) or `review-variants.mjs`. Exception: revised brief.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Contract verbatim controller + builder pointer lines.
2. Recording script clip-length bump.
3. Re-record to completion (detached + log + poll; ~12+ min).
4. Run the spec; if red, diagnose contract-vs-recording; iterate.
5. Spine test; selftest; commit (fixture changes: `Test-Change: .claude/hooks/tests/fixtures/mockup-video/ <re-recorded evidence under hardened contract>`; spine assertions if touched get their own trailer).

Advisory: contract + script + re-record + 2 verification runs, under 80 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
bun .claude/workflow/scripts/record-mockup-video.ts
MOCKUP_VIDEO_PROOF_DIR=$PWD/.temp/mockup-video-e2e MOCKUP_VIDEO_WALK_JSON=$PWD/.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --trace=on --output=$PWD/.temp/mockup-video-e2e/output
bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts
bun run hooks:selftest
```

## 8. Done-when

Spec green on the re-recorded fixture, spine green, selftest green, recording evidence committed. Pasted outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
