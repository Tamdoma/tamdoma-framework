# Review B: dilutor-cadence-admission

Date: 2026-10-29. Phase: initial check.review. Verdict: **fix**.

Base: `841baa1b55ae34b8ac7e062c662ea864af64906c`.
Reviewed head: `22ab9453664e3340f5a572c02216e54c9772f4d0`.
Worktree was clean before and after review. No code changed or commits made.
The peer's review was not read.

## Fixes

### F1 — Site-wide duplicate checks contradict free reuse within a site

Location: `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:302-320`.

Realistic source: the producer follows the new `kit/quickref.md:26` instruction
that its existing `dilutor_urls` remain valid on any page at any count, and
proposes two distinct new articles using the site's existing citation URLs.
Multiple articles are a normal supported input: the regenerated fixture's
configured new-article range is `[4, 8]`.

Trace: `fitUrls` is allocated outside the article loop. The second article
therefore fails `PROPOSAL_INVALID` at line 307 before the shared admission
function can allow carrier reuse. The analogous `candidateUrls` set is outside
the refresh-idea loop, so it also forbids reusing a candidate across different
refresh ideas on the same site.

Consequence today: a proposal following the new producer instructions is
refused even though it adds no site to either URL's carrier set. This violates
design K1's reuse on any page at any count and the brief's carrier-reuse outcome.
The existing reuse test exercises only one article and misses this conflict.

Concrete proof: regenerated the existing fixture, wrote site-1's dilutors file
with `FIT_URLS`, and duplicated its new article with a distinct idea ID, title
and slug while retaining the same fit URLs. The real engine with `--apply`
returned:

```text
PROPOSAL_INVALID: site-1: site-1-new-2: duplicate dilutor_fit https://weather.gov/example
```

`check review-B-carrier-reuse: 1 implementation/check-review-B-carrier-reuse-1793304806272-908749.log`.
Read back with `akrogon log`. The temporary diagnostic and its fixture were
removed. This is a newly required reuse outcome at the modified validation
boundary, not an unrelated baseline failure.

Repair the duplicate scope so distinct ideas can reuse a URL on the same site,
while retaining rejection of duplicates inside one idea. Add the regression
at the existing engine boundary and show red before, green after.

### F2 — Criterion 3's passing proposal does not refresh a listed target for that site

Location: `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts:813-834`.

Criterion: brief done-criterion 3 requires a proposal refreshing a listed
non-keeper target with admissible candidates to pass validation.

The test asserts that **site-5** lists `OVER_CAP_URL`, then submits the refresh
for **site-1**, a keeper whose target list is empty. Site-5 remains a halted,
typed-empty site. Thus the green run proves a keeper's ordinary refresh, not
the required context-to-proposal outcome for the non-keeper site. No other
case covers that outcome.

Consequence today: the report marks criterion 3 proven without exercising its
required passing scenario. This is a material verification gap under the
named done-criterion, rather than an extra coverage request.

Use the existing fixture, `runContext`, `mutateSite` and `runEngine` helpers to
make an eligible proposal site the non-keeper, consume that same site's listed
target, and assert its committed refresh. No new proof machinery is needed.
The report's claim that deployed carriers are always keepers is also false:
only the first three carriers keep, even when more than three are deployed.
Correct that explanation with the criterion's evidence.

Trace: `check review-B-final-trace: 0 implementation/check-review-B-final-trace-1793304842990-923212.log`,
read back with `akrogon log`.

### F3 — Producer instructions forbid valid URLs absent from the tally

Location: `.claude/skills/write-satellite-publish-cadence/subroutines/phases/per-site.md:19`.

Realistic source: the producer loads the real proposal context and chooses a
citation URL that no site currently carries. The new instruction says every
URL outside the site's own set **must have a positive count** in
`dilutor_url_remaining_admissions`, or the engine refuses it.

Trace: `dilutorCapContext` emits remaining counts only for keys already in the
projected tally (`proposal-inputs.ts:401-402`). An unused citation has no entry.
The committed criterion-3 case explicitly checks that the unused
`https://weather.gov/example` key is absent. The engine's shared
`maySiteTakeUrl` instead returns true for an absent key
(`dilutor-contract.ts:117-120`), correctly allowing its first three admissions.

Consequence today: following the producer instructions excludes unused
citations with all three slots available. When existing URLs are at cap, this
can leave the producer with no instructed replacement despite a valid unused
pool. The writer and checker disagree on the admission rule, contrary to K1,
K6 and the standing shared-rule requirement.

Align the instruction with the existing sparse-map contract: an absent URL
has three remaining admissions. Keep the within-run reservation rule in view
when several proposal sites choose the same URL.

Trace: `check review-B-producer-contract: 0 implementation/check-review-B-producer-contract-1793304899128-943157.log`,
read back with `akrogon log`, plus the current criterion-3 context assertions
in the green `cap-criteria` log.

## Verification and scope

Reviewed the brief, design, plan, implementation report, complete 11-file diff,
shared tally/keeper functions, deployed-set helper and engine call order.
The open-cycle gate precedes admission validation. Admissions reserve in ledger
run order before later sites. Refusal precedes the ledger write.

Read the reference index, skills area entry, existing cadence contract in the
workspace README, runbook Publish Cadence section, and producer context-loading
instructions. The changed producer rule has the concrete conflicts F1 and F3.
No `AREA.md`, index, runner configuration or lesson file changed in the diff.

Existing evidence was reused because the reviewed head is unchanged:

- `check cap-criteria: 0 implementation/check-cap-criteria-1793304626409-748342.log`:
  34 pass, including all seven added cases. Read back with `akrogon log`.
  Running the entire planned test file includes the planned selected cases.
- `check cap-break: 1 implementation/check-cap-break-1793304509731-737391.log`:
  removing admission checks makes the fourth-site fit, fourth-site candidate
  and same-run reservation cases fail. Read back with `akrogon log`.
- `check real-inputs: 0 implementation/check-real-inputs-1793304486740-734009.log`:
  corrected replay completes through `real-inputs: ok`. Read back with
  `akrogon log`. The correction is within plan D7's synthetic proposal data.
- Report records green `akrogon verify` on the reviewed head. Its
  `implementation/check-cheap-1793304646905-751110.log` was read with
  `akrogon log` and identifies the same base/head. Configured `checks` contain
  `cheap`; cadence replay is separately required by the plan and has its kept
  runs. No planned test or runner was skipped, filtered out by a change, or
  disabled in this diff.

The report's current full-file criterion run follows the final test correction.
No proof-command correction needs an equivalence exception. The passing
criterion-3 test remains insufficient for the reason in F2.

Review traces:
`check review-B-state: 0 implementation/check-review-B-state-1793304703269-830132.log`;
`check review-B-diff: 0 implementation/check-review-B-diff-1793304709739-838485.log`;
`check review-B-source-trace: 0 implementation/check-review-B-source-trace-1793304782827-901586.log`.
All were read back using `akrogon log`. Log paths above are relative to this
leaf folder. No external calls, credentials or grants were needed.

## Test-Change trailers

All four trailers in `841baa1b55ae34b8ac7e062c662ea864af64906c..HEAD`
are listed below. Both paths match `src/test-files.ts`'s `test` segment rule.

| Commit | Path | Trailer source and reason | Judgment |
| --- | --- | --- | --- |
| `e96a1af8c4` | `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` | Brief criteria 1-4, adds cap boundary cases, no old expectation changed | Additions are in scope. F2 identifies an insufficient case. |
| `e96a1af8c4` | `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` | Measured network-plan output, reuse own fit URLs and choose under-cap candidates | Matches plan D7 and the recorded site-4 refusal. |
| `22ab945366` | `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` | Correct keeper expectation to site-5 because deployed site-1/site-2 then config-order site-4 keep | Agrees with the shared keeper function. The remaining proposal-site mismatch is F2. |
| `22ab945366` | `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` | Reserve earlier proposal sites' candidates after the first corrected run refused site-4, design K6 | Matches the shared same-run admission contract and the green replay. |

## Operator actions

None.

## Nits

None retained.

## Disposition

Request `check.repair` with verdict `fix`. F1 is a product repair. F2 needs a
criterion-case correction using existing helpers, which the repair split hands
to A. F3 is a producer-instruction correction within the existing contract.

## 2026-10-29 check.repair B

Read both initial reviews. Review A has no Fixes. Review B has F1-F3.
Starting head: `22ab9453664e3340f5a572c02216e54c9772f4d0`.
Repaired head: `746496a145bb9b6359161994b6786f62b4d05b8e`.
Base remains `841baa1b55ae34b8ac7e062c662ea864af64906c`.

### F1 repaired

- Reproduction commit `1bf9347f66f6935209101cf54a4a0546355c7117`
  adds one engine-boundary test with two articles and two refresh ideas reusing
  the site's saved URLs. Its `Test-Change` trailer cites the actual producer
  instruction and design K1. Existing test expectations are unchanged.
- Fix commit `550553a3e5e7ca0b1be6c2fc27316fcff91f6ebd` moves the two
  duplicate sets inside their respective idea loops. Duplicates within an idea
  still fail. A search of the cadence skill found only these two sets and the
  one `validateSiteEntry` caller. No second guard needs changing.
- The planned shared admission check already handles repeated site/URL pairs.
  No new admission branch or fallback was added. The required duplicate-scope
  step missing from the original plan is recorded in one dated implementation
  note, citing the brief's carrier-reuse guarantee and K1.
- Before the fix, the new test fails on the original product head with
  `PROPOSAL_INVALID: site-1: site-1-new-2: duplicate dilutor_fit https://weather.gov/example`.
  After the fix, the same command passes, including both refresh ideas.

```text
check repair-B-reuse-red: 1 implementation/check-repair-B-reuse-red-1793305022887-1012154.log
check repair-B-reuse-green: 0 implementation/check-repair-B-reuse-green-1793305032059-1012910.log
```

Both commands: `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts -t 'carried URLs can be reused across new articles and refresh ideas on one site'`.
Both logs read back with `akrogon log`.

### F3 repaired

Commit `746496a145bb9b6359161994b6786f62b4d05b8e` corrects only the
producer's per-site admission paragraph. Before: a URL outside the carried set
"must have a positive count" in the map. After: an absent URL has 3 remaining
admissions. The paragraph also states context-site order and consumes one slot
per newly admitted site/URL pair, including every candidate, with further
reuse on that site free. This agrees with the existing sparse tally and
`maySiteTakeUrl`; no context shape or locked decision changes.

Before/after diff:
`check repair-B-instructions: 0 implementation/check-repair-B-instructions-1793305050078-1013605.log`,
read back with `akrogon log`. This also resolves review A's N1 wording concern.
No prose-wording test was added.

### Current verification

All changed-input proofs were rerun on committed head `746496a145`:

| Proof command | Result | Kept log |
| --- | --- | --- |
| `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` | `check repair-B-cap-criteria: 0`, 35 pass | `implementation/check-repair-B-cap-criteria-1793305070190-1014097.log` |
| `bun ./.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` | `check repair-B-real-inputs: 0`, real-inputs ok | `implementation/check-repair-B-real-inputs-1793305063626-1014098.log` |
| `bun ./.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` | `check repair-B-run-fixture: 0`, smoke ok | `implementation/check-repair-B-run-fixture-1793305067759-1014099.log` |
| `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts` | `check repair-B-chain-replay: 0`, 2 pass | `implementation/check-repair-B-chain-replay-1793305060513-1014100.log` |

Each log was read back with `akrogon log`. The planned criterion tests and
replays authored before B's repair pass, including carrier reuse and
fourth-site refusal, pass on the repaired head. The full criterion file's
green result does not resolve F2's missing scenario.

`akrogon verify` completed with exit 0:
`verify leaf 746496a145bb9b6359161994b6786f62b4d05b8e: green`
(run `cde1c453-47b7-4cac-b30d-23487f76b521`). No merge checks ran.
The shared-file consumers' earlier green proof remains applicable because
neither shared file nor its inputs changed in this repair.

`check repair-B-final-state: 0 implementation/check-repair-B-final-state-1793305081607-1026265.log`
records the three commits, complete repair diff, clean worktree and passing
`git diff --check`. No temporary helpers or fixtures were left behind.
No operator actions or new retained Nits.

### Handed to A

- **F2:** criterion 3 lacks the case where an eligible non-keeper proposal site
  refreshes its own listed over-cap target. Exception: correction of an
  existing criterion test and its expectation, using the existing
  `buildFixture`, `runContext`, `mutateSite` and `runEngine` helpers. Correct
  that case, prove the committed refresh for the same site whose context
  lists the target, and update the report's criterion claim and incorrect
  assertion that deployed carriers are always keepers. No proof machinery
  or wider live action is needed.

Disposition: request `check.fix` for the one A-owned correction. F1 and F3 are
repaired and verified.

## 2026-10-29 check.review after check.fix

Verdict: **ready**.

Prior reviewed base/head:
`841baa1b55ae34b8ac7e062c662ea864af64906c` /
`22ab9453664e3340f5a572c02216e54c9772f4d0`.
Prior B repair head: `746496a145bb9b6359161994b6786f62b4d05b8e`.
Handed-off base/head:
`ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f` /
`fae70d50330a1283f7eaa174c95e167a61611329`.

Computed both range comparisons independently:

```text
git range-diff 841baa1b55ae34b8ac7e062c662ea864af64906c..746496a145bb9b6359161994b6786f62b4d05b8e ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f..fae70d50330a1283f7eaa174c95e167a61611329
git range-diff 841baa1b55ae34b8ac7e062c662ea864af64906c..22ab9453664e3340f5a572c02216e54c9772f4d0 ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f..fae70d50330a1283f7eaa174c95e167a61611329
```

All five existing commits replay unchanged. The only addition after B's
repair is A's F2 test correction `fae70d5033`. Reviewed the four repair commits
after the rebased original implementation `dc84fdd835`, without reviewing
main's commits as repair. Worktree clean, `git diff --check` passes.

### Earlier findings

- **F1 resolved:** rebased reproduction `17f973c242` and product fix
  `8f2e1a724c` preserve the reviewed per-idea duplicate sets. The current
  35-test run passes the two-article/two-refresh regression and the original
  carrier-reuse, fourth-site refusal and run-order cases.
- **F2 resolved:** site-9 is now both the eligible non-keeper whose context
  lists `OVER_CAP_URL` and the site proposing its replacement. The engine
  validates the under-cap candidate and `--apply` writes site-9's target into
  `drip_history.suggestions.dilutor_replace_urls`. The fixture starts with
  `drip_history: null`, so the assertion observes this invocation's commit.
  A handed-off site records history through the real ledger update path.
  This satisfies the brief's validation outcome. The report now describes
  that path and correctly limits keepers to three carriers.
- **F3 resolved:** rebased instruction correction `ee4a6afc02` still states
  that an absent map entry has three admissions, reserves each newly used
  site/URL pair in context order and permits further reuse on that site.

The changed producer documentation was re-read. No new documented behavior,
AREA/index pointer or lesson change was introduced by A's test correction.
No new Fixes, retained Nits, operator actions or outstanding handoffs remain.

### Proof and trailer judgment

Read the saved logs with `akrogon log`:

| Evidence | Result | Log relative to leaf |
| --- | --- | --- |
| Deliberate removal of the context target field | `check fix2-red: 1`, both criterion-3 cases fail, including the corrected site-9 case | `implementation/check-fix2-red-1793305263427-1034168.log` |
| Planned boundary-test command, entire file | `check fix2-green: 0`, 35 pass after the final test edit | `implementation/check-fix2-green-1793305276300-1034384.log` |
| Planned real-input replay | `check fix2-real-inputs: 0`, real-inputs ok | `implementation/check-fix2-real-inputs-1793305296883-1037844.log` |
| Fixture smoke | `check fix2-run-fixture: 0` | `implementation/check-fix2-run-fixture-1793305304487-1038356.log` |
| Recorded chain | `check fix2-chain: 0`, 2 pass | `implementation/check-fix2-chain-1793305305028-1040837.log` |
| Configured cheap check through reported green `akrogon verify` | Pass, log identifies current base `ab2010ba3c` and head `fae70d5033` | `implementation/check-cheap-1793305324171-1041100.log` |

The green boundary run includes the final site-9 case and follows its red
deliberate break. No runner, planned case, helper or fixture was disabled or
filtered out by the repair. No proof-command correction or known-red
exception is needed. Existing current-head evidence was sufficient, so the
checks were not rerun during this re-check.

The four original `Test-Change` trailers remain unchanged under rebase
(`e96a1af8c4` → `df6811c659`, `22ab945366` → `dc84fdd835`), with their earlier
source judgments retained. The two repair trailers are:

- `17f973c242`, `proposal-boundary.test.ts`: producer free reuse on any page
  at any count, design K1 and B F1. Valid source for the added reproduction.
- `fae70d5033`, `proposal-boundary.test.ts`: brief done-criterion 3 and B F2,
  the listing site must also propose the refresh. Valid source for replacing
  the keeper-site assertion with the non-keeper's committed history.

Both refer to `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts`,
which matches the previously checked test-file path rule.

Re-check traces, all read back with `akrogon log`:
`check recheck-B-state: 0 implementation/check-recheck-B-state-1793305367337-1062670.log`;
`check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1793305374303-1062926.log`;
`check recheck-B-contract-trace: 0 implementation/check-recheck-B-contract-trace-1793305403799-1064659.log`.

Disposition: request `merge` with verdict `ready`.
