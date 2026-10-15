# Brief W2-U5: media-intake-spine + composition-spine cost trim

Worktree: /home/ivan/.akrogon/worktrees/framework/hook-replays-u5
Leaf plan: `plan.md` decisions D5, D7 — binding facts copied below.

## 1. Goal

Cut `media-intake-spine.test.ts` (~10.1 s) and `composition-spine.test.ts` (~3.4 s) by removing duplicate expensive replays while keeping each real boundary once: real ffmpeg encode/probe once, real astro build once per file, ISA assign/check CLI runs only where the wire shape is the subject. Do not drop assertion coverage silently — every cut maps to a surviving test.

## 2. Acceptance criteria

1. `media-intake-spine.test.ts`: keep one real ffmpeg encode + ffprobe + map-entry case (U5 stage-2 is the canonical one — recorded verdict replay through `runVideoIntake`); keep `sharp` photo case (it is the photo pipeline's only real transform); collapse repeated `bun <ISA_SCRIPT> assign|check` respawns: one assign + one check + one recorded-verdict replay per mechanism (gap detection, recheck-after-fix, re-audit stability — three mechanisms max); drop `verify-composition-coverage.js` node respawns that re-assert what the ISA check already proves, keeping one. Target ≤ ~5 s.
2. `composition-spine.test.ts`: keep the single real `astro build` + page-map-writer case once; where two cases build the same fixture to assert different details of the same output, merge assertions into the single build; keep each distinct checker script's first real run, drop repeats of the same script+input pair. Target ≤ ~3 s.
3. Coverage mapping: every deleted spawn/case maps to the surviving test asserting the same outcome; recorded media verdict replays (judge stubs) stay as-is — they are the cheap layer.
4. No fixture deletions (W3-U7). `fixtures/media-intake`, `fixtures/video-intake` are shared with other leaves — do not touch.
5. One deliberate break per file shown red (e.g. remove a produced map entry → the kept ffmpeg case's map assertion red), reverted, recorded.

## 3. Read-first list

- `.claude/hooks/tests/media-intake-spine.test.ts` (whole file; spawns at :123 :185 :210 :350 :399 :483 :546 :593 :601 :608 :1107 :1287)
- `.claude/hooks/tests/composition-spine.test.ts` (whole file; astro build ~:1610, page-map writer ~:1606, 8 checker spawns)
- The scripts they invoke: `.claude/hooks/tests/fixtures/media-intake/` ISA pack, `dev-build-astro/scripts/verify-composition-coverage.js`, the page-map writer path the file names
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/tests/media-intake-spine.test.ts`
- `.claude/hooks/tests/composition-spine.test.ts`

No product changes. Shared resources: `fixtures/media-intake/`, `fixtures/video-intake/` (read-only; video-intake is shared with the video-fixtures leaf — record what you still read for W3-U7).

Must land first: nothing.

## 5. Do-not, reasons and exceptions

- Do not mock ffmpeg/ffprobe/astro — the brief keeps real boundaries real; the cut is duplicate invocations, not the boundary.
- Do not delete fixture files; record what stays referenced.
- Do not weaken assertions — merge, don't drop; a mechanism with no surviving assertion is a coverage loss and returns as mismatch evidence.
- Restated: scope expansion is a mismatch returned to A with evidence.

## 6. Ordered steps

Advisory: 2 files, under 40 turns.

1. Inventory each spawn's mechanism (encode+probe, assign, check, verify, build) and which assertions ride each run.
2. Merge/trim per criteria; verify each surviving run still asserts what the deleted ones asserted.
3. Green both files; deliberate breaks; time them.
4. Report fixture paths still read.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules absent.
- `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` (needs ffmpeg/ffprobe on PATH — verify availability first with `which ffmpeg ffprobe`; if absent, that's an environment blocker to report, not work around)
- `bun test ./.claude/hooks/tests/composition-spine.test.ts`

## 8. Done-when, evidence and report

Green both files at targets; coverage mapping; fixture-read list; deliberate-break evidence. Commits carry `Test-Change: <path> hook-replays plan W2-U5` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
