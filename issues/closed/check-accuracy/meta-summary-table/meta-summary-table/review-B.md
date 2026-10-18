# Review B: meta-summary-table

Date: 2026-10-17
Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`
Reviewed head: `0c677603588f4c776d45125729f6968fe1c08614`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed the full three-file diff against brief criteria 1–5, design exclusions, plan D1–D6, and the implementation report. Debate is off, so no positions-B.md or rebuttal-B.md is expected.

The scanner preserves escaped pipes within cells. Both summary and detail route lookups use the same backtick normalization. Detail commits require an existing summary record, so neither an orphan detail nor a retained detail for a deleted summary row creates membership. Existing summary title/description precedence and keyword enrichment remain intact.

## Contract and consumers

Read `meta-slice.md`, the producer's `test-audit-technical-seo/kit/planning-meta-mapping-template.md`, the recorded local mapping, and `test-verify/subroutines/verify/meta-content-coverage.md`. The changed contract sentence correctly describes summary-owned membership, escaped pipes, and route normalization. Followed `docs/reference-index.md` to `.claude/skills/AREA.md`. No AREA.md or index pointer changes are in the diff.

Confirmed all three importers: `meta-plan-summary.js`, `meta-content-coverage.test.ts`, and `test-meta-content-coverage-cases.ts`. The CLI uses the parser directly. The coverage runner uses normalized keys and constructs summary-backed mappings. None requires detail-only membership. Record display values staying as-written follows D5.

## Verification evidence

Read the kept logs through `akrogon log`. Existing evidence is current for this head: the test-first commit precedes the product commit, and the product commit changes neither tests nor their fixture/helper inputs. No planned test or runner was skipped, filtered out of the final focused run, disabled, or changed after its green proof. No additional full check run was needed.

- `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-review-b-diff-1792269482741-3917885.log` records the clean worktree, reviewed head, full diff, and commit trailers.
- `check impl-meta-content-coverage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-impl-meta-content-coverage-1792269405370-3870498.log` records `bun test ./.claude/skills/test-verify/test/meta-content-coverage.test.ts`: 8 pass, 0 fail, 65 assertions. This runs every planned criterion proof together, including all three producer recordings through the real CLI.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-cheap-1792269441244-3873697.log` is the required check run by `akrogon verify` on the reviewed head, recorded green in the implementation report. Read its output, including successful typechecks and completed test commands. Existing warning diagnostics do not fail the command.

Confirmed red-before-fix evidence for C1, C3, C4, and C5 in these kept logs, followed by the current focused green run above:

- `check c1-escaped-pipes: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-c1-escaped-pipes-1792269346289-3838613.log`: title truncated to `Drain Cleaning \\`.
- `check c3-unlisted-detail: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-c3-unlisted-detail-1792269346628-3838903.log`: orphan produced 5 records instead of 4.
- `check c4-backticked: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-c4-backticked-1792269346766-3839092.log`: quoted route produced 5 records instead of 4.
- `check c5-row-removed: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-c5-row-removed-1792269346890-3839285.log`: retained detail produced 4 records instead of 3.

C2 is the real producer good case. The four variations are explicitly labelled synthetic, as required by the design. Their red results demonstrate that the tests detect the planted defects.

## Test-Change trailers

Applied `src/test-files.ts`'s changed-file rule. The only changed old test file is `.claude/skills/test-verify/test/meta-content-coverage.test.ts`.

Commit `23b290e2dfd75e1d7b11984db192fc9e10684203` carries:

> Test-Change: .claude/skills/test-verify/test/meta-content-coverage.test.ts brief criteria 1-5 (#243): summary table owns page membership, detail blocks only enrich, escaped pipes stay literal, backticked routes normalize; four red synthetic cases plus the recorded-fixture green case through meta-plan-summary.js.

Accepted against brief criteria 1–5 and the recorded producer mappings. The diff adds tests and a readFileSync import without changing or deleting existing expectations. The product commit changes no test file and needs no trailer.

## Merge verification: 2026-10-18

Attempt `59e6ec1c-6641-4af1-b531-f547ab676e7d`, built on `a050863d7548f06f3ac6194746bcd636867d5428`, tested top `0091b9c0b8cd34365ae5205583fd8f2ca3fb837b`. The command applied the holder plus 14 members. Confirmed HEAD equals the assigned top and the worktree is clean. No fetch, rebase, code edit, or commit was performed by this seat.

`akrogon verify --attempt 59e6ec1c-6641-4af1-b531-f547ab676e7d` exited 0 and reported `verify merge 0091b9c0b8cd34365ae5205583fd8f2ca3fb837b: green`. Required merge check: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-verify-1792277588720-48549.log`. Read the retained log with `akrogon log`; the full framework check completed, including the meta-mapping tests. The cheap check is covered by the configured merge check. No advisory checks are configured.

Gathered the briefs for all stacked leaves and read their completion-owner indexes: check-accuracy, satellite-plan-fit, test-paths-with-spaces, and emdash-fleet-unattended. No live proof mutation or credential was required by this merge pass.

### Merge gate blocked by unrelated lifecycle metadata

The required gate command `akrogon phase meta-summary-table merged --slot B --check --attempt 59e6ec1c-6641-4af1-b531-f547ab676e7d` exited 1 with:

```text
ZodError: Unrecognized keys: "reported", "notes"
```

Located both rejected top-level keys in `/home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/shown-prop-coverage/shown-prop-coverage/state.yaml`, lines 30–31. The installed `src/phase.ts` calls `findLeaf` and `allLeaves(repo)` before checking the batch, and `src/state.ts` uses a strict state schema. Thus unrelated malformed leaf metadata prevents this stack's merge gate from running. This is a lifecycle-data failure, not a red framework check or a defect in the tested stack.

No push, phase movement, state edit, or broadcast occurred. The holder remains in merge with the same applied batch. The shown-prop-coverage lifecycle owner must preserve its report/notes in an appropriate artifact and restore that state.yaml to the supported schema. Then resume this same merge attempt, reuse the current green receipt if still valid, rerun `merged --check`, and complete the normal merged/broadcast sequence. No changes were made to another leaf's metadata.

## Resumed merge gate: 2026-10-18

Same attempt `59e6ec1c-6641-4af1-b531-f547ab676e7d`, unchanged clean HEAD `0091b9c0b8cd34365ae5205583fd8f2ca3fb837b`. Existing full verification remains green for that head. The unrelated metadata schema failure no longer occurs.

`akrogon phase meta-summary-table merged --slot B --check --attempt 59e6ec1c-6641-4af1-b531-f547ab676e7d` now refuses with `Changed test files need a citation` from `requireFrozenCitations`, listing these paths:

```text
.claude/hooks/tests/extract-template-family-spine.test.ts
.claude/hooks/tests/fixtures/composition-spine/extract-script/drain-cleaning.json
.claude/hooks/tests/fixtures/composition-spine/extract-script/plumbing.json
.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-custom-prop-stale-inactive/variant-x.html
.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-generic-only/variant-x.html
.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-nested-fallback/variant-x.html
.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-undeclared-fallback/variant-x.html
.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-undeclared-no-fallback/variant-x.html
.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json
.claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/compositions/service.json
.claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/expected/src/data/services/plumbing.json
.claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/fixture.json
.claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/writer/service-pages/plumbing.md
```

Applied-stack rule requires `check.fix` on a citation refusal; no commits may be added to a top carrying members. The framework check did not fail. No push or broadcast occurred.

Separate coordination observation: `check merge-resume-state: 128 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-merge-resume-state-1792277644133-693309.log` records the clean worktree and unchanged HEAD/tracking ref, followed by a read-only `git ls-remote origin refs/heads/main` failing with `fatal: could not read Username for 'https://github.com': No such device or address`. Read that log back with `akrogon log`. This seat used the current shell's Git identity and credential setup. No credential value was read. Remote ancestry was not verified by this probe, and authenticated access must be available before a later push.

## Memberless merge: 2026-10-18

Attempt `81ce59e4-e97c-487e-946d-88d1fffb15bc`, built on `a050863d7548f06f3ac6194746bcd636867d5428`, top `77cde526ff779a551712919dad054e7494c6cece`, no members. Confirmed clean worktree and the three-file leaf diff. `check merge-alone-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-merge-alone-state-1792277888863-723763.log`.

Both rebased commits are patch-identical to the originally reviewed test and product commits, confirmed by `git range-diff`: `check merge-reviewed-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-merge-reviewed-range-1792278062044-878142.log`.

The earlier bare-shell Git credential failure does not apply to akrogon's Git calls: its shell adapter restores the session bus for Git credentials. An authenticated read through that adapter confirmed remote main still equals the attempt base: `check merge-remote-access: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-merge-remote-access-1792277985167-805043.log`. No credential values were read or printed.

`akrogon verify --attempt 81ce59e4-e97c-487e-946d-88d1fffb15bc` exited 0: `verify merge 77cde526ff779a551712919dad054e7494c6cece: green`. Required full check: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/implementation/check-verify-1792278634547-723844.log`. Read each cited log with `akrogon log`, including the passing recorded producer case and all four synthetic parser cases in the full verification output. No advisory checks are configured. No code edits, rebase, or commits were needed for this applied top.

Final command `akrogon phase meta-summary-table merged --slot B --attempt 81ce59e4-e97c-487e-946d-88d1fffb15bc` exited 0 and printed `moved merged` and `deployed a050863d7548..77cde526ff77`. The tested head was pushed and the leaf moved to merged.

Post-merge completion processing printed schema errors for unsupported `reported` and `notes` keys in the unrelated shown-prop-coverage state. It also reported that error against this leaf and the registered repository. No `issue complete` or `epic complete` line was printed, so no broadcast was triggered. Push and leaf phase movement succeeded, while completion processing remains unresolved. No unrelated metadata was edited.
