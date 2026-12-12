# Implementation report: lens-pull-shows-client-images

Base: `eae14ea96b4218c30d67a46c9cc6e248cd9ef53c` (AKROGON_BASE and origin/main at both refreshes; no rebase moved the branch). Committed head: `b8d46d84bc76cf0bffe4d999cf364c2c3f6e43eb`.

## Changed files

- `integrations/lens/shared.ts`: new exported `lensClientImages(annotation)` reader (plural `replacement_images` URLs in array order, then singular `replacement_image` URL; entries without a string `url` contribute nothing) and `LensClientImages` type; `buildLensMarkdown` prints `- Client images (N):` plus one `  - <url>` line per URL immediately after `- Target:` and before `- Target payload:`, only when N > 0. `target` and the snapshot JSON are untouched.
- `integrations/lens/commands/pull.ts`: pull result gains `clientImages` from the same reader over all parsed annotations (empty list when none).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` Step 1: normalized record now names client images (`target.replacement_images` / `target.replacement_image`, hosted URLs); a comment with client images is applied with those images copied into the Astro project's media files and referenced from there, never linked from the hosted URL; placement is the model's choice, recorded with its reason in the round's existing Step 5 record.
- `integrations/tests/lens.test.ts` (planning commit `ea8f9085e4`, frozen): kept step `lists client images in the result and markdown`; unused `replacementImageAnnotations` / `expectedSnapshotBytes` helpers deleted in the same commit.
- `.claude/test-growth/lens-client-images.md`: census reason for the +52-line `integrations` rise, naming the area verbatim (required by `check:test-census` in the cheap check; seen on the first verify run below).

## Proof results

- Criterion 1+2 recorded run, head `6e58518fd9` (same tree as the pre-commit run): `akrogon run-check --name criteria-green-head -- sh -c 'bun .../recorded-run.ts .../recorded-head2; bun test ./integrations/tests/lens.test.ts -t "lists client images in the result and markdown"'` — exit 0. `clientImages=[{"id":"ann_img2","pageUrl":"https://example.com/a","status":"open","urls":["https://cdn.example.com/alpha.webp","https://cdn.example.com/beta.webp"]},{"id":"ann_img1","pageUrl":"https://example.com/b","status":"resolved","urls":["https://cdn.example.com/gamma.webp"]}]`, `PASS c1-clientImages`, `PASS c2-markdown`, `empty clientImages=[]`, `PASS c1-empty`, `RECORDED RUN GREEN`, kept test `1 pass, 0 fail`. Log: `implementation/check-criteria-green-head-1797040845405-315161.log`. Red on base is quoted in plan.md `## Red run`.
- Criterion 2 byte-identity: same recorded run printed `annotations.latest.json sha256=e9c5ea7e15589be77d6dc6045b72968c4ff6a9fdbb29f059598b69545aabbc2b` with the clock fixed to 1700000000200, identical to the base value in plan.md. Kept step also asserts parsed snapshot `target` values equal the input targets verbatim.
- Full lens suite, head `6e58518fd9` tree: `akrogon run-check --name lens-test -- bun test ./integrations/tests/lens.test.ts` — exit 0, `73 pass, 0 fail`. Log: `implementation/check-lens-test-1797040834286-313865.log`.
- Criterion 3: no script proof by design; B reads the edited Step 1. Unverified here: any actual image placement (no built-site run is named by the brief).
- `akrogon verify` on `6e58518fd9`: red, cheap exit 1 (`check:test-census: integrations: test census rose +52 line(s) since eae14ea96b with no reason file under .claude/test-growth/`). Cause is in the leaf diff (planning test commit), fixed by the reason-file commit `b8d46d84bc`; not a known-red. Log: `implementation/check-cheap-1797040857361-315468.log`.
- `akrogon verify` on committed head `b8d46d84bc`: green (`verify leaf b8d46d84bc76cf0bffe4d999cf364c2c3f6e43eb: green`). Log: `implementation/check-cheap-1797040890218-320113.log`. The reason-file commit touches no proof inputs, so the recorded-run and kept-test greens above stand for this head.

No command ran at minute scale; each run-check and verify completed in seconds. No paid sessions, no missing credentials reached (fetch stubbed in proofs).

## Known limitations

- D2/D3 (plan gap decisions): both-fields order is plural-then-singular with no de-duplication; malformed image entries contribute no URL and never fail the pull. No live both-present case exists.
- Criterion 3's placement choice is unverified until a built-site round records one.
