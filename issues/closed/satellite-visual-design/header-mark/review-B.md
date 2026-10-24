# Review B: header-mark

Date: 2026-10-21
Phase: check.review (initial blind review)
Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`
Reviewed head: `364f95b4ae7804f159d5512ce02371190bf90fc3`
Verdict: **ready**

## Findings

No Fixes or Nits. No operator actions. No debate artifacts were expected (`debate: no`). No code was edited or committed during review.

## Scope and contracts

Reviewed the complete base-to-head diff against brief, design, plan and report. The report names implementation head `89824c1af`; the reviewed head adds only a commit-message citation and has the identical tree (`git diff 89824c1af HEAD` is empty).

The header consumes `assets.favicon`, uses an empty image alt beside the business name in `text-role-heading`, and shares that brand markup across static, pinned and pinned-bar. Prepare supplies `../favicon.png`, final supplies `/favicon.png`. Photo-gate uses the existing network allocator, verifies recorded bytes before prepare, and commits the verified PNG beside previews afterwards. Existing records take the unchanged-record commit path. Older frozen bundles and their expectations are unchanged.

The changed documented behavior is described in `subroutines/phases/photo-gate.md` and the sealed 1.9.2 upgrade note. Read the parent renderer SKILL.md and reference index/skills AREA entry. No AREA.md is changed. The favicon recipe, catalog and allocator implementation are unchanged. Bare bundle prepare remains an internal half of the host prepare contract, as explicitly planned.

Logo inventory agrees with source: bootstrap still produces and stamps `06-images/logo.svg`, older bundles consume it, current header and dist copying no longer do. The og-card generator uses persona/tokens rather than logo.svg. Schema references are unaffected.

## Verification

| Evidence | Result |
|---|---|
| B current-head favicon-e2e, photo-gate and viewport-fit | 43 pass, 0 fail, including browser image decoding and 20/32px rendered mark heights |
| A planned render-page proof, read through akrogon log | 29 pass, 0 fail |
| A planned run-render-sites proof, read through akrogon log | 16 pass, 0 fail |
| A planned photo-gate/site-dist-photos proof, read through akrogon log | 29 pass, 0 fail |
| A renderer-expectations proof, read through akrogon log | Every shipped version reproduces, source equals frozen 1.9.2, old-pin and removed-module scenarios pass |
| A configured cheap verification, read through akrogon log | Green as recorded in the implementation report. No subsequent tree change |

Current-head receipt:

`check review-b-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/header-mark/implementation/check-review-b-proof-1792618081484-3101140.log`

Command: `akrogon run-check --name review-b-proof -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts'`

Read back the kept log with `akrogon log`. Setup completed without dependency changes. Earlier logs retained in `implementation/`: `check-u1-render-page-1792617525910-2888642.log`, `check-u3-run-render-sites-1792617685546-2900872.log`, `check-u3-photo-gate-1792617650745-2897400.log`, `check-c5-expectations-1792617702165-2905180.log`, `check-cheap-1792617957606-2962177.log`.

Inspected all eight `implementation/c4-captures/site-{1..4}-{360,1440}.png` images at rendered size. Marks are visible against each header surface and the name follows once. Site 1's both-mode surface uses light variables under either media preference, as confirmed in unchanged stylesheet generation. Sites 2–4 use dark surfaces. This leaf does not change theme switching.

Planned tests were not skipped, filtered or disabled. Red-before evidence in the plan/report predates product changes, and the current-head run confirms added tests remain green. No proof-command correction was needed. Existing fixture change is limited to the actual header output. No old renderer fixture changed.

## Test-Change trailers

The following are the complete trailers in base..HEAD:

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json new frozen renderer 1.9.2 - freeze-renderer recorded the new version's expected output as part of the seal
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts new frozen renderer 1.9.2 - the exhausted-upgrade stub must resolve sites to the current version
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/no-photos-page.html re-recorded golden fixture - real render change (header mark replaces logo image) contradicts the recorded bytes
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts leaf design.md criterion 1/2 - preview pages reference the recorded favicon relatively and headers carry the mark on every page
Test-Change: .claude/skills/dev-render-satellite/test/photo-emission.test.ts leaf design.md - SiteAssets drops the logo field
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts leaf design.md criterion 1/2 - prepare produces the first favicon record and PNG beside preview pages
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts leaf design.md - header brand is the recorded favicon mark plus name once, no logo image; SiteAssets drops the logo field
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts leaf design.md criterion 1/3 - rendered sites carry the mark brand line and ship no logo svg file
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-photos.test.ts leaf design.md criterion 1 - preview references ../favicon.png not ../logo.svg
Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts leaf design.md - SiteAssets drops the logo field
Test-Change: .claude/skills/dev-render-satellite/test/viewport-fit.test.ts leaf design.md criterion 4 - mark height case targets img.site-mark at 96px
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts leaf design.md - SiteAssets drops the logo field
```

All citations fit the locked brief/design outcomes. SiteAssets literal edits follow the removed logo field. The preview assertions replace the old no-favicon behavior explicitly superseded by criteria 1–2. The viewport fixture now represents the square recorded mark while preserving height assertions. The golden HTML changes only the header image class/source. The exhausted-upgrade version follows the current renderer bump. The new 1.9.2 expectation file is generated by the freeze. The path classification was checked against installed akrogon's `src/test-files.ts`.
