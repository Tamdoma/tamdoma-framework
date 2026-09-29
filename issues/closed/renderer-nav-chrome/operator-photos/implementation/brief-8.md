# Brief-8: operator-photos end-to-end test (U8)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u8`

## 1. Goal

Implement plan D11 and brief criterion 9: `operator-photos-e2e.test.ts` runs the photo gate (canned skip and canned supplied set), the canned placement lane, render, and audit on a fixture network of three sites plus a read-only peer, asserting every listed outcome.

## 2. Numbered acceptance criteria

1. The test builds a fixture network (three affected sites plus one read-only peer) with a run root under the OS temp dir via `mkdtempSync(join(tmpdir(), ...))`, runs the gate with a canned `skip`, and asserts drop folders exist only for affected sites and the skip build dist is byte-identical to a no-gate build dist. Verified by the test passing.
2. With a canned supplied set (real minimal JPEG/WebP bytes built in-test, one placement of each of the four kinds across pages), the test asserts every placement renders at its target, text over photos sits in the opaque `bg-surface-card` wrapper carrying the stamped `surface_foreground` pair, and every non-decorative `img` carries non-empty alt. Verified by the test passing.
3. A supplied set with an unresolved target halts the gate naming site, page, and file. Verified by the test asserting the halt.
4. A second build keeps the photo assets and `photos.json` (dist photo bytes identical, `photos.json` bytes identical). Verified by the test passing.
5. No raster prompt is written anywhere under `06-images` on the v2 path (no `image-manifest.json`, no `descriptive_prompt`). Verified by the test passing.
6. The same photo bytes placed on two sites fail the network comparison with `PHOTO_HASH_SHARED` naming both sites. Verified by the test passing.
7. No live exiftool, lighthouse, or browser is invoked; the run uses recorded outputs and preflight env overrides only. Verified by code inspection of the test plus a passing run with `PATH` lacking those tools (or env stubs, following the existing fixture pattern).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (child-runner e2e pattern to copy)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` (runner to extend with photo flags)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (run-root builder to reuse)
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (landed gate CLI: `runPhotoGate`, `--placements` JSON file)
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` (canned gate inputs pattern to copy)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` (new)
- `.claude/skills/dev-render-satellite/test/photo-fixtures.ts` (new): minimal valid JPEG/WebP byte builders (headers parseable by landed `readImageDimensions`), canned placement sets, recorded exiftool/lighthouse payload builders
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` (edit): photo mode flags (e.g. `--photo-skip`, `--photo-supplied <json>`, `--photo-shared`) extending the child result type; reuse existing root-arg and audit-evidence plumbing
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (edit only if the run-root builder needs a photo-aware helper)

Landed prerequisites: U1 (validators, dimensions), U2 (site-dist wiring, prepare, 1.1.0 freeze), U5 (gate CLI, `_content_hashes` as sha256 of post-frontmatter body per placed slug), U6 (audit + shared-hash gate). No binary fixtures are committed (plan implementation notes). Per the 2026-09-22 tmpfile lesson the run root uses `mkdtempSync`, never a fixed `<name>-<pid>` path. Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any non-test source file. All behavior units landed; a behavior bug found here returns as a mismatch with the failing assertion and evidence, not a drive-by fix. Exception: a revised brief from B.
- Do not invoke live exiftool, lighthouse, or a browser. Proof runs offline on fixtures by locked brief constraint. Exception: none.
- Do not commit binary image files. Byte builders keep the diff reviewable. Exception: none.
- Do not duplicate the child runner. Extend `render-fixture-run.ts` with flags. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: behavior is frozen to sibling units, offline proof is locked, binaries bloat review, one runner prevents drift, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Write `photo-fixtures.ts` byte builders verified against landed `readImageDimensions` (criterion 2 input).
2. Extend `render-fixture-run.ts` with photo flags plus result fields; write the failing e2e skeleton for criteria 1-2. Red.
3. Implement the assertions for criteria 1-2 until green.
4. Add criteria 3-6 cases one at a time, red then green.
5. Prove criterion 7 per the stubbed-tools pattern and run section 7 commands.

Advisory size: about 4 files, under 24 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted check for red/green turns: `bun test ./.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts`.

## 8. Done-when, evidence and report

Done when criteria 1-7 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results including the e2e run output path under the OS temp dir. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
