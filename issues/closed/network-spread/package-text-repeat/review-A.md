# Review A: package-text-repeat

Base `7720675756`, reviewed head `2bcadfd79` (4 commits: tests red-first, feature, async-graph fix, trailer citations). `akrogon verify leaf 320ce3e8a: green`; proofs rerun green on the verified head (`check network-text-repeat: 0`, `check design-instructions: 0`, `check site-design-chain: 0`, `check homepage-design-suite: 0`).

## Scope checked

All three done-criteria against the diff: `--network` pass logic (D1-D4), request write/merge semantics (D5), SKILL.md closing step (D6), shared rule line (D7), spine wiring (D8), the committed test file, the two Test-Change trailers, and the report's claims against cited logs.

## Fix

- **F1 — parse-error refusal mislabels its rule.** In `check-site-design.ts` the `parseError` row pushes `'SITE_PACKAGE_MANIFEST: ' + entry.parseError` while `entry.parseError` is already `${error.rule}: ${error.detail}` — output becomes `SITE_PACKAGE_MANIFEST: SITE_PACKAGE_FONT_NAME: fonts/x: ...`. Realistic source: a package whose manifest fails structural parse between its save and the round's network pass (hand-edit, interrupted write, stale copied package). Consequence today: the printed refusal line and the written `design-review-request.json` reasons name the wrong rule — the repair worker is pointed at SITE_PACKAGE_MANIFEST while the violated rule is the inner one; the gate's `rule: detail` contract is broken for this case. Hits the criterion-1/3 output contract (the pass's violations are its refuse/route artifact). One-line fix: push `entry.parseError` without the added prefix.

## Nits

- **N1 — `pairs` extraction re-parses the violation detail string.** `found.detail.split(' also on ')[1]` corrupts `pairs` whenever a designer sentence contains " also on " mid-text (e.g. "See this also on our blog." shared across sites). `reasons` (the consumed field) stays correct; `pairs` is advisory and prep ignores it. Deferred: promote to Fix if a consumer starts reading `pairs` from this writer.
- **N2 — `[...new Set(mergedPairs)]` never dedupes.** Arrays compare by reference; identical pair rows stay duplicated. Harmless because prep ignores `pairs` and the write is a data file.
- **N3 — `.claude/skills/AREA.md` line 18 names only `check-site-design.ts <site_root>`**; the network mode is undiscoverable from the index. The claim isn't wrong — it's incomplete. Consequence today is discoverability friction only.
- **N4 — word count vs normalize mismatch.** `text.split(/\s+/)` counts a bare punctuation token (`"a — b c."`) toward the 4-word minimum while `normalizeSentence` drops it; the boundary is slightly porous in one direction (compares a 3-word sentence). Rare, small blast radius.
- **N5 — `--network <missing-dir>` dies on uncaught `ENOENT`** with a stack instead of a clean usage/refusal line; single-site mode prints `SITE_PACKAGE_SITEMAP` for its missing-input case. Operator-facing ergonomics only.

## Verification of criteria

- C1: refused pairs name sentence+each other, inline-HTML cross-file refusal, reword-accept — green on head.
- C2: binding/label/singleton pass — green on head.
- C3: SKILL.md step 5 present and consistent with the re-prep repair loop; end-to-end test runs the real checker + real `design-prep.ts --root` and asserts repair handoffs carry the reason; chain spine runs the pass over committed packages.

## Verdict

`fix` — one contract defect (F1); the rest are Nits.
