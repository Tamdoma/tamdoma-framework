# Review B: gallery-restyle-route

Date: 2026-10-26. Phase: `check.review`. Verdict: **fix**.

Base/target (`origin/main`): `8b583fd3968caec37945e3bcc94358cf6dd328ef`.
Reviewed head: `24e1ad224166ad68efa9d65f2547a18b5214f2d2`.
Reviewed the complete 12-file initial diff, brief, design, plan, implementation report, installed check-issue references and standing design. No peer review was read or requested. Code and HEAD remain unchanged.

## Fixes

### F1: Served verification never checks generated card links

Location: `.claude/skills/dev-lens-connector/scripts/restyle-verify-served.ts:45`.

The regular expression contains a doubled backslash before the dot. It matches a literal backslash rather than the `./` prefix emitted by `generateGalleryHtml`. Every normal generated card link is omitted from `expected`.

Source and consequence: Step 4 feeds this verifier the generated local gallery and fetched Worker response. A response with the correct title and six style declarations but wrong card destinations passes, so the route can report success and rewrite state without establishing the required link identity. This violates brief C5 and plan D5. C5 explicitly names this mismatch outcome, so the deterministic negative proof is sufficient without a live Lens call.

Proof: generate a one-card gallery with the real generator, replace its served copy's `href="./variant-1-alpha.html"` with `href="./wrong-page.html"`, then invoke the real verifier. Observed exit 0 with `checked: 7` (title plus six declarations). The existing served-check test changes only the accent and does not catch missing/wrong links.

Required repair: match generated card links and add a boundary regression that rejects the wrong destination, shown red before the fix and green afterward.

### F2: Reading the encoded title breaks title preservation and rerun convergence

Locations: `.claude/skills/dev-lens-connector/scripts/restyle-prepare.ts:54` and `:121`.

`indexTitle` returns the encoded HTML text, then passes it as the generator's plain `--title` input. The generator escapes it again.

Source and consequence: an ordinary publish with `--title 'A & B'` produces `<title>A &amp; B</title>`. Restyle without the optional `gallery_title` produces `A &amp;amp; B`, then another preparation produces `A &amp;amp;amp; B`. The visible title changes and identical reruns keep producing different index hashes. This violates plan D6's existing-title default and brief C4's convergence outcome, including interruption immediately after preparation. It also defeats C2's presentation-preserving regeneration.

Proof: create the initial index using the real generator with title `A & B`, record the round, and invoke preparation twice with identical presentation and no title override. Both preparations exit 0. Observed title payloads: `A &amp; B`, `A &amp;amp; B`, `A &amp;amp;amp; B`. The two prepared index hashes differ. Existing convergence coverage uses `Old Gallery`, which contains no escaped characters.

Required repair: preserve the decoded title through regeneration and add a boundary regression proving stable bytes across repeated preparation of a generator-produced escaped title.

### F3: A newly referenced gallery asset cannot be recorded after upload

Location: `.claude/skills/dev-lens-connector/scripts/restyle-publish-state.ts:85`.

Preparation permits an existing local asset referenced by the new presentation even when it is absent from the old `publish.json`. Rewrite derives its allowed set only from the old record, plus the font-note exception. It rejects that same referenced asset as drift and cannot add its hash.

Source and consequence: an operator supplies a new presentation with `logo_path: 'logo.png'` and places the replacement logo in the active round directory. Preparation validates the file, generates `src="./logo.png"`, and exits 0. The documented sequence then uploads that complete directory and verifies it, but rewrite exits 1 with `restyle-publish-state: refusing: logo.png`. Repeating the route reaches the same refusal. The remote restyle can therefore be complete while `publish.json` retains stale gallery hashes. This violates brief C3's new gallery-asset hash outcome and C4's completion after upload. The design explicitly permits new gallery assets provided reviewed bytes are preserved. Unrelated disk drift must still be refused.

Proof: start with a generator-produced recorded round, add `logo.png`, set the supported `logo_path` input, run preparation, then rewrite. Observed preparation exit 0 and the new image reference, followed by rewrite exit 1 naming `logo.png`. No upload was performed. Existing rewrite coverage retains only a logo already present in the original record.

Required repair: include the new index's validated gallery assets when deriving the allowed/current gallery set, preserve reviewed hashes, and cover a newly referenced asset through preparation and rewrite.

## Evidence

### E1: Reviewer boundary proofs

`check review-b-boundary-proofs-executed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-review-b-boundary-proofs-executed-1793049232577-1752607.log`

Read back with `akrogon log`. This command invokes the actual generator, preparation, served verifier and rewrite in temporary deliverable directories. Its exit 0 confirms all three defect observations, including the nested rewrite's expected exit 1. All proof directories were removed. The earlier `review-b-boundary-proofs` invocation forwarded no Python source and produced no observations, so it is not proof.

`check review-b-line-traces: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-review-b-line-traces-1793049259269-1778874.log`

Read back with `akrogon log`. Contains numbered defect locations, changed paths, clean worktree and trailer listing. Dependency-using proof followed the configured locked installation:

`check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-review-b-setup-1793049168202-1723384.log`

### E2: Existing current-head verification

Read the implementation report's retained logs with `akrogon log`:

- V1: `implementation/check-restyle-tests-1793049040771-1696512.log`: 8 pass, 0 fail, 57 assertions. Uses the planned `bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts` command.
- V2: `implementation/check-contracts-1793049041359-1696515.log`: `contracts: ok`, with recorded warnings.
- V3: `implementation/check-skill-shape-1793049040489-1696518.log`: failures=0, shape_findings=0, regressions=0, orphans=0.
- V4: `implementation/check-cheap-1793049081037-1707667.log`: the report's green `akrogon verify` evidence on the reviewed head, with base/head recorded in its schema-check output.

No source/test/helper/config changes follow those runs. The diff adds the planned test without filtering or disabling any planned command or runner configuration. No proof-command correction is recorded or needed to execute those commands. Existing green evidence was reused instead of rerunning the suite. It does not cover F1–F3's failing outcomes.

### E3: Contracts, consumers and scope

- C1: existing refusal proofs and inspected closure/hash checks cover missing publish state, newer incomplete rounds, reviewed dependency drift and missing reviewed HTML without deliverable writes.
- C2: published HTML comes from recorded `files[]` in order, independently of current selection. Reviewed bytes are checked before installation. F2 affects title preservation and stability.
- C3: other publish keys are spread through unchanged and session/latest-link are not written. F3 blocks recording newly referenced assets.
- C4: ordinary-title reruns pass existing coverage. Escaped-title reruns fail as F2 shows, and new-asset completion fails as F3 shows.
- C5: route, receiving manifest and all four same-phase checkpoint additions are present. The subroutine sequences font gate, existing upload, served verification and rewrite, reuses the recorded link and never dispatches `ensure-review-link`. F1 breaks its link check.

Opened the unchanged publish contract, `integrations/lens/README.md`, reference index and skills area entry. Checked the review-evidence exemption and dependency helper, selection hash handling, and pull/resolve/closure contracts. No additional gallery-hash dependency was found in those consumers. Documentation describes the new restyle behavior, but its claims that served links are verified and that the new gallery set can be recorded currently fail as above. No `AREA.md`, index pointer or lesson line changes occur in this diff.

## Test-Change trailers

Listed `origin/main..HEAD` for commits `812fd3893`, `1d6231618`, `6c244ebd7`, `19c2d7639`, `24e1ad224`. There are **no `Test-Change:` trailers**. The only matched test path is newly added `.claude/skills/dev-lens-connector/test/restyle.test.ts`. No old matched test, fixture, assertion or recorded output is changed or deleted, so no trailer/source correction is required under `src/test-files.ts`.

## Nits and operator actions

None. No live Lens operation or paid model launch was performed. Live upload/fetch remains the design's operator-run post-merge step and is not an access blocker for this review.

## Verdict

**fix** for F1–F3. Request `check.repair` for slot B.

## 2026-10-26 check.repair

Repair start: `24e1ad224166ad68efa9d65f2547a18b5214f2d2`. Final head: `38781d3a08414b1b75baccf28a1ad88c366ab5db`. Base remains `8b583fd3968caec37945e3bcc94358cf6dd328ef`.

Read both initial reviews. References below qualify finding IDs with their review slot to distinguish A-F1/A-F2 from B-F1/B-F2/B-F3.

### Repair dispositions

| Finding | Test commit | Fix commit | Result |
|---|---|---|---|
| B-F1 | `199f78dff` | `65c7c788f` | Corrected the literal `./` link pattern. A wrong destination now fails served verification. |
| B-F2 | `b5516a0b7` | `f443afcb4` | Reused `shared/html-entities.ts`'s single-pass decoder before passing the existing title to the generator. Encoded titles and complete outputs remain stable. |
| A-F2 | `add232da5` | `0bf365241` | Preparation scans for unexpected disk files before installation. Recorded files and assets referenced by the new index remain allowed. A stray editor backup now refuses without changing the deliverable. |
| B-F3 | `0de7f6188` | `38781d3a0` | Rewrite validates the current index's local references and records newly referenced gallery assets alongside recorded gallery-only assets. Reviewed entries remain unchanged and unrelated disk files remain refused. |

Each test was committed red before its separate product fix. Every test commit carries a `Test-Change:` trailer naming `.claude/skills/dev-lens-connector/test/restyle.test.ts` and its finding's real source/criterion. Four reproduction tests were added. No original test, assertion, fixture or expectation was changed or removed. The new title reproduction's setup was aligned with the record's published HTML order before the definitive red/green proof, without changing its expectation.

Added two dated implementation notes to `plan.md` for the already-required pre-upload drift refusal and new gallery-asset recording steps. No brief/design decision, external action or proof command changed. These repairs make the implementation satisfy the existing restyle documentation.

### A-F1 rejected with direct execution evidence

A's proposed same-process temp collision does not occur in this synchronous install sequence. Each `writeFileSync` is immediately followed by `renameSync`, removing the temporary pathname before the next call reuses it. A reproduction that writes both temporary files before renaming either does not exercise this code's ordering.

Ran the actual preparation CLI ten times with `font_delivery` present and a Bun preload freezing `Date.now()` at `1`. All ten runs completed and installed the correct `_font-delivery.json`, with no temporary install files left. The atomic-write helper and its call ordering are unchanged from the reviewed head. No product change or permanent test was added for this disproved finding.

`check repair-b-a1-sequential-proof-executed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-a1-sequential-proof-executed-1793049605998-2034988.log`

The earlier `repair-b-a1-sequential-proof` run stopped in diagnostic fixture setup before invoking preparation and is not proof. Its temporary directory was removed.

### Red/green evidence

All lines below were read back with `akrogon log`. Narrow reproduction runs used `bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts --test-name-pattern '<new regression name>'`. Filtering was limited to these before/after reproductions. The final planned proof ran the entire file.

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-f1-red-1793049469612-1941575.log
check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-f1-green-1793049497654-1953660.log
check repair-b-f2-red-recorded-order: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-f2-red-recorded-order-1793049550587-1968642.log
check repair-b-f2-green-recorded-order: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-f2-green-recorded-order-1793049550890-1969012.log
check repair-b-a2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-a2-red-1793049585284-2004154.log
check repair-b-a2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-a2-green-1793049604847-2033977.log
check repair-b-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-f3-red-1793049636160-2074352.log
check repair-b-f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-f3-green-1793049636953-2075613.log
```

The definitive title red run shows only title/H1 double escaping. Earlier title runs also exposed a mismatch between the new reproduction's generator input order and its recorded published order. Those superseded runs are not the final reproduction evidence.

### Final verification

- V5: The planned full `bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts` proof passes on the final head: 12 tests, 76 assertions, including all eight original tests written by A. This supplies the required passing planned proof not authored by B.
- V6: Both planned contract commands pass. Skill shape reports zero failures, shape findings, regressions and orphans. Contracts retain existing unrelated warnings.
- V7: `akrogon verify` passes on the committed final head and writes its green leaf receipt. No merge checks were run.

```text
check repair-b-restyle-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-restyle-tests-1793049657696-2102999.log
check repair-b-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-contracts-1793049658067-2102997.log
check repair-b-skill-shape: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-repair-b-skill-shape-1793049657173-2103001.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-cheap-1793049681538-2109139.log
verify leaf 38781d3a08414b1b75baccf28a1ad88c366ab5db: green
```

Final proof logs were read back with `akrogon log`. Every changed deterministic proof input was rerun after its latest change. No credentials, live Lens operation or paid model launch was needed. Temporary proof directories were removed.

### Remaining work

No pending Fix, handoff to A or operator action. A-N1 depends on a misplaced site-review session outside the normal restyle caller contract. A-N2 does not establish a further defect: an unrecorded font note can legitimately be preparation's output from an interrupted run, which must remain resumable. B holds no reusable Nit requiring a lesson entry.

Repairs complete. Request `merge` for slot B.

## 2026-10-26 merge: red attempt handed to A

Attempt: `aa8c7b68-36c8-4724-9388-6cd06a843cb2`. Wake: `red`. Rejected run: `cb5f7591-6e58-44d3-b8ce-29b7611b5629`.

Rebase target: `831ce1a570a56ac844e07291bb58f47f82dc0720`. Prior reviewed base/head: `8b583fd3968caec37945e3bcc94358cf6dd328ef` / `38781d3a08414b1b75baccf28a1ad88c366ab5db`. Applied/tested top: `8f95bbac64a42c30809962e94619e9d5b1faa56e`.

The worktree is clean and already at the command-applied top. B did not fetch, rebase, commit or push. Independently ran:

```text
git range-diff 8b583fd3968caec37945e3bcc94358cf6dd328ef..38781d3a08414b1b75baccf28a1ad88c366ab5db 831ce1a570a56ac844e07291bb58f47f82dc0720..8f95bbac64a42c30809962e94619e9d5b1faa56e
```

All 13 leaf commits compare equal. No changed patch or conflict resolution was introduced by the applied rebase.

`check merge-b-red-metadata: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-merge-b-red-metadata-1793050796065-2861218.log`

Read back with `akrogon log`.

### Merge-F1: New object-input identity is absent from the catalogue

The automatic merge command was `akrogon verify --attempt aa8c7b68-36c8-4724-9388-6cd06a843cb2`. Its recorded failing command, exactly as invoked, is `bun run framework:verify`, exit 1. The receipt identifies the rejected top above, setup exit 0, and this retained log:

`/home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-verify-1793050761520-2642470.log`

Read it through `akrogon log`, filtering the stream to inspect actual `(fail)` records and their surrounding diagnostics. The only failed Bun test is `.claude/hooks/tests/validate-handoff-schema.test.ts:1979`, `input-manifest-vocabulary > live manifests carry no unlisted type: object inputs`. The hook suite completes with 4572 pass and 1 fail. Its relevant diagnostic is:

```text
New type: object manifest inputs (retype to path or catalogue the debt):
dev-lens-connector/connectors/restyle:gallery_presentation
```

Real source: the new `connectors/restyle` receiving manifest declares the design-required inline `gallery_presentation` object. The hook test scans live skill/subroutine manifests and compares object inputs against `KNOWN_OBJECT_INPUT_DEFECTS` in that same test file. The existing publish object input is already accepted, but the new restyle identity is not catalogued. Consequence: the required merge verification rejects this leaf. This is caused directly by the leaf's manifest addition, so an unchanged retry or known-red/base proof is not applicable.

### Handed to A

Merge-F1 requires correcting the test's accepted-object catalogue for the design-required inline presentation contract, with the brief/design as its source. B cannot retype the input to `path` without changing the locked handoff contract. Updating `KNOWN_OBJECT_INPUT_DEFECTS` changes an existing test expectation, which the merge skill explicitly assigns to A: “B corrects no test expectation at merge.” No mechanical repair is available within B's permitted scope.

A's narrow reproducing command on the rejected head is:

```text
akrogon run-check --name merge-f1-reproduction -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live manifests carry no unlisted type: object inputs'
```

A must retain its rejected-head result, cite the locked inline-object requirement in the correction's `Test-Change:` trailer, rerun the same command green on the corrected head, and record both heads/results plus the rejected merge command/log in `implementation/report.md`. No test was changed during this merge pass. Earlier B-F1/B-F2/B-F3 and A-F2 repairs remain intact.

Verdict: merge blocked by Merge-F1. Route to `check.fix` for slot A under this attempt. No operator action or broadcast is needed because nothing merged.

## 2026-10-26 check.review after check.fix

Verdict: **ready**. Merge-F1 is resolved. No new Fix or Nit.

Base: `831ce1a570a56ac844e07291bb58f47f82dc0720`. Prior rebased/rejected head: `8f95bbac64a42c30809962e94619e9d5b1faa56e`. Reviewed head: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`.

Reviewed only `8f95bbac6..f7ff97cb6`: one added catalogue entry in `.claude/hooks/tests/validate-handoff-schema.test.ts`. HEAD's parent is the rejected top, so this check.fix introduced no branch refresh or conflict resolution requiring another range-diff.

The new entry names exactly `dev-lens-connector/connectors/restyle:gallery_presentation`, beside the accepted publish counterpart. It matches the locked presentation contract and the unchanged live restyle manifest. The checks for other unlisted inputs and stale catalogue entries remain intact. This corrects the accepted-input expectation for the real new route without weakening the rule generally. No documented behavior changed. No `AREA.md`, pointer, product script or earlier reproduction changed. B-F1/B-F2/B-F3 and A-F2 remain repaired, and the earlier rejection of A-F1 remains supported by the recorded proof.

### Verification

- E4: `implementation/report.md` records the rejected full command `bun run framework:verify`, exit 1, its failing test/manifest identity, rejected base/head and retained log. It also records the narrow reproducing command and arguments, its red rejected-head result, and the same command's green result on corrected head `f7ff97cb6` with base unchanged.
- E5: Read both reproduction logs with `akrogon log`. The rejected-head run contains the actual test name, the unlisted restyle identity and 1 fail. The corrected-head run contains that same test name, 1 pass, 0 fail and both unlisted/stale assertions exercised. Both runs use `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live manifests carry no unlisted type: object inputs'`. This is the required narrow reproduction, not a proof-command correction.
- E6: Read the current-head cheap-check log and verify receipt. Receipt `0d0cfd62-ddaa-41a1-aef5-98dfacc64c74` is green for `f7ff97cb6240716e63bf967c9acd2317ec7ad535`, setup 0, cheap exit 0. It follows the test change. No code or proof input changed afterward, so no rerun was needed for this review. Merge verification remains the merge phase's responsibility.

Retained logs:

```text
check merge-f1-reproduction: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-merge-f1-reproduction-1793050978696-2884356.log
check merge-f1-reproduction: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-merge-f1-reproduction-1793050988321-2884706.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-cheap-1793051010581-2884938.log
check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-recheck-b-repair-diff-1793051040688-2891104.log
check recheck-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/implementation/check-recheck-b-receipt-1793051064157-2891652.log
```

The repair-diff and receipt logs were also read back with `akrogon log`. Worktree is clean, no review commit was made, and no live operation was needed.

### Test-Change trailers

Listed all trailers in `origin/main..HEAD`:

- T1: `ed6bcdb24`, `test/restyle.test.ts`: B-F1, generator-produced wrong card destination, brief C5.
- T2: `3448a64f9`, `test/restyle.test.ts`: B-F2, escaped title drift, brief C4.
- T3: `8ef97c5a4`, `test/restyle.test.ts`: A-F2, editor backup/interrupted-write leftovers before upload, brief C4.
- T4: `533fc5739`, `test/restyle.test.ts`: B-F3, new supported `logo_path` cannot be recorded, brief C3/C4.
- T5: `f7ff97cb6`, `.claude/hooks/tests/validate-handoff-schema.test.ts`: locked inline presentation requirement and publish counterpart, brief/design, catalogue correction for Merge-F1.

T1–T4 replay the already-accepted reproduction sources. T5 cites the real contract that contradicts the previous catalogue. Its final trailer identifies the exact matched path required by `src/test-files.ts`. The report accurately calls this a test-expectation correction, and the diff changes only that catalogue entry. All five trailers have adequate sources.

No pending findings, operator actions or reusable Nits. Request `merge` with verdict `ready`.
