# Unit 1: keep-guard in photo-gate.ts

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-photo-keep-guard-u1 (detached at leaf HEAD, dependencies already vendored at the main checkout — run `bun install --frozen-lockfile --backend=copyfile` here first).

## 1. Goal

`--reply keep` refuses, before any `photos.json` write, when a page holding an inline photo placement (`target` matching `/^(\d+):(before|after)$/`) has a body hash that differs from its recorded `_content_hashes` entry, or has no recorded entry. Plan decisions D1–D5.

## 2. Acceptance criteria

- `runPhotoGate({reply: "keep"})` throws `PhotoGateHalt` code `PHOTO_BODY_CHANGED` when any affected site has an inline-placed page whose recorded hash is missing or mismatched; the `siteId` field is the first violating site and the message names every violating `site <id> page <url_path>` pair plus the literal route `--reply done --placements`.
- Every `photos.json` is left byte-identical after the halt (guard runs before `buildPhotosDoc`).
- `keep` on unchanged inline placements and `keep` re-recording hashes for non-inline placements are unchanged.
- The committed tests at `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` keep describe pass. You write and edit no test: a planned test that is wrong or red once your code is correct returns a mismatch to A, never a test fix.

## 3. Read-first

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `replyEntries` (~:362), `buildPhotosDoc` (~:293), reply section of `runPhotoGate` (~:615+), header comment (:17), `pageBodiesBySlug` (:156), `PhotoGateHalt` (:80).
- `.claude/skills/dev-render-satellite/scripts/photo-image.ts` — `INLINE_TARGET_RE` (:45).
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — `photo gate keep reply` describe for expected codes/messages.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, `.claude/skills/dev-render-satellite/scripts/photo-image.ts`. No prerequisites; no shared test resource.

- `photo-image.ts`: add `export` to `INLINE_TARGET_RE`. No other change; `render-page.ts` keeps its own copy.
- `photo-gate.ts` import: add `INLINE_TARGET_RE` to the existing `./photo-image` import.
- Add `readExistingPhotos(siteRoot: string): { entries: PhotoEntry[]; hashes: Record<string, string> }` returning `{ entries: [], hashes: {} }` when `06-images/photos.json` is missing or unparseable; parse entries (`Array.isArray` guard, else `[]`) and `_content_hashes` (record, else `{}`).
- Rewrite `replyEntries`'s keep leg to `return readExistingPhotos(plan.siteRoot).entries` (same behavior, dedupes the parse).
- In `runPhotoGate`, after the existing `if (input.reply === "done")` pre-pass and before `const validate = photosSchemaValidator()`, add a keep-only guard:

```ts
if (input.reply === "keep") {
  const violations: Array<{ siteId: string; urlPath: string }> = [];
  for (const plan of plans) {
    const { entries, hashes } = readExistingPhotos(plan.siteRoot);
    const inlineSlugs = new Set(
      entries.filter((e) => INLINE_TARGET_RE.test(e.target)).map((e) => e.page),
    );
    if (inlineSlugs.size === 0) continue;
    const bodies = pageBodiesBySlug(plan.siteRoot);
    for (const slug of inlineSlugs) {
      if (hashes[slug] !== sha256Hex(bodies.get(slug) ?? "")) {
        violations.push({ siteId: plan.siteId, urlPath: plan.slugToUrlPath.get(slug) ?? slug });
      }
    }
  }
  if (violations.length > 0) {
    throw new PhotoGateHalt(
      "PHOTO_BODY_CHANGED",
      violations[0]!.siteId,
      violations.map((v) => `site ${v.siteId} page ${v.urlPath}`).join(", ") +
        ": re-place these photos with --reply done --placements",
    );
  }
}
```

Adapt shape to house style (the file avoids `!` non-null assertions; index `violations.at(0)` or restructure if the lint rejects `!`).

- Header comment: the `"keep"` sentence (~:17) now reads that keep runs the same validation and re-records hashes for non-inline placements, while a page holding an inline target whose body changed or is unrecorded halts `PHOTO_BODY_CHANGED` naming site and page, and re-placement runs `--reply done --placements`.

## 5. Do-not, reasons and exceptions

- Do not touch `render-page.ts` (frozen bundle source), `site-dist.ts`, `photo-targets.ts`, the `done`/`skip` replies, the U1 entry/target validators, or any test file. Why: design exclusions and the test-lock rule. Exception: none.
- Do not change the "missing or unparseable photos.json is the empty set" keep rule — an empty entry set means the guard cannot fire (plan D3). Exception: none.
- Do not widen the guard to `hero` or data-section targets — only inline targets depend on body block positions (door decision). Exception: none.
- A planned test that stays red once your code is correct is a mismatch returned to A, never fixed here. Exception: a revised brief from A.

Restated: exclusions hold because the frozen bundle, schema and other replies are out of scope and tests are locked; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Export `INLINE_TARGET_RE` in `photo-image.ts`; import it in `photo-gate.ts`.
3. Add `readExistingPhotos`; rewrite `replyEntries` keep leg; insert the keep guard; update the header `keep` sentence.
4. Run the command in section 7; every listed test must pass.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
akrogon run-check --name u1-keep-guard -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep|done --placements"
```

(run from the worktree root; expects 8 matched tests, all pass).

## 8. Done-when, evidence and report

All criteria in section 2 hold, the section-7 check exits 0, and the worktree has one commit with your changes. Report the commit id, paste the `check u1-keep-guard: <exit> <path>` line, and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
