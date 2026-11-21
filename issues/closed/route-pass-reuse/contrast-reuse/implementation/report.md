# Report: contrast-reuse

Serial-solo run (plan: every wave one unit); A implemented, no workers.

## Commits

- `efb81613ba` test(contrast-reuse): route-pass reuse cases (wave 1, red-first per plan)
- `3fddf6c08c` feat(contrast-reuse): port route-pass reuse into measure-text-contrast (wave 2)
- `455ecadc0a` + `7976b027d3` (B, check.repair): F1 reproduction + fix — store passes keyed by requested URL under the served file
- `51b5cf3128` test(contrast-reuse): F2 repair — two criterion-3 cases + scoped static assertion

Base `a1021dd60b30` → head `51b5cf3128`. Refresh: fetched `origin/main`, rebase no-op, branch already on current base.

## Changed files

- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` — Buffalo `f772a0b07` reuse hunk ported verbatim (pre-change file was byte-identical, verified by diff) except C3/C4: `resolveStaticFile` serves the route→dist-file key, `/404.html` and `/404` both resolve; `openRouteVerdicts` `dependsOn` adds `reaper.mjs`, `repo-paths` and `semantic-carrier-contract` (contrast-core's own import — found missing by the mirror run) plus `integrations/lens/mockup-types.ts` (C4); `settings` carries viewports, emitted schemes, Playwright version and composition attribution (lock item 3); passing routes store `{measured_elements, findings}` and merge back into the report; `ran_routes`/`reused_routes` added.
- `.claude/skills/test-verify/test/text-contrast-reuse.test.ts` — new suite (committed at planning; `Test-Change:` trailer on `3fddf6c08c` covers the one post-commit edit, adding `semantic-carrier-contract.ts` to mirror + assertion).

## Commands run (initial implement)

- `bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts` — green first attempt `check contrast-reuse-tests` red 1: mirror run failed ENOENT writing the report because `contrast-core.ts` imports `_shared/schemas/semantic-carrier-contract.ts`, absent from the mirror (log `check-contrast-reuse-tests-1795227425205-61127.log`). Root cause fixed in the script (`dependsOn` + mirror + assertion), not patched around; rerun green: 5 pass / 0 fail, 7.45 s (log `check-contrast-reuse-tests-1795227446004-72967.log`).
- `bun run test:route-verdicts` — 12 pass / 0 fail (log `check-route-verdicts-helper-1795227448509-81375.log`) — settings-clause helper proof per brief note D.
- `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` — all cases PASS, exit 0 (log `check-contrast-self-test-1795227449488-81377.log`) — criterion 5 part 1: measurement and verdicts unchanged for measured routes.
- `bun run test:e2e:declared-surfaces` — 5 passed incl. census read `report.routes` equality and per-route findings at both viewports (log `check-e2e-declared-surfaces-1795227454878-83427.log`) — criterion 5 part 2. Wall time ~3.6 s suite on this machine.
- `akrogon verify` on committed head `3fddf6c08c` — `verify leaf 3fddf6c08c...: green`.

## Criterion proofs

1. Rebuild no change → `ran_routes` 0, report holds every route + stored counts/findings: test `reuse: an unchanged rebuild…` — green (warm run `ran 0, reused 4`, `measured_elements` equal, stored aria-hidden unresolved finding merged back).
2. HTML-only change → only that page, `/404.html` resolvable: test `reuse: an HTML-only change…` — green (`ran 1` on `about/index.html` edit; `ran 2` on `404.html` edit covering `/404` + `/404.html` — C3).
3. Non-HTML dist / checker / helper / mockup-types / attribution → every route: test `reuse: shared dist, attribution or dependsOn changes…` — green (site.css append → ran 4; component-id change → ran 4; mirrored helper/checker/mime edits → ran 4 each). Constant settings via helper tests (green).
4. Failing route not stored, measured next run: test `reuse: a route with a failing finding…` — green (bad.html absent from saved store, rerun measures only it, repaired bytes stored).
5. Measurement/verdicts unchanged: self-test exit 0 + declared-surfaces census read green.

## Grant / count lines

No grants, no paid launches, no credentials. All runs local.

## check.fix pass (B F2 — handed to A)

F2: two criterion-3 key inputs had no observing case (contrast-core edit; HTML-only emitted-scheme change) and the static assertion searched the whole file. Repaired in `51b5cf3128` by adding the cases (no product change — the criteria hold, only the proof was missing):

- Mirror block now edits mirrored `contrast-core.ts` → `ran_routes 4`.
- An HTML-only dark media-rule add flips `emittedSchemes` → `ran_routes 4`, `schemes: ["light","dark"]` asserted in the report.
- Static case now slices the `dependsOn:` array and the `settings:` block: `contrast-core` must appear inside `dependsOn`, `schemes` inside `settings`.

Deliberate-break reds (single break each, discarded): `check contrast-break-schemes: 1` — `schemes` dropped from settings, dark case got `ran 1, reused 3` (log `check-contrast-break-schemes-1795228036323-252899.log`); `check contrast-break-core: 1` — `contrast-core` dropped from `dependsOn`, mirror core-edit got `ran 0, reused 4` (log `check-contrast-break-core-1795228056873-266867.log`). Green rerun `check contrast-reuse-tests: 0`, 6/6 (log `check-contrast-reuse-tests-1795228075486-294710.log`).

Refresh after the test commit: no-op (already on `a1021dd60b30`). `akrogon verify` on head `51b5cf3128`: `verify leaf 51b5cf3128b5ca4eb153cd99be2ddf55dcd37e1c: green`. F1's criterion-5 proofs were rerun by B on `7976b027d3`; no code input changed since.

## Known limitations / unverified

- None. `text-contrast-measurement.md` deliberately untouched (design exclusion B/D).
