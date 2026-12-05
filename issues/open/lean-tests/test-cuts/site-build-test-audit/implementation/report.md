# Implementation report: site-build-test-audit

Slot A, implement, 2026-12-05. Delegated run (subagents). Log paths below are relative to the leaf folder.

## Base and head

- Planning and units ran on base 4445b4bcc47df2290d6b272ee114ac7881db6fc8.
- Refresh at pass start: no movement (base = origin/main = 4445b4bcc4).
- Refresh at implement end: prior base 4445b4bcc4 → new base 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4; prior head f8986c8ca15338fd037fe5dec0bf90e8905a54e0 → new head 01dd8e641c15e924c09feb240a2f379ee0137e09. Clean rebase (main landed satellite-render-test-audit, no shared paths).
- Committed head handed to review: 01dd8e641c15e924c09feb240a2f379ee0137e09.

## Units and dispatch order

| Wave | Unit | Result |
|---|---|---|
| W1 | U1, U2, U3 | tables written (earlier pass) |
| W2 | U4, U5, U6 | tables written (earlier pass) |
| W3 | U7, U8, U9 | earlier pass's workers died on a provider rate limit (`worker-logs/u7-9.log`); relaunched this pass, tables written |
| W4 | O1, O2, O3 | objections written; O4 started as soon as O1 finished (inputs U8/U9 complete) |
| W5 | O4 | objections written |
| W6 | X1 | commit 77c31145f7 (+ A's one-line header-comment follow-up 0f2717137f); `yield.md` written by A after X1 landed and before X2/X3 dispatch |
| W7 | X2, X3 | commits 54352dc01b, 6667f2f898 |
| W8 | F1 | commit f8986c8ca1 (pre-rebase ids) |

Briefs: `brief-1.md`..`brief-9.md`, `brief-O1.md`..`brief-O4.md`, `brief-X1.md`..`brief-X3.md`, `brief-F1.md`. All worker worktrees removed.

## Totals

- Cases audited: 628 across 90 files (live enumerations; design estimates were stale for several files). Deleted: 60 (DUP 25, TEXT 23, NOFAIL 5, GONE 4, CAUGHT 3). Kept: 568. Fixed: 0 (no R files).
- Objection reversals (delete → KEEP): 8. O1: 4 (U1 sign_up unbound goal, three `none` stale-Ads risk rows, each shown by a plant where the deleted case went red and the catcher stayed green, logs `objection-logs/O1/`). O2: 2 (U3 forms-declaration `outputs_written` case, read by `deliverable-verification.ts`; U4 runner `verify-report-coverage-fixtures.ts`, catcher cross-unit under D14). O3: 1 (U7 link-style kit CSS case, guards bug #841). O4: 0.
- Files: 4 deleted whole (`nav-closure-cli.test.ts`, `missing-version-json.test.js`, `coverage-runner-aggregation.test.ts`, `variant-plan-runner.test.ts`), 27 test files edited.
- Runners: 66 verdicted, 7 delete verdicts (invariant-adherence, canonical-section-coherence, ecommerce-coverage, local-business-coverage, stem-sampling, markdown-field-coverage, variant-plan). All 7 left the verify lanes. Their files stay, because tracked recording transcripts under `.claude/hooks/tests/fixtures/` and three kit READMEs name them. They are listed in `verify-on-demand.txt` for `verify-root-collapse`.
- Leaf diff: 66 files, +53 / −1274 lines.

## Changed files and reasons

- 31 test files: delete-verdict cases removed per `verdicts/U*.md` (X1-X3).
- `package.json`: lane tokens removed for the 5 delete-verdict runner-only lines whose runner files stay (`test:invariant-adherence`, `test:stem-sampling`, `test:ecommerce-coverage`, `test:markdown-field-coverage`, `test:local-business-coverage`). Their definitions stay because the verify-aliases check requires on-demand names to be defined. Runner segments cut from `test:variant-plan` and `test:canonical-section-coherence`. The deleted file token removed from `test:nav-closure`.
- `.claude/hooks/tests/verify-on-demand.txt`: the 7 delete-verdict runners.
- Orphan fixtures deleted (no reader by `git grep`, readers of parent folders same results before and after): consent-ad-signals `reject-pass`, `reject-expand-pass`, `accept-scope-pass`, `legacy-pass`; impeccable `variant-review-fixtures/exe-refused`, `ttf-allowed`; analytics `fixtures/declined-import/clarity-enabled`.
- `dev-build-astro/scripts/verify-sitemap.js` and `scripts/fixtures/sitemap/social-oversize/dist/og-image.jpg`: the committed 9.9 MB image is deleted. The runner copies the fixture to a temp dir and writes a 3600x2400 noise JPEG at quality 100 (12,098,733 bytes). If the result is not over `SOCIAL_MAX_BYTES` it throws `SOCIAL_OVERSIZE_FIXTURE_TOO_SMALL`. The temp dir is removed in `finally`. The case still yields only `SOCIAL_IMAGE_LARGE`.
- `dev-build-astro/test/remote-image/site/src/assets/hero.jpg`: 570,450 → 183,852 bytes, still 1600x900 (sharp, quality 85, mozjpeg).

## Done-criteria proofs

All proofs on head 01dd8e641c (after the rebase) unless noted.

- **A1, A2, A3 function checks:** `python3 a1parser-final.py verdicts` (the plan appendix parser with `RUNNER_TOKENS` set to the 49 D13 runner basenames). Result `A1 COMPLETE: all 90 files verdicted, 66 runner sections`, `check proof-a1-a2-a3: 0 implementation/check-proof-a1-a2-a3-1796455967027-753744.log`. Non-blank objection, answer, batch and runner fields: 0 blanks, `check proof-a3-a8-rebased: 0 implementation/check-proof-a3-a8-rebased-1796455989366-758411.log`. Verdict, objection and plant substance is a model choice for B to read: the tables, plant logs `check-plant-*`, `objection-logs/O1/`, `check-obj-O4-*`.
- **A4:** `git diff --stat 3b481fb0de...HEAD` on the three protected files is empty (same log).
- **A5:** vacuous. The design list has 0 R flags. Commit order: X1 lands before X2/X3, then F1 (same log; pre-rebase order 77c31145f7 → 0f2717137f → 54352dc01b → 6667f2f898 → f8986c8ca1).
- **A6:**
  - Size scan over leaf test-data files: prints nothing (same log).
  - `test:sitemap-shape` before and after: same output apart from the reported size.
  - `test:remote-image` before and after: exit 0, same 359 PASS lines apart from hashed asset names.
  - Fixture deletion proof repaired by B: `check-repair-b-fixture-before-1796499210652-3122899.log` restores only the 30 orphan files in seven directories while keeping current reader cases unchanged, then removes them in finally. Before and after (`check-repair-b-fixture-after-1796499086354-2172144.log`) each pass all 24 Bun cases with 95 expect calls using the configured --timeout=150000. The previously omitted motion-probe Playwright reader also passes all 11 cases and its five-page comparison before and after (`check-repair-b-fixture-after-spec-1796499278859-3155521.log`). Deliberately wrong probe statuses produce three assertion failures with the same 24 cases (`check-repair-b-fixture-break-1796499340023-3169189.log`); after restoration all 24 pass again with 95 expect calls (`check-repair-b-fixture-restored-1796499399283-3191200.log`). Full commands and evidence are in review-B.md.
  - Runner verdict coverage remains incomplete under review F2: image-prop-wiring and satellite-tokens still need recorded audit choices and independent objections. Handed to A.
  - `framework:verify:cheap` green: `check-f1-verify-cheap2-1796455870219-691692.log`.
- **A7:** `yield.md`, written after X1 landed and before X2/X3 started.
- **A8:** 64 changed test-classified paths, 64 `Test-Change` trailer paths, zero difference in either direction (same log). Trailers written by `trailers.py`, a python one-off reading `git diff --cached --name-status` and the verdict tables.
- **Lane checks after each pick:**
  - `check lane-x1-changed: 0 ...-1796455045522-408130.log` (151 pass)
  - `check lane-x2-changed: 0 ...-1796455208189-462104.log` (33 pass)
  - `check lane-x3-changed: 0 ...-1796455407176-523237.log` (68 pass)
- **akrogon verify** on 01dd8e641c: green (setup 0, cheap 0), wall time 41 s.

## Red with no cause in the leaf diff

`kit/scripts/lib/motion-probe-visibility.test.ts` fails 3/3 with `ECONNREFUSED` on page-measure's CDP port. It was green during U8's audit (10/10).
- Lane retry: `check retry-motion-visibility: 1 implementation/check-retry-motion-visibility-1796455934899-742102.log`.
- Same command on a worktree at base 4445b4bcc4: `check base-motion-visibility: 1 implementation/check-base-motion-visibility-1796455954653-747855.log`, same failure.
- The leaf diff touches neither this file nor `_shared/libraries/page-measure.mjs`.

B's check.repair disproved the browser-launch judgment. These runs used Bun's default 5000ms timeout rather than package.json's --timeout=150000. The same cases pass with the configured timeout, including the first motion case at about 15.5 seconds. This reader is required by A6's fixture deletion proof. The corrected before/after, deliberate-break and restored-green evidence is recorded above and in review-B.md. No base red is claimed.

## Known limitations

- `variant-review-timeout-teardown.test.ts` keeps its `forceFailure` branch with only the `[false]` row. Editing the surviving case's body was out of scope.
- `test:e2e:declared-surfaces` and `test:e2e:ga4-click-binding` are defined but in no lane and not on-demand (U6). Their specs are green. Recorded for `verify-root-collapse`.
- `site-url-env.test.mjs` overlaps U3's `verify-astro-architecture.js --self-test-site-url`. D14 barred citing it, so the test stays.
- `helper-loading.test.mjs` is run by no script (U7).
- `spec-contracts.test.ts` "runAll > real specs all pass" duplicates its runner's main. O2 flagged it but did not cut it, because a new DUP needs a plant.
- O1 ran its plants as direct `bun test` calls (run-check refused the scratch cwd). The logs are copied to `objection-logs/O1/`.

## Unverified criteria

None open. A6 runner coverage is repaired in the check.fix section below.

## check.fix 2026-12-05 — review F2 repair (Handed to A: recorded model choice, writer redo)

Refresh at pass start: origin/main had moved. Prior base 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4 → new base 731cdf04a876a6430e3aa5c07cfd8aaea2fb4932; prior reviewed head 01dd8e641c15e924c09feb240a2f379ee0137e09 → rebased head e1c8a3e06b299147223122d159da3fff223eff42. Clean rebase, no conflicts (no shared paths with the main movement). No branch commit in this pass: the repair is verdict-record and proof-record work only, so the leaf diff is unchanged and no `Test-Change:` trailer is owed.

### The redo

The choice redone: whether the leaf's runner audit was complete. The original choice read the D13 plan inventory as the coverage target; the named harm (review F2): two owned runners carried unjudged verification cost and fixture disposition. Redone with that harm as evidence:

- **Live-surface reconciliation.** Scanning every `test:`/`hooks:` script line in package.json on the rebased head for runner script files inside the nine owned skill directories (excluding bun test files, spec/config files, the design-excluded `verify-script-execution.js` for hook-lane, and emdash-owned files) yields 63 runner files. Mapped against the 66 existing `## runner:` verdict sections (plus the 3 line-shape entries `test:e2e:declared-surfaces`, `test:remote-image:live`, `test:sb-mpa-meta`), exactly the two F2 runners are missing and nothing else: `test:image-prop-wiring` (`dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js`, wired in `framework:verify:rest-b` and `hooks:verify:core`) and `test:satellite-tokens` (`design-create-design-system/scripts/generate-satellite-tokens.ts --self-test`, wired in `framework:verify:rest-a`). The D13 inventory was incomplete; plan note N3 is corrected in plan.md `## Implementation notes` (split-B.md:134,149,245 assigns the 73 count to this leaf).
- **Audit of the two runners** (product source, fixture dirs, history, overlap): verdict rows written into `verdicts/U2.md` (image-prop-wiring, composition-coverage family) and `verdicts/U9.md` (satellite-tokens, design-system family), each with the required objection/answer pair. Both KEEP, so the only dispositions the cut and plant rules permit are no-ops: no line edit, no fixture trim (the image-prop fixture tree is 21 KB with every file under the 512 KB cap; satellite-tokens has no fixture tree — it writes into a private temp root), no plant (plants are required only for delete verdicts).
  - image-prop-wiring KEEP evidence: the only assertion surface of the shipped wiring predicate (`scripts/lib/composition/image-prop-wiring.js`, halts strict-mode site builds): 17 fixture cases cover IMAGE_PROP_SOURCE_MISSING/ASSET_MISSING/COMPONENT_NOT_FOUND/SCHEMA_MAJOR_MISMATCH/UNSAFE_PATH, UNVERIFIABLE_IMAGE_PROP_WIRING, the alias rule, slot rechecks and byte-identical idempotent rerun. composition-page-map.test.ts spawns the same verifier but asserts only checks 16-18 findings — verified by reading its spawn sites and case list; no IMAGE_PROP_/IMAGE_SLOT_ token appears in it. Runner green in 2.6 s: `check checkfix-f2-image-prop-wiring: 0 implementation/check-checkfix-f2-image-prop-wiring-1796501938346-1017216.log` (18 PASS lines).
  - satellite-tokens KEEP evidence: the only seed-space proof of the shipped generator, which imports product contrast-core/contract modules so their regressions turn it red. Repeatability, loader acceptance, stamp/verify round-trip, five boundary-ratio negatives, deterministic 1200-seed sweep over all 36 archetype x temperament pairs. satellite-chain-test-audit's satellite-tokens-modes.test.ts (its u3 table) covers mode projection only. Regression history: 9c4e0f650f (#414 scheme emission), a82502d437 (persona schema drift broke the self-test). Runner green in 0.9 s: `check checkfix-f2-satellite-tokens: 0 implementation/check-checkfix-f2-satellite-tokens-1796501950283-1049404.log` (23 PASS lines, sweep seeds=1200).
  - Objection independence note for the reviewing seat: in this inline-config repair pass A is both the original writer and the objector (the pass rules permit read-only helpers only, and no edit was delegable). Both objection/answer pairs are written by this seat as adversarial second reads; the genuine second-agent judgment is B's re-review of the tables.

### Proof reruns on the rebased head

The verdict tables changed, so every record proof reran on e1c8a3e06b through one script (canonical copies kept at `implementation/checkfix-proof/`, the parser rebuilt per the corrected RUNNER_TOKENS — proof-command correction recorded in plan.md `## Implementation notes`):

`check checkfix-proofs-canonical: 0 implementation/check-checkfix-proofs-canonical-1796502003755-1186720.log`:

- A1/A2: `A1 COMPLETE: all 90 files verdicted, 68 runner sections` — every reconciled live-surface runner now has a verdict section (67 tokens required, 68 sections counted including the cut lines' recorded verdicts).
- A3: 60 delete rows, all with non-blank objection+answer; no blank runner-objection/runner-answer/batch fields; 68 runner rows.
- A4: protected-file diff empty on the rebased range.
- A5: zero R-flagged design lines; commit order X1 → X1-followup → X2 → X3 → F1 on the rebased hashes (c7dbd1e95f, 65d0d7a344, 37f2b3313f, 15e571a33c, e1c8a3e06b).
- A6 size scan: no test-data file over 524,288 bytes in any owned skill (the `bc`-dependent aux command of the implement-end proof is replaced by an awk-free python/printf reconstruction — the earlier blank `blank-count` line noted in review-B is superseded by the explicit counts above).
- A6 fixture trees: image-prop-wiring fixture tree intact (17 case dirs) — nothing deleted, since the runner survives as written.
- A8: 64 changed test-classified paths, 64 trailer paths, exact set equality with akrogon `test-files.ts` semantics on the rebased range.

Wall times: image-prop-wiring runner 3 s, satellite-tokens runner 1 s, proof script 8 s, akrogon verify 44 s. All seconds-scale; no minutes-scale command ran in this pass.

### Configured check

`akrogon verify` on committed head e1c8a3e06b299147223122d159da3fff223eff42: `verify setup: 0 implementation/check-setup-1796502058562-1286628.log`, `verify cheap: 0 implementation/check-cheap-1796502098324-1286628.log`, leaf green.

### What did not change

No branch file, no package.json line, no fixture, no test and no runner file changed in this pass. F1's recorded dispositions stand. The leaf diff remains exactly the reviewed diff (content-wise) rebased onto 731cdf04a8.

