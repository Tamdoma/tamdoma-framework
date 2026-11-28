# Review A: photos-render-as-supplied

Base: `915c373d08`. Reviewed head: `9fa7e9858b`. Diff: 4 files (+181/−18): `site-design.ts`, `site-design.test.ts`, `site-package-rules-context.test.ts`, `rendered-satellite-variety.md`.

## Evidence

- Read: brief.md, design.md, plan.md + implementation notes, implementation/report.md, the full diff, live `site-design.ts`, `network-text/gate.ts`, `check-site-design.ts`, `check-design-instructions.ts`, `context-build.ts`, `design-satellite-homepage/SKILL.md`, `test-audit-design-impeccable/SKILL.md`, `run-fixtures.ts:7650` consumer.
- `akrogon verify` receipt on head: `verify leaf 9fa7e9858b: green` (`check cheap: 0`, `implementation/check-cheap-1795512726863-3881119.log`) — set up by implement.
- Criterion proofs recorded in report.md: `check crit-123-tests: 0` (42 pass), `check crit-4-rules-context: 0` (7 pass), `check crit-5-chain-review: 0` (15 pass); run commands match plan.md's named commands; diff proofs for criteria 5–7 verified by my own `git diff 915c373d08..HEAD` — only the four files change; no `gate.ts`, `check-site-design.ts`, `site-packages/`, `recording/`, `renderers/*/`, `08-review/` path.
- Test-Change trailers on `915c373d08..HEAD`: two, on the test commit `0fd585262c`, one per changed test file — matches the path rule. Product and docs commits carry none, correctly.
- Deliberate-break evidence at planning: five run-check logs (`check-break-*.log`), each temp break red on the intended case, all discarded before the test commit — covers the passing-values, source-walk, name-normalization, gate-exclusion and parse-once conditions.
- Model-choice reading (plan.md implementation notes): criterion 5's `imagery` wording is a model choice; its record takes function checks only. Judged on the diff: the bullet keeps `imagery` key and list-item shape, the aspect set is unchanged, the three committed findings still parse (`check crit-5-chain-review: 0`). The wording itself (framing/placement + artwork, subject/colour/tone out) realizes Taken 3a; no test asserts the model's weighing — correct under the reading.

## Findings

None.

## Judgments behind no-fix

- **Contract split**: `checkPackageCssDecls` emits both rules from one walk; `checkPackageCssContent` filters to `SITE_PACKAGE_CSS_CONTENT`, so `gate.ts` (which never calls `validateSitePackage`) keeps its old surface — criterion 6's "reports nothing new" holds mechanically, not just by diff. The gate-exclusion test guards the export contract.
- **Enforcement shape vs Taken 2a**: value judgment = `none`, all-`drop-shadow()` (filter), all-`blur()` (backdrop-filter), `normal` (blend modes); `var()` refused at any depth via `walk`; `initial/unset/revert` (and `inherit`/`revert-layer`) refuse through the allowlist as non-`none`/`normal` words; `!important` free because postcss strips it to `decl.important` — matches plan D2 and the design's open-for-plan answers.
- **Parse-once**: `continue` on `CssSyntaxError` emits exactly one `SITE_PACKAGE_CSS_CONTENT` and no photo finding — the open-for-plan answer is structurally enforced.
- **Rules text**: one `SITE_PACKAGE_PHOTO_PIXELS:` line appended inside `sitePackageRules`; `context-build.ts` prints `SITE_PACKAGE_RULES` once — the rules-context test proves the once-in-context delivery. The line's stated allows match enforcement.
- **Docs**: `design-satellite-homepage/SKILL.md:52` describes `--network` refusals (repeat + CSS content) — still accurate since the gate's surface is unchanged; `test-audit-design-impeccable/SKILL.md:81` describes the variety unit including the home-photo-subject call — consistent with the Step 4 routing line. `site-design.md`/`site-design-repair.md` correctly hold no rule prose (contract: rules print once from the export). `run-fixtures.ts` CSS_CONTENT fixture's stylesheet holds no photo props. No AREA.md in the diff. No documented behavior changed beyond the two intended lines.
- **Live surface**: zero of 62 committed `site.css` files and no package HTML uses a refused property (verified at planning) — criterion 7's "no fixture changes" holds without surprise.
- **Serial vs workers**: two workers, disjoint owned paths, same wave — matches the plan's grouping and the subagent config.

## Verdict

`ready`
