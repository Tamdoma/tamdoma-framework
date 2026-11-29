# Implementation report: photo-gate-scoped-run

Base: d49723a83f53bb7a3cbb2ab72c7bc13d62c876df (origin/main at implement). Committed head: 33616b48f077e0d6c0f5ce60756de3af29aaffdc.

Refresh: one at implement start — prior base 59ada39dec33daf0a4082e68994e77460a78dc24, new base d49723a83f53bb7a3cbb2ab72c7bc13d62c876df; prior head 8dd93d72e1469ee8377e2b640b4f3732107444fa (test commit), rebased to fa684764ed cleanly, no conflicts; main had touched no leaf file. A second refresh after the product commit found the branch already up to date.

Run shape: serial-solo (every wave in plan.md holds one unit; A implemented with no workers).

## Changed files and reasons

Commit fa684764ed (plan-time test commit, red-first proofs):

- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — criterion-1 rewrite (stdout-first assertions, no-write and left-alone legs), criterion-2 rewind test, ask-shape flip in package-era criterion 1, package-leg deletion in package-era criterion 2 as false expectations, per plan.md. `Test-Change` trailers on the commit.

Commit 33616b48f0 (product):

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — deleted the `photo-request.md` write, `requestPath` plumbing (`PhotoGateResult.requestPath`, both returns, the `written` seed, the CLI summary's `request=` segment, the now-dead `networkArtifactRoot` import), and the whole `hasSitePackage` package-prepare branch with the imports only it used (`hasSitePackage`, `prepareSiteDist`, `SiteRenderHalt`, `commitPackageFavicon`); docstring updated. Net −65/+20 across the commit.
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — dropped `requestPath` from the gate report object. `Test-Change` trailer on the commit.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — step 2 prints-only request, no package-sites prepare lane (package-era sites with or without a package get folders/request/photos.json only); placement instructions send package-era sites to page markdown and the target catalog; `## Output` bullets updated; purpose line scoped to pooled sites. The photo-relevance rule sentence is untouched; the bullet list carries no version literal but the rule's own (see plan.md Implementation notes).
- `.claude/skills/dev-render-satellite/kit/quickref.md` — same two removals in the photo-gate line.

## Commands run and results

- `bun run skills:typecheck` — green (`check impl-typecheck: 0`).
- `bun run lint` — green (`check impl-lint: 0`).
- `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` on 33616b48f0's tree (pre-amend same content) — 29 pass, 0 fail, 10.52 s (`check impl-pg-suite: 0`). Wall time: under 1 minute.
- `bun run test:photo-relevance-rule` — green after the doc fix (`check impl-rule-scan: 0`).
- `akrogon verify` on committed head 33616b48f0 — `verify cheap: 0`, leaf green (`check-cheap-1795896888449-2302645.log`). An earlier verify on the first product commit was red (`check-cheap-1795896803238-2275645.log`) on the photo-relevance-rule scan; cause inside the leaf's diff (version literal in the scanned bullet list), fixed and amended.

## Proof results per done-criterion

1. No `photo-request.md` written, existing file left alone, stdout unchanged — green: `creates drop folders for affected sites only, prints the request on stdout and writes no photo-request.md` plus the ask-shape assertions in package-era criterion 1 and the rewind test, all passing in the suite run on head. Red-first recorded at planning (`pg-c1-red`, `pg-c1ask-red`); stdout teeth `pg-t1-teeth`.
2. No preview/favicon/package favicon record after a rewind, placement completes — green: `a scoped gate on a site holding a site package writes no preview, favicon or record, and placement completes` passing on head. Red-first `pg-c2-red2`; placement teeth `pg-t2-teeth`. False expectations deleted with reasons inline (package-era criterion 2 package leg).
3. Pooled prepare unchanged — green: `expectPrepared` in the placements test, the favicon-pins tests, invalidCases preview assertions and the pre-pass tests all passing unchanged on head. Teeth `pg-t3-teeth`/`pg-t3b-teeth`.
4. Docs name no `photo-request.md` and no package preview — scans green: `framework:verify:cheap` (includes `skills:scan`, `sections:scan`, `test:photo-relevance-rule`) green on head inside `akrogon verify`. Left for the reviewing seat: the read of `photo-gate.md` and `quickref.md` for content absence.

## Known limitations and unverified criteria

- Criterion 4's content absence is mechanical-scan plus reviewer-read by the brief's own proof assignment; no script greps the docs for the removed names.
- A sub-floor-pinned site somehow carrying a site-design package would now take the pooled prepare path (design's floor-first reading, noted in plan.md); that state cannot arise in practice.
- Nothing else unverified; no paid calls, no live runs, no grants consumed.

## Budget notes

No paid operations; no `AKROGON_SESSIONS` sizing needed.

## Repair round 1

Review-A F1/F2 were repaired by slot B (docs-only, commits 5a53c1b42a and 9fc9550c94). Review-B F1 was handed to A: a saved package on a sub-floor build pin took the pooled prepare lane.

Reproduction written first and committed red (`661b985719`): a scoped gate on a package-carrying site pinned below the floor wrote `06-images/preview/` on the broken head (`check fix-repro-red: 1`). Fix in `570a500dac`: `hasSitePackage(plan.siteRoot)` skips the pooled lane before the pin check; repro green (`check fix-repro-green: 0`), full suite 30 pass 0 fail (`check fix-suite: 0`), typecheck and lint green (`check fix-typecheck: 0`, `check fix-lint: 0`), `akrogon verify` green on the committed head (`verify leaf 570a500dac: green`, `check-cheap-1795897708536-2456020.log`). Docs state the pin-agnostic rule in `photo-gate.md`, `quickref.md` and `SKILL.md`.

Known limitation: the pre-pass still allocates variant assignments for sub-floor package-carrying sites; pre-leaf behavior outside criterion 2's outputs.
