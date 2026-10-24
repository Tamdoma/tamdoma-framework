# Implementation report: cover-image-sizes

## Changes

Wave 1 ran with both sub-briefs delegated to worker worktrees; this pass collected and verified the finished worker output.

| Commit | File | Reason |
|---|---|---|
| `dd5080d0f` (pre-existing on branch) | `.claude/skills/dev-build-astro/test/remote-image/run.js`, `.../site/src/pages/index.astro` | Planned test: `CoverLocal` usage (width 640 vs 1600px source) plus srcset assertions; red proof recorded at plan |
| `f7ad5f49d` (worker u1 `fafd42a86`) | `.claude/skills/dev-build-astro/libraries/performance-checklist.md` | D1+D2 checklist half: painted-`sizes` rule + worked tall-cell example under "OptimizedImage Component (Recommended)"; Quick Wins `sizes` item rewritten as a pointer |
| `ee59d1963` (worker u2 `672d33488`) | `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` | D3: `(src as ImageMetadata).width` added to `localWidths` before filter/dedupe/sort; D2 template half: usage note 6 rewritten as a pointer, its two example bullets dropped |

Worker returns: u1's worktree held its complete committed diff; u2's worktree held the same diff uncommitted — verified against the brief (one-line array change, note-6 pointer, remote path untouched) and committed by A with the planned message. No mismatch returns.

## Refresh

Fetch + rebase onto `origin/main` ran at pass start and after the last unit landed; both were no-ops ("up to date"). Base `89cec7291`, head before `dd5080d0f`, head after `ee59d1963`.

## Proofs

| Done-criterion | Command | Commit | Result |
|---|---|---|---|
| 1 — checklist section carries the rule + example; Quick Wins item and template note 6 point by name | diff review (prose, per standing design) | `f7ad5f49d`, `ee59d1963` | Rule states painted width `max(box width, box height × image width / image height)`, real layout constraint, source aspect, no DPR multiply, contained keeps box width, 1920 cap; worked example present; both pointers name the section and carry no rule. `For remote images` section text untouched. |
| 2 — `CoverLocal` srcset offers the source width; existing candidates and remote behavior unchanged | `akrogon run-check --name remote-image -- bun run test:remote-image` | `ee59d1963` | green: `check remote-image: 0 .../implementation/check-remote-image-1792844025744-4187303.log`. `CoverLocal: srcset offers a candidate at the source width` PASS (1600w present alongside 400/640/800/1200/1280w, none above 1600); all `Local`, `ShopifyLcp`, `Unsplash`, checklist assertions PASS; `remote-image proxy control: attempted fetch rejected`. Wall time ~1 min (fixture Astro build). The log's trailing `no network attempts` FAIL is the proxy-control's deliberately injected fetch, expected by the harness's `result.status === 1` assertion. |

## Checks

- `akrogon verify` on `ee59d1963`: `verify cheap: 0 .../implementation/check-cheap-1792844095876-20107.log`, `verify leaf ee59d19637082af51f54b6f0826c6f29a2cb4c12: green`. Wall time ~2 min.
- `merge_checks` deferred to merge per plan (no criterion needs a whole run).
- Advisory: none configured.

## Known limitations

- The component comment above `imageWidth` still says candidates span "up to 2x rendered (capped at source width)" — accurate; source width is now also always offered, matching the filter's cap wording.
- Standing limitation (design, deferred out of leaf): finished-site review `image-delivery` row can still pass an under-fetched cover image.

## Unverified criteria

None. Criterion 1 proven by diff review of both named sections; criterion 2 green at the real boundary on the committed head.
