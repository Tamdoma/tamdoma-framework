# Implementation report: package-output-signatures

Base: `bee577fdb5` (origin/main with sibling leaf's 1.13.3 merged).
Committed head: `3b2d9b8150`. Refresh: branch rebased onto `bee577fdb5`
at pass start (`AKROGON_BASE` unchanged since); plan note records `<V>`
resolving to **1.13.4** after finding 1.13.3 taken.

## Changed files and reasons (product)

- `.claude/skills/dev-render-satellite/templates/styles.ts` — dropped the
  four renderer banner comments from `packageStylesheetLines` (D2, C1).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` —
  `SiteInputs.chrome` non-optional; `loadSiteInputs` reads
  `04-content/chrome.json` unconditionally with `INPUT_MISSING` before
  any dist write (D3, C2); `loadPhotos` rows carry `slug`;
  `copyPhotosToAssets` names emitted source/derivative files from the
  page slug (D5, C4).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` —
  exported `packageNotFoundSource` + `mdLiteral` feeding both
  `renderSitePackage` and `checkPackagePagesRender`, both hardcoded 404s
  deleted (D4, C3); `packageNav` reads chrome `nav_routes`/`nav_labels`
  only, `menu_label` unconditional, `sectionRoots` import and derived-nav
  fallback removed (D3); `packageHead` gains `pagePhotos` — `og:type
  website` + `og:site_name` on every page, favicon `og:image` removed,
  first hero photo emits `og:image` + dims + `og:image:alt` only when
  non-decorative (D6, C5); `copyPackageFonts` copies licences to
  `outDir/licence_path` deduped across both previews (D7, C6).
- `.claude/skills/_shared/libraries/site-design.ts` — `parseFont` sibling
  rule: refuses `licence_path` outside `fonts/` or colliding with a
  declared font file's output path, naming `fonts[i].licence_path` (D7).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` —
  `RENDERER_VERSION = "1.13.4"` (D1).
- `.claude/skills/dev-render-satellite/renderers/1.13.4/` +
  `test/fixtures/renderer-expectations/1.13.4.json` — freeze output
  (C7).
- `.claude/skills/dev-render-satellite/renderers/1.13.4/runtimes.json` —
  `1.4.3` appended by `record-expectations` run under
  `node_modules/.bin/bun` 1.4.3 (every shipped sibling carries
  `[1.4.4, 1.4.3]`; the audited chain render resolves `bun` through
  `node_modules/.bin`, so the untested-runtime halt blocked evidence
  capture).
- `.claude/skills/dev-render-satellite/SKILL.md` — chrome.json required
  wording + licence_path wording + `New sites use 1.13.4` (doc surface).

## Test commits

- `38960c9dd5` (pre-rebase `03aff74df9`): signature tests red — new
  `package-output-signatures.test.ts` (13 tests) + updates to
  site-dist-photos / site-dist-frontmatter / site-dist-client-link /
  package-freeze, each with `Test-Change:` trailers.
- `6b4113e346`: two expectation corrections on real render output
  (markdown-it emits the 404's `](/)` link `href`-first — product
  normalization was removed instead; favicon assertion rescoped to the
  og:image content so it stops matching the retained `<link rel=icon>`),
  `Test-Change:` trailer citing real output.
- `3b2d9b8150`: chain audit-evidence manifest re-captured at 1.13.4.

## Waves and worker returns

Delegated (config `implement: subagents`). Wave 1 = U1 + U2, wave 2 = U3.

- U1 (`7e73cc8d4e`, worker sa-1): styles.ts + site-dist.ts. Green:
  `check u1-sig: 0`, `check u1-photos: 0`. No limitations.
- U2 (`b75f93943f`, worker sa-2): site-package-render.ts + site-design.ts.
  Green: `check u2-sig3: 0`, `check u2-sig6: 0`, `check u2-pkg: 0`;
  `check u2-sig5: 1` expected-red on the two slug-named `og:image`
  regexes (U1 pending). Two worker notes resolved on the lane: the
  markdown-it anchor-attribute normalization it added was removed and the
  test corrected instead (real emitted order), and its `favicon.png`
  containment finding became the rescoped `og:image` assertion. Its
  `chrome!` assertions were removed after the U1 type landed;
  `nav_routes!` kept — optional in `ChromeJson` but guaranteed under
  `{kind:'routes'}` parse.
- U3 (`3fbbc8f7e5`, worker sa-3): version bump + freeze + SKILL.md.
  Green: `check u3-freeze: 0`, `check u3-sig: 0`, `check u3-dirs: 0`.

## Proof results on committed head `3b2d9b8150`

| Criterion | Command | Result |
| --- | --- | --- |
| C1–C6 (13 tests) | `run-check sig-final` (bun test sig file @1.13.4) | `check sig-final: 0` — 13 pass |
| C4 (photos suite) | `run-check photos-final` (site-dist-photos) | `check photos-final: 0` — 12 pass |
| support tests | `run-check fm-final`, `cl-final`, `pkg-final` | all `0` |
| C7 older dirs | `run-check sig-c7-dirs` | `check sig-c7-dirs: 0` |
| C7 expectations | `run-check sig-c7-expect` (record-expectations, bun 1.4.4) | `check sig-c7-expect: 0` — all versions PASS incl. 1.13.4 |
| C7 expectations | `run-check expect-143` (record-expectations, bun 1.4.3) | `check expect-143: 0` — all versions PASS; appended 1.4.3 to runtimes |
| verify | `akrogon verify` | `verify leaf 3b2d9b8150: green` |

Logs cited under `implementation/check-*` in this folder.

## Red-run history in this pass

- `akrogon verify` run 1 (head `3fbbc8f7e5`): **red** — not lint noise;
  `test:satellite-fixture-network` failed
  `CHAIN_EVIDENCE_STALE: versions.renderer_version manifest 1.13.3 !=
  installed 1.13.4`. This was leaf-caused (new renderer needs evidence
  re-capture), so no known-red path applied.
- `run-check cheap-retry`: same red, confirming consistent failure.
- `akrogon verify --known-red` (judgment probe): base green, head fail —
  confirmed the red was in the leaf's own changes.
- Fix: `record-expectations` under bun 1.4.3 appended `1.4.3` to
  1.13.4's runtimes (commit `c89578c444`), then
  `bun run chain-evidence:capture` re-captured the manifest (commit
  `3b2d9b8150`, `check chain-capture3: 0`). Final `akrogon verify` green.
- Wall times (minutes-class commands): freeze ≈ 3 min (worker);
  record-expectations 1.4.4 ≈ 35 s, 1.4.3 ≈ 36 s; chain-evidence capture
  ≈ 14 min; `akrogon verify` ≈ 25 min first run, ≈ 22 min final.

## Known limitations and unverified criteria

- `sig-c6-missing` (missing licence file halts): no dedicated leg in the
  committed test file; the unchanged `SITE_PACKAGE_FONT` halt path is
  exercised by the shared-copy leg. Recorded by U2's worker.
- `nav_routes!` non-null assertion: `ChromeJson.nav_routes` is optional
  in the type but required by `{kind:'routes'}` parse, so the renderer
  invariant holds by construction; a chrome.json missing `nav_routes`
  halts at parse, never reaches `packageNav`.
- The two slug-named `og:image` regexes were red only inside U2's
  worktree (pre-U1-merge); green on the lane since `sig-all-green1` and
  again in `sig-final` on the committed head.
- No unverified done-criteria. Advisory: none.

## Merge handoff 2026-10-29

Solo attempt `7a774b49-fbfe-43d8-8a60-b1ff85b000cd` rebased the repaired head `db8d75a7d4b281e7ab955603207ff52660916f4d` from old base `bee577fdb5bfda10a32803dfddd0fd693988f3e2` onto `8c89b42d01df51938c496be6cd6f9f7867da6422`. Resolved head before re-freeze: `5455f640747e844500187f35e05d56b4760e3693`. Mechanical sequencing commit `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8` freezes the combined source as 1.13.5 because upstream already shipped desktop-nav at 1.13.4. Earlier frozen bytes remain unchanged. The rebase range-diff and conflict resolutions are recorded in review-B.md.

Merge is not complete. Review-B F2 requires A to correct the upstream current-version byte-identity expectation in package-freeze.test.ts. The exact narrow reproducer and its red output on rejected head `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8` are recorded in review-B.md (`check merge-b-freeze-regression: 1 implementation/check-merge-b-freeze-regression-1793301444109-3914058.log`). All 14 signature cases pass; the combined supporting run has 57 pass and this one fail. The full frozen expectations reproduce on Bun 1.4.4 and 1.4.3.

`akrogon verify --attempt 7a774b49-fbfe-43d8-8a60-b1ff85b000cd` rejected the same head on target/base `8c89b42d01df51938c496be6cd6f9f7867da6422`: `CHAIN_EVIDENCE_STALE: versions.renderer_version manifest 1.13.4 != installed 1.13.5`. Log: `implementation/check-verify-1793301476346-3914454.log`. The existing `bun run chain-evidence:capture` must refresh that manifest, then A must rerun the narrow F2 command and checks after correcting the expectation. No test expectation was changed by B at merge and no push was attempted.

## 2026-10-29 check.fix (post-merge-attempt repair)

Rejected merge attempt `7a774b49-fbfe-43d8-8a60-b1ff85b000cd`:
recorded command `akrogon verify --attempt 7a774b49-...`, failing output
`STEP_FAIL chain-per-site-site-render: CHAIN_EVIDENCE_STALE:
versions.renderer_version manifest 1.13.4 != installed 1.13.5` plus
`package-freeze.test.ts:208 expect(dists[1]).toEqual(dists[0])` (B's
recorded reproducer `check merge-b-freeze-regression: 1`). Rejected
run: base `8c89b42d01df51938c496be6cd6f9f7867da6422`, head
`09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8`.

Handed-to-A items (F2 + evidence re-capture) repaired:

- `8bec0e9167` — package-freeze.test.ts: the no-nav_links leg's
  cross-version byte identity contradicted this leaf's shipped output
  changes (banners, chrome 404, share tags — brief C1/C3/C5). Corrected
  to render stock vs `{{{nav_links}}}` packages under RENDERER_VERSION
  and assert the only delta is the inserted `<nav class="site-nav">`,
  preserving the binding-isolation intent (Test-Change trailer).
- `ffc39bfa5c` — chain audit-evidence manifest re-captured at 1.13.5
  (`check chain-capture-1135: 0`), Test-Change trailer.

Rerun of the reproducing command on repaired head `ffc39bfa5c`: the
recorded `-t "no-nav_links package byte-identical"` filter matches zero
tests after the test rename (`check repro-green: 1`); the full file
stands as the narrow reproducer — `check repro-green2: 0`, 5/5 pass.
Done-criterion proofs unchanged (no product source touched since the
verified head; the two repair commits are test/fixture only).
`akrogon verify` on `ffc39bfa5c`: green.
