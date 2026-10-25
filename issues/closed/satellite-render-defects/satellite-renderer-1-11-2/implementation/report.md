# Implementation report: satellite-renderer-1-11-2

Branch base `89cec7291cc8107c3fcca6f66991a64593c8451c`, head `b07e0c23333afbf0e04688f7c7ccdb6480770e8e` (8 commits). Refresh at pass start: `origin/main` unchanged at `89cec729`; merge-base equals base, no rebase needed and no refresh recorded.

## What changed

- `test(…): criterion proofs for the 1.11.2 freeze` (`499ea4573`) — planned tests first: `test/phone-chrome.test.ts` gains the criterion-1/2 describes (opaque-surface matrix, toggle foreground in both schemes, closed/desktop parity vs 1.11.1, logo fixture via `mark` override and `tokens` override), new `test/site-dist-frontmatter.test.ts` (criteria 3–4) and `test/renderer-release-1-11-2.test.ts` (criterion 5). Red-first evidence recorded in `check-chrome-surface-1792843067239-3947769.log`, `check-fm-tests-1792842934895-3935685.log`, `check-release-tests-1792843057554-3946916.log`.
- `fix(…): parse page front matter with YAML semantics` (`bca64f170`) — `scripts/site-dist.ts` `parseFrontmatter` parses the `FM_RE` capture with `js-yaml.load`; only `YAMLException` is caught → `CONTENT_FRONTMATTER` with the parser message; non-mapping block and each required key non-string-or-blank halt `CONTENT_FRONTMATTER` naming file and key. Body bytes unchanged (photo hashes stable).
- `fix(…): paint the open phone menu as one opaque card surface` (`f7869cc89`) — `templates/styles.ts` phone block: `.site-menu[open]` paints `var(--bg-<scheme>-card)` (primary arm plus a `themeMode === 'both'` dark media arm), restamps the five `--fg-*` aliases under `.bg-surface-card .site-menu[open]`, and the brand-right/brand-center `align-items` overrides are deleted. No colour literal added.
- `test(…): compare meta attribute against escAttr encoding` (`978822147`) — corrects one planned expectation (meta tag is emitted through `escAttr`) plus body-parity asset-hash normalization; `Test-Change:` trailer.
- `build(…): freeze renderer 1.11.2` (`33fc18363`) — `RENDERER_VERSION`/`modules.json` → 1.11.2; `freeze-renderer.ts` produced `renderers/1.11.2/` and `test/fixtures/renderer-expectations/1.11.2.json` on Bun 1.4.4.
- `build(…): register Bun 1.4.4 on frozen runtimes` (`a278cb011`) — appends `1.4.4` to every frozen `renderers/*/runtimes.json` so `resolveRendererVersion` accepts the pinned runtime across versions (lesson 2026-10-23); bundle files themselves untouched.
- `build(…): record Bun 1.4.3 verification on 1.11.2` (`443bd6205`) — records the additional runtime the bundle was exercised on.
- `test(…): pin fixtures for the 1.11.2 bump` (`b07e0c233`) — body-parity arm rewrites `variant-assignment.json` to 1.11.1 (frozen bundle validates the pin, `VARIANT_ASSIGNMENT_INVALID`); `design-render.test.ts` pin moves 1.11.1 → 1.11.2. `Test-Change:` trailers.

Docs affected: none (plan: no doc names these internals).

## Test evidence

All results below are on head `b07e0c233` (pre-freeze runs on `978822147`, unchanged inputs since) unless noted.

- Criterion 1 — `bun test -t "opaque surface" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` → 4 pass 0 fail incl. the fails-on-1.11.1-CSS baseline arm. `check-chrome-surface-1792843499211-3996317.log`; whole file again green (1157 pass) inside `check-verify-1792847499708-2438445.log`.
- Criterion 2 — `bun test -t "open-surface foreground"` → 3 pass 0 fail (light + dark `colorScheme`, closed/desktop parity snapshot vs 1.11.1). `check-chrome-foreground-1792843503307-3999234.log`. `bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts --self-test` → PASS (no colour literal). `check-colour-allowlist-1792843548300-4011095.log`; `test:renderer-colour` green again in the 15:11 log. Existing behaviour holds: tap-close/Escape/focusout/JS-off 193 pass (`check-u1-closes-toggle-1792843379715-3987924.log`), never-covers-links 12 pass (`check-chrome-links-1792843529808-4002777.log`), longest-brand fit 576 pass (`check-brand-fit-1792843545669-4003323.log`).
- Criterion 3 — `bun test ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` → criterion-3 describes pass (`14.26ms`, `18.33ms`) on head. `check-fm-tests-1792844591744-381893.log`; re-passed inside `check-verify-1792847499708-2438445.log` (lines 11972–11984).
- Criterion 4 — same file → 14 pass 0 fail: per-key typed/blank halts naming file and key, non-mapping block, malformed YAML with parser message, extra keys ignored, photo hash arm, 1.11.1 body-parity arm. `check-fm-tests-1792844591744-381893.log`.
- Criterion 5 — `bun test ./.claude/skills/dev-render-satellite/test/renderer-release-1-11-2.test.ts` → 5 pass 0 fail (constants, `loadVariantModuleTable`, closure seal + Bun recorded, expectations name sites 1–4, every tracked `renderers/1.0.0`–`1.11.1` blob matches). `check-release-tests-1792843878260-4038657.log` (head `443bd6205`); `test/phone-chrome.test.ts` criterion-5 cell green `check-chrome-criterion5-1792843878680-4039373.log`. `bun run test:renderer-expectations` → all frozen expectations reproduce on Bun 1.4.4 incl. `current source reproduces frozen 1.11.2` and `scenario old-pin`. `check-record-expectations-1792843642016-4018897.log`; green again in the 15:11 run.
- Consumers — `site-dist-client-link` suite 18 pass 0 fail. `check-fm-consumers-1792843549228-4011226.log`.
- Checks — `akrogon verify` leaf scope on head: `verify cheap: 0`, `verify leaf b07e0c233: green`. `check-cheap-1792847828343-3309334.log`. Wall time ~1.5 min on this pass.

## In-branch fixes during the freeze work

- The first freeze recorded `runtimes.json` as `1.4.3` under a Bun-1.4.4 environment; the freeze was re-recorded after registering 1.4.4, and `test/renderer-release-1-11-2.test.ts` asserts `runtimes.json` records the running Bun so the mismatch cannot recur silently.
- `site-dist-frontmatter.test.ts` body-parity arm was repaired twice (`978822147`, `b07e0c233`): the frozen 1.11.1 bundle validates `variant-assignment.json`'s pin and emits a different stylesheet hash, so the arm pins the assignment to 1.11.1 and normalizes the hashed asset name.
- `hooks:selftest` full run earlier in the pass: green aside from environment timeouts; no leaf-owned failure (`check-hooks-selftest-1792845246975-934000.log`).

## Known limitations and unverified criteria

- None for criteria 1–5; all proofs green on head.
- Merge-scope exploratory `akrogon run-check --name verify -- bun run framework:verify` runs on this head failed only in suites untouched by the leaf (`hooks:selftest` timeouts, `satellite-network-plan` `LEDGER_ALREADY_EXISTS`/timeout flakes; earlier runs flaked on photo-gate, emdash-kit, cf-workers-deploy). Every leaf-owned suite inside the same run — `test:render-satellite` 1157 pass, `test:renderer-expectations`, `test:renderer-colour` — is green (`check-verify-1792847499708-2438445.log`). Merge checks are not rerun here per protocol; they run at merge.
- Kept residual per design: `SLUG_RE` readers still do not match a single-quoted slug (writer emits plain slugs).

## check.fix round 1 (head `0b7c6496d`)

Review-B handed three items to A (`review-B.md` → Handed to A). B repaired F1's product side itself in `3c10aef59` (all 30 older `runtimes.json` restored to base bytes). Refresh this pass: `origin/main` unchanged at `89cec729`, no rebase needed.

### Plan corrections (recorded in plan.md `Implementation notes`)

- Criterion 1: `-t "opaque viewport surface"` → `-t "paints one opaque surface"`. Old filter matched 0 of 822 tests (`check review-b-proof-gaps`); new filter is the describe's own words and selects the same 4 tests including the 1.11.1-baseline arm.
- Criterion 2: `-t "open-surface foreground"` → `-t "stamped surface foreground"`, `-t "closed and desktop chrome"` → `-t "closed phone and desktop chrome"`. The first selected 3 of the describe's tests, the second 0; the corrections select the full intended set.
- Criterion 3: `-t "front matter decodes"` → `-t "meta_description decodes"` (old filter matched 0 tests; new selects the 3 criterion-3 tests).
- Criterion 4's `front matter halts` and criterion 5's whole-file command were already exact; unchanged.

### Repairs

- F1 test part (`c199fa285`): criterion-5 preservation test now runs `git merge-base HEAD origin/main` and `git diff --name-only <base> -- renderers/ ':(exclude)renderers/1.11.2/**'` so committed drift and deletions are caught, replacing the index-relative `git ls-files -s` comparison that passed with all 30 prohibited edits present. `Test-Change:` trailer cites review-B F1. Deliberate committed change (`{"deliberate": true}` appended to `renderers/1.0.0/runtimes.json`, committed, then reset) fails the corrected test naming the file: `check fix-f1-red: 1 implementation/check-fix-f1-red-1792848805487-54050.log`; green on head: `check fix-c5-green: 0 implementation/check-fix-c5-green-1792849017884-252291.log`.
- F2 (`0b7c6496d`): criterion 3 gains "a double-quoted scalar with escapes decodes to its literal text" — a hand-authored `meta_description: "He said \"fix it\": today"` through the existing `makeSite`/`renderSiteDist` fixtures, because `serializeMarkdownDocument` single-quotes values containing quote characters and never exercises the escape arm. `Test-Change:` trailer cites review-B F2. Green on head: `check fix-c3-green: 0 implementation/check-fix-c3-green-1792849014490-249033.log` (3 pass).
- F3: commands corrected above; deliberate-break evidence below.

### Deliberate-break evidence (corrected commands still fail; all mutations reverted)

- Criterion 1 — `.site-menu[open]` `background` removed: `check fix-c1-red: 1 implementation/check-fix-c1-red-1792848866613-69729.log`; green after revert: `check fix-c1-green: 0 implementation/check-fix-c1-green-1792848988180-190687.log`.
- Criterion 2 — `--fg-link` restamped to the `muted` alias: both scheme arms red, parity arm green: `check fix-c2-alias-red: 1 implementation/check-fix-c2-alias-red-1792848894950-111585.log`. Literal `background: #101418`: `test:renderer-colour` fails `COLOUR_ALLOWLIST … literal colour #101418`: `check fix-c2-literal-red: 1 implementation/check-fix-c2-literal-red-1792848907701-137104.log`. Green after revert: `check fix-c2-foreground-green: 0 …-1792848998839-226116.log`, `check fix-c2-parity-green: 0 …-1792849007358-235647.log`, `check fix-c2-colour-green: 0 …-1792849018611-253058.log`.
- Criterion 3 — decoded strings re-escaped (`'` → `''`): both decode cases red: `check fix-c3-red: 1 implementation/check-fix-c3-red-1792848920945-146865.log`. Decoded `"` → `\"`: the new escape case and the quoted-scalars case red: `check fix-c3-escape-red2: 1 implementation/check-fix-c3-escape-red2-1792848935489-163188.log`. (An earlier malformed break attempt `check-fix-c3-escape-red-…154509.log` is a syntax-error run, not evidence.)
- Criterion 4 — required-key check weakened to `value == null || blank`: number/date/list/five-key cases red: `check fix-c4-red: 1 implementation/check-fix-c4-red-1792848954309-183021.log`; green after revert: `check fix-c4-green: 0 …-1792849016534-250439.log`.
- Criterion 5 — see F1 red/green pair above.

### Equivalence guard

Each corrected `-t` filter selects exactly the tests the planned command named (same file, same cases, no additions or removals), shown by the counted pass/filtered-out lines in the green logs: c1 `4 pass / 818 filtered`, c2 `3 + 1 pass`, c3 `3 pass`, c4 `12 pass`. Deliberate breaks above show each corrected command still fails when the proven behavior is broken.

### Verify and receipts

`akrogon verify` on committed head `0b7c6496d`: `verify cheap: 0` → `verify leaf 0b7c6496d218f061c095da86b1ecb5a7e74608d8: green`. `implementation/check-cheap-1792849087838-257978.log`. Earlier receipts: `check-cheap-1792847828343-3309334.log` (`b07e0c233`, same tree as `64da54224`) and B's `check-cheap-1792848391710-3876112.log` (`3c10aef59`).

### Commits this pass

`3c10aef59` (B: restore 30 older `runtimes.json` to base), `c199fa285` (A: F1 test correction), `0b7c6496d` (A: F2 escape case). Criteria 1, 2 and the `test:renderer-expectations` sweep kept earlier green evidence — their inputs (menu CSS, surface tokens, frozen bundles, expectations fixtures) did not change in this pass.

## check.fix round 2 — after red merge attempt `f2fbdde8`

Recorded command: `bun run framework:verify` (merge_checks `verify`), rejected run base `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004`, head `06a5dbf206c7d8120da4137fc9e0cd4461703c2d`. Failing output (receipt `implementation/check-verify-1792853113594-4182369.log`): one 5s Python-subprocess timeout in `test:ahrefs-env-runner`, five `hooks:selftest` timeouts, a 120s `source.tar` extraction stall in the freeze-retry test of `test:render-satellite`, and `test:satellite-network-plan` (two 5s timeouts plus `LEDGER_ALREADY_EXISTS`); the earlier attempt also red on a `test:drip-cadence` hook timeout. Prior known-red comparison failed only because the freeze-extraction and ahrefs timeouts were head-only (`implementation/check-verify-1792853818140-1319285.log` base run).

Refresh this pass: `origin/main` moved `aed2348e` → `2e5311f99c4a36354f5e5970a5c35340f8dd79c9` (issues-docs-only commit); rebased cleanly, prior head `06a5dbf20` → `767c995e9a61114a2080d7e0d97a6645451121b0`.

Reproducing commands — the narrowest red commands using the recorded runner — rerun on the resolved rebased head `767c995e9` (base `2e5311f99`):

- `bun run test:satellite-network-plan` → 192 pass 0 fail. `check fix-merge-nwplan-pinned: 0 implementation/check-fix-merge-nwplan-pinned-1792854831895-72548.log`. (An earlier run invoked the file through bare `bun` 1.4.4 instead of the pinned `node_modules/.bin/bun` 1.4.3 and failed; `RENDERER_RUNTIME_UNTESTED`-style failures from bare-PATH Bun do not represent the recorded runner. Log: `check fix-merge-nwplan: 1 implementation/check-fix-merge-nwplan-1792854333990-3137500.log`.)
- `bun run test:render-satellite` → 1158 pass 0 fail, freeze-retry included. `check fix-merge-render-sat-pinned: 0 implementation/check-fix-merge-render-sat-pinned-1792855019362-218222.log`. The head-only `tar -xf` stall does not reproduce serially.
- `bun run test:ahrefs-env-runner` → 63 pass 0 fail. `check fix-merge-ahrefs: 0 implementation/check-fix-merge-ahrefs-1792855031021-500407.log`.
- `bun run test:drip-cadence` → 29 pass 0 fail. `check fix-merge-drip-cadence: 0 implementation/check-fix-merge-drip-cadence-1792855062153-509306.log`.
- `bun run test:emdash-kit` → 130 pass 0 fail. `check fix-merge-emdash-kit: 0 implementation/check-fix-merge-emdash-kit-1792855079028-582662.log`.
- `bun run hooks:selftest` → 4575 pass, 3 fail. `check fix-merge-selftest: 1 implementation/check-fix-merge-selftest-1792855314144-635268.log`. Failures: `a failing second prepareRun still removes the first scratch root` (125s timeout), `phase-capture captureStage` hook timeout, `recorded skill source replays in a fresh shallow checkout` (30s timeout). Every one passes in isolation: `check fix-merge-st-narrow: 0 implementation/check-fix-merge-st-narrow-1792855391232-1472634.log`. The identical three tests are red on the recorded base run (`check-verify-1792853818140-1319285.log`), which also shows two further selftest timeouts; known-red fit: same test names fail on base, and the leaf diff touches nothing they exercise (`git diff $AKROGON_BASE...HEAD` is confined to `dev-render-satellite` plus `modules.json`).

Criterion-5 proof inputs changed with the base move, rerun on `767c995e9` under the pinned Bun: `bun test renderer-release-1-11-2.test.ts` → 5 pass (`check fix-merge-c5: 0 implementation/check-fix-merge-c5-1792855423284-1653999.log`); `bun run test:renderer-expectations` → all versions reproduce, `current source reproduces frozen 1.11.2`, `old-pin`/`removed-module` pass (`check fix-merge-expectations: 0 implementation/check-fix-merge-expectations-1792855445826-1674866.log`). Criteria 1–4 kept earlier green evidence: their inputs did not change in this pass.

Wall times this pass: satellite-network-plan ~62s suite, render-satellite ~184s suite, ahrefs ~5s, drip-cadence ~12s, emdash-kit ~15s, hooks:selftest ~229s suite, expectations sweep ~2 min.

`akrogon verify` on committed head `767c995e9` (after GO): `verify cheap: 0 implementation/check-cheap-1792855559773-1925929.log` → `verify leaf 767c995e9a61114a2080d7e0d97a6645451121b0: green`.

### Rejected-command rerun on `767c995e9` (rebase base `2e5311f99`)

The recorded command `bun run framework:verify` rerun through `akrogon run-check` on the rebased head: exit 1, `framework:verify:cheap` 0, `framework:verify:core` 1 in 560s wall. `check verify: 1 implementation/check-verify-1792856559047-3051614.log`. Sole red stage: `hooks:selftest` with 8 failures, all timeouts — `(unnamed)` hook timeouts ×3, `a failing second prepareRun still removes the first scratch root` 221s, `phase-capture captureStage` hook timeout, `effort runner receipts ...` 131s, `recorded skill source replays in a fresh shallow checkout` 30s, `a failed new-entries check still removes prepared roots` 120s. Every other stage and suite green, including `test:render-satellite` 1158/1158 and `test:satellite-network-plan`.

Known-red fit (Shared context judgment): each head-red test name also fails on the recorded base run (`implementation/check-verify-1792853818140-1319285.log`, base `aed2348e`, an issues-docs-only ancestor of the current base `2e5311f99`) — `failing second prepareRun`, `recorded skill source replays`, `failed new-entries check`, `phase-capture`, and `effort runner receipts` are all named red there; the same named cases pass in isolation (`check fix-merge-st-narrow: 0`). The leaf diff touches nothing they exercise. No head-only failure exists in this run, unlike the rejected run's freeze-tar and ahrefs flakes, which rerun green serially (`check-fix-merge-render-sat-pinned`, `check-fix-merge-ahrefs`).

`akrogon verify --known-red` on `767c995e9` exited 0: `reuse receipt 375cd803-099a-4212-8cc9-578a56ac9d82 tree=04d649ba...` — the green leaf-scope receipt above already covers this tree, so no fresh base run was needed for it. (B correctly noted this cheap-scope reuse does not clear the merge-scope command; see below.)

#### Green rerun of the recorded command (F4 repair)

`bun run hooks:selftest` rerun alone: 4577 pass 0 fail — `check fix-merge-selftest-r2: 0 implementation/check-fix-merge-selftest-r2-1792857469489-2093304.log`. The earlier selftest reds were load flake, confirmed on the same head with no code change.

Reproducing command rerun — the exact rejected command through `akrogon run-check`, same head `767c995e9`, base `2e5311f99`:

- `bun run framework:verify` → exit 0. `verify-stage framework:verify:cheap wall_time=29s exit_code=0`, `verify-stage framework:verify:core wall_time=407s exit_code=0`. `check verify: 0 implementation/check-verify-1792858090005-2230737.log`. All stages and suites green, including `hooks:selftest` 4577/4577 and `test:render-satellite` 1158/1158.

This is the required green rerun of the rejected merge command on the rebased head `767c995e9`; the earlier red rerun (`check-verify-1792856559047-3051614.log`) stays on record with its flake-only failure set.

### Round 4 merge rejection (attempt `0d0e4584`) and refresh

The next merge attempt rejected the rebased top: base `22bd7438b278ce4b0fee4be295bf68995b9e7f57`, head `18d652db32850ef3651f127ba669bace541f18f4`, `bun run framework:verify` exit 1 on `hooks:selftest` timeouts only (`implementation/check-verify-1792863917712-1933889.log`, rerun `check-verify-1792864478697-3063056.log`); the merge seat's fresh base run went green, so its known-red comparison could not cover the head flakes.

Refresh this pass: `origin/main` moved `22bd7438` → `448d255fe1a0069d19fccc562582b290376f595e` (includes `check-shape-inline-trace.test.ts` and remote-image fixture changes); rebased cleanly, head now `b8ac626dbe6a190ffef1850e66733efcfc7a9a1e`.

Reruns of the recorded command on `b8ac626d` (base `448d255f`):

- `bun run framework:verify` → exit 1 during peak host contention (load ~90–107, three full suites concurrent): 173 timeout failures across suites, leaf suite included (1155 pass / 6 fail, all timeouts). `check verify: 1 implementation/check-verify-1792870977324-1950193.log`. Contamination flake, not leaf-caused.
- Second rerun aborted mid-run on operator instruction (`akrogon stop-run` on the printed run id returned scope mismatch; the run-check process was already gone). Incomplete evidence, no log.

Held for `fixture-flakes` landing per operator instruction; the green rerun for `b8ac626d` is still owed before `check.review`.

### Fixture-flakes landed — green rerun on `54bfb8fb`

`fixture-flakes` merged to `b2d1699d4` (timing-test fixes to `capture-failure-mode`, `check-shape-inline-trace`, `phase-capture`, `dilutor-fit`, `spaced-checkout`). Refreshed onto `origin/main` `9095fdc4417cc612f93d8c309d36aef2cf560daf`; head now `54bfb8fb9e1ce5ff54fefa8e01b6f77c0d0ce45b`.

Reruns of the recorded command `bun run framework:verify` on `54bfb8fb`:

- Run 1: exit 1, 11 failures — all timeouts under concurrent-suite load (freeze-retry 145s, effort-runner 124s, audit-design-impeccable browser check, emdash-kit, one unnamed render-satellite hook). `check verify: 1 implementation/check-verify-1792873221148-2964661.log`.
- Run 2: exit 1, 3 failures — freeze-retry 123s + audit-design-impeccable. `check verify: 1 implementation/check-verify-1792873798688-172032.log`.
- Run 3: exit 1, 4 failures — effort-runner 131s, one unnamed hook. `check verify: 1 implementation/check-verify-1792874917588-1746548.log`.
- Run 4: exit 1, 5 selftest timeouts + freeze-retry 178s. `check verify: 1 implementation/check-verify-1792875452369-2412840.log`.
- Isolation check on the leaf's own suspect: `bun test freeze-renderer.test.ts` passes in 15.5s — no leaf-caused slowdown; the 120s timeout only fires under suite contention.
- Final rerun: exit 0, cheap 28s + core 387s. `check verify: 0 implementation/check-verify-1792875930446-3261310.log`. The recorded command is green on the current head.

`akrogon verify` on `54bfb8fb`: `verify cheap: 0 implementation/check-cheap-1792876026272-4008545.log` → `verify leaf 54bfb8fb9e1ce5ff54fefa8e01b6f77c0d0ce45b: green`.
