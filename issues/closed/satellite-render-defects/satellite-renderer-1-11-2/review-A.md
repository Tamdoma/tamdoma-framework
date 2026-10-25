# Review A: satellite-renderer-1-11-2

Base `89cec7291cc8107c3fcca6f66991a64593c8451c`, reviewed head `64da54224` (tree `187b134011cb20ea6ce30f55a7ee9725d8eda5cf`, identical to `b07e0c233`).

## What was reviewed

Diff `89cec729...HEAD`: `templates/styles.ts` (open-menu opaque card surface + alias restamp, variant `align-items` overrides removed), `scripts/site-dist.ts` (`parseFrontmatter` → js-yaml `load`, non-mapping/typed/blank halts), `scripts/render-sites.ts` + `modules.json` (1.11.2), `renderers/1.11.2/` freeze (57 sealed files) + `renderer-expectations/1.11.2.json`, `runtimes.json` entries appended on all frozen versions, three test files, one trailer-only citation commit.

## Verification evidence

- `akrogon verify` leaf scope on tree `187b1340`: `verify cheap: 0` → green receipt. `implementation/check-cheap-1792847828343-3309334.log`.
- Every plan-table proof green on this head (see `implementation/report.md`): criterion-1 surface matrix + fails-on-1.11.1 arm (`check-chrome-surface-…3996317`), criterion-2 both-scheme foreground + closed/desktop parity (`check-chrome-foreground-…3999234`, `check-colour-allowlist-…4011095`), criteria 3–4 (`check-fm-tests-…381893`), criterion 5 static + `test:renderer-expectations` reproduction incl. `old-pin` (`check-release-tests-…4038657`, `check-record-expectations-…4018897`).
- Live spot-check this pass: `tokensToStylesheet` on the `phone-chrome` `themeMode: both` token set emits `.site-menu[open] { … background: var(--bg-light-card) }` plus the `both`-dark arm, and no variant `align-items` overrides remain. `renderers/1.11.2/render.js` carries the new rules and `YAMLException`/`CONTENT_FRONTMATTER` paths.
- Pinned Bun is `1.4.3-canary.1`; `Bun.version` under it reports `1.4.3` and host Bun reports `1.4.4`, so the `["1.4.4","1.4.3"]` runtimes entries satisfy `resolveRendererVersion`'s exact `includes` on both, and the 14:22 suite log (`check-render-satellite-1792844537094-214951.log`, `bun test v1.4.3-canary.1`) is the evidence `443bd6205` claims.

## Judgment calls

- `runtimes.json` edits inside `renderers/1.0.0`–`1.11.1`: `freeze-renderer.ts` excludes `runtimes.json` from `closure.json` by design and the prior freeze `f8e8e8669`/pin `89cec729` registered new Bun versions the same way, so these are the live runtime registry, not sealed bundle bytes; criterion 5's "match the branch base" holds for the sealed set. Not a finding.
- `parseFrontmatter` boundary: only `YAMLException` is caught, non-`isRecord` and non-string/blank required keys halt naming file and key, body bytes from `FM_RE` verbatim — matches D5 exactly; `photo_hashes`/`SLUG_RE` residual stays per design.
- Docs: `SKILL.md` line 72's menu description and the halt list remain true (menu still closes on Escape/focus-leave, JS-off intact); no documented behavior changed.
- Report: maps every criterion to a green run and the fail-before evidence; `Test-Change:` trailers cite real sources for the two expectation corrections (`escAttr` emission, frozen-bundle assignment pin) and the fixtures commit.

## Nits

- N1 — `implementation/report.md` records wall time only for the cheap verify (~1.5 min); the minutes-scale runs (`freeze-renderer.ts`, `test:renderer-expectations` sweeps, merge-scope `framework:verify` run-checks) lack recorded wall times. Reproduction: read the report. Deferred: no correctness or verification impact today; promote only if merge/review later needs the timings for a timing decision.

## Verdict

`nits` — no Fixes; every done-criterion has a faithful planned test green on the reviewed head, design decisions and exclusions hold, checks green.
