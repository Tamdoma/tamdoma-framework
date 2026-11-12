# Rule fate: blind notes from B

2026-11-11. My position, without reading A's notes or map.
Recommendations are for the operator. No blocking change is decided here.

Paths: V = `.claude/skills/_shared/libraries/humanizer-validator/`,
C = `.claude/skills/_shared/libraries/humanizer-contract/`,
K = `.claude/skills/cast-draft-changelog/`,
B = `.claude/skills/test-audit-backlink-portfolio/`,
H = `.claude/hooks/tests/fixtures/backlink-audit-spine/`.

## Q1. What happens to the em-dash blocking rule?

### Pick

D1, maintained: recommend **1a, retire it**, subject to the operator's decision.
The code counts the wrong thing, but a correct punctuation count still cannot
show a concrete defect in the report. The current rule has not earned a block.
Existing audit advisory review and operator approval still judge readability.
No remaining automatic changelog check catches excessive em-dash use. Accept
that loss because punctuation frequency alone is not a demonstrated defect.
Keep claim-source, link, assistant-leakage and the other eight checks unchanged.

After 1a, changelogs can be written despite em-dash density. Audit agents receive
a contract without that refusal. The work deletes the whole em-dash enforcement
path, including the separate Python detector. It adds no replacement style gate.
The costs are cross-file retirement work and fresh evidence for changed model
inputs. Calling this merely a free adapter deletion understates its scope.
[K scripts/run-dry-run.ts: runDryRun; scripts/humanizer-wrapper.ts: runHumanizer;
B anti-ai-smell.md: Pass 2 Review Instructions; map-B F11, F24-F25, F35-F37]

### Other options

- **1b:** Reject as the preferred outcome. The operator keeps the punctuation
  refusal and receives a correctly enforced cap, but must accept a rule-specific
  counting branch. It adds meaningful threshold fixtures and preserves the other
  six density rules' current defects. It can block previously accepted copy and
  leaves independent audit implementations unresolved. It is smaller than 1c,
  but repairs precision before establishing that the rule deserves authority.
- **1c:** Reject. The operator strengthens seven blocks in one change. It fixes
  repeated-pattern undercounts but also increases nested-pattern and delimiter
  overcounts. My earlier local corpus probe found 35 new formatting failures,
  including genuine label-detail pairs and Pros/Cons labels. Those were saved
  copy verdicts, not 35 newly failing workflow tests. This option expands the
  rule-fate decision and repair surface well beyond em dashes.
- **1d:** Reject as first choice. It adds no implementation and avoids immediate
  recording work, but leaves a known defective block on the only mechanical
  production caller. It keeps #595 open and transfers the decision to a broader
  queue. If the operator declines retirement and any needed fresh proof now,
  this is an honest deferment, not a completed repair.

Sources: V scripts/lib/rule-runner.ts: matchesForParagraph, runPatternRule;
K scripts/humanizer-wrapper.ts: runHumanizer; map-B F20, F35-F37.

### Evidence

F48. Tier 1, local source inspection, 2026-11-11.
This is the retirement inventory. Each row states delete, edit or retain.
Directories listed for deletion include all files beneath them.

| Holder | Action under 1a | Reason and source/function |
|---|---|---|
| H1. V kit/rules/em-dash.yaml | Delete | Executable rule adapter. loadRules reads every YAML adapter. |
| H2. V INDEX.md, Rules | Edit | Remove em-dash row. No new rule table. |
| H3. V kit/fixtures/known-pass/em-dash/ and known-fail/em-dash/ | Delete both directories | Four files total, sample.md and expected.json in each. verify-validator-fixtures.ts runFixture otherwise expects the retired failure. |
| H4. V scripts/verify-rule-consistency.ts | Edit | Remove em-dash from blockingRuleIds. Retarget checkDriftFixture's hardcoded em-dash filename/id to a surviving rule. Keep consistency for surviving rules. |
| H5. V kit/fixtures/drift/index-vs-rule/INDEX.md | Edit | Its test rule becomes a surviving id, such as hedging. expected-error.json can remain unchanged. |
| H6. V kit/fixtures/drift/adapter-vs-rule/em-dash.yaml | Delete this filename and add the retargeted hedging.yaml | Keep its deliberately wrong numeric cap and valid source for hedging. Expected mismatch remains per_thousand_words. |
| H7. V kit/fixtures/drift/adapter-bad-contract-source/em-dash.yaml | Delete this filename and add the retargeted hedging.yaml | Keep the bad contract_source proof for a surviving rule. expected-error.json can remain unchanged. |
| H8. V scripts/collect-all.test.ts | Edit | Its consistency case corrupts em-dash and hedging. Use two different surviving rules instead. Its seeded-mismatch expected id also names em-dash and should be retargeted. Keep the two independent failure-collection proofs. |
| H9. C rules/em-dash.md | Delete | Removes the numeric contract, failure instruction and exception reference. |
| H10. C INDEX.md, Rules | Edit | Remove both Markdown table row and YAML rule entry. The YAML index is a model-facing runtime input to audit validation. |
| H11. C exceptions.md | Delete | Its sole section is compound-date-range, tied only to the retired em-dash budget. Source search found no other live reference. |
| H12. C SKILL.md | Edit | Remove em-dash-overuse from description, section 14 and its Before/After example, and the em-dash-removal claim in Full Example's Changes made. Keep voice calibration about matching a user's punctuation. Other examples may contain dashes without teaching a dash ban. |
| H13. C rules/formatting-tells.md, Threshold derivation | Edit | Remove dead proxy-fixture references to audit cases 02 and 03. Do not silently recalibrate or retire formatting here. Its remaining cited banned-word proxy remains. |
| H14. K scripts/humanizer-wrapper.ts, humanizerRules | Edit | Remove em-dash id from its explicit CLI selection. Keep runHumanizer, quiet behavior, both halt codes and eight other rules. |
| H15. B subroutines/validation/anti-ai-smell.md | Edit | Remove em-dash from Pass 1 Contract's rule table. Delete the two obsolete rule-inventory bullets in Implementation Notes rather than falsifying their historical counts. The procedure already loads pass-1 entries from C INDEX. Do not remove advisory notes or result/hash binding. |
| H16. B scripts/verify-validation-fixtures.py | Edit | load_humanizer_rules.required hardcodes em-dash. anti_failures separately counts both '--' and U+2014 per line. Remove both the required id and the whole dash-specific loop. Deleting only the YAML adapter does not retire this detector. |
| H17. B kit/fixtures/validation/anti-ai-smell/02-team-em-dash-density/ and 03-client-em-dash-density/ | Delete both directories | Ten files total: INDEX.md, expected.json, input.json, report-team.md, report-client.md in each. Their expected failures are exclusively em-dash, using ASCII '--'. |
| H18. B kit/fixtures/validation/INDEX.md | Edit | Remove both retired case rows. verify_case compares each remaining directory's expected verdict with this index. |
| H19. Committed recordings listed in F50 | Retain as historical evidence or replace through an actual approved capture | Do not hand-edit transcripts, recorded verdicts or provenance to impersonate a new session. They become stale for current model-input claims. |
| H20. C caveat.md and INDEX.md, Cumulative-signals caveat | Retain | 'Em dashes alone are not proof of AI' does not instruct counting or refusal and remains true. Keeping both preserves the existing verbatim caveat pair. |
| H21. C bibliography.md, sean-goedecke-em-dashes, plagiarism-today-em-dashes, ringer-em-dashes | Retain | These are bibliographic provenance, not rule instructions or executable detectors. No need to erase source history. |
| H22. V runner/core/CLI/fixture verifier/types, K SKILL/post-render/runner/atomic-write and K tests | Retain | No em-dash-specific code there besides the selection already listed. K HUMANIZER_FAIL uses 'As an AI language model', so keep its other-rule refusal proof. |
| H23. B check-analysis-completion.ts and verify-analysis-completion.ts, blueprint and whole-skill-analysis procedure | Retain | They bind generic pass-1 results, notes and reports, not a nine-id or em-dash list. Their recorded-input evidence limits are in F51-F52. |
| H24. package.json validator/audit/changelog verification entries | Retain | The surviving rules and generic completion checks still use them. |
| H25. .claude/hooks/tests/scratch-writer-isolation.test.ts, writer cases | Retain | Tests CLI/wrapper scratch placement and cleanup, not an em-dash predicate. |
| H26. frontend-design/SKILL.md, Process | Retain | Contextual warning about generic WORD — fragment chrome, with client brief override. It is not this count rule. |

H1-H8 source: V rule-loader.ts loadRules, verify-rule-consistency.ts checkRule,
checkDriftFixture and collectDriftFixtureFailures, collect-all.test.ts tests,
verify-validator-fixtures.ts runFixture, and all named fixture contents.
H9-H13/H20-H21 source: the named contract sections and live reference search.
H14/H22 source: K runHumanizer, runDryRun, atomicWrite, and test/run-fixtures.ts.
H15-H18/H23 source: B named subroutine sections, Python load_humanizer_rules,
anti_failures, verify_case, and completion scripts.
H19/H24-H26 source: F50-F51, package scripts and named current test/design text.

This list separates enforcement/instruction holders from historical mentions.
No current runRules implementation branch specifically names em-dash, so 1a
requires no counting-mode change. Generic body/splitter utilities remain used by
proper-noun and render-ready checks. Do not delete them with this one rule.
[V scripts/lib/rule-runner.ts; test-verify/scripts/{proper-noun-core,render-ready-core}.ts imports]

F49. Tier 1, executed isolated free probes, 2026-11-11.
I copied only relevant libraries, audit scripts and fixtures outside the repo.
The three requested changes have different mechanical effects:

| Isolated change | Existing test effect observed | Why |
|---|---|---|
| Remove em-dash from C INDEX only | verify-rule-consistency exits 1 | checkRule still iterates blockingRuleIds and reports INDEX missing em-dash. Two adapter drift cases also fail their expected diagnostic. |
| Delete C rules/em-dash.md only | Consistency and Python fixture checker exit 1 | Consistency reads the missing file. Python required set rejects the absent rule. |
| Remove em-dash table/list mentions from anti-ai-smell.md only | Python fixture checker still passes | It loads contract rule files, not anti-ai-smell.md. The completion test has no dependency on that prose. |

These are tests broken by an incomplete retirement, not reasons to preserve it.
The TS runtime itself reads adapters, not C INDEX or contract prose. Editing the
contract alone can therefore change model inputs while leaving K's block active.
[V validator-core.ts validateMarkdownFile; rule-loader.ts loadRules;
verify-rule-consistency.ts checkRule; B Python load_humanizer_rules]

In the temporary tree I also removed the adapter and exclusive fixtures,
removed the contract id/file, retargeted drift and collect-all tests to surviving
rules, and removed the Python required id and dash detector/cases.
The retained TS fixtures, consistency script, two collect-all tests and Python
fixtures all pass. This was a mechanism probe, not a complete proposed diff:
all model-facing prose, K's pipeline and a whole verify lane were not exercised.
No paid session or recording was changed.

F50. Tier 1, committed transcript tool-use inspection, 2026-11-11.
**Yes, each of the three model-input changes makes committed sessions stale.**
The following seven session recordings demonstrably read all three surfaces:
C INDEX, the em-dash rule file, and B anti-ai-smell.md.

- S1. H recordings/analysis-happy/transcript-child.jsonl.
- S2. H recordings/analysis-second/transcript-child.jsonl.
- S3. H recordings/analysis-v1-prior/transcript-child.jsonl.
- S4. H recordings/analysis-prior-ask/ask/transcript-child.jsonl.
- S5. H recordings/analysis-prior-ask/reuse/transcript-child.jsonl.
- S6. B kit/fixtures/recordings/pass-two-review-notes/transcript-parent.jsonl.
- S7. B kit/fixtures/recordings/coverage-unavailable-guard/whole-skill-analysis/transcript-child.jsonl.

Their Bash/Read calls show the anti-ai-smell read, C INDEX read, and loops over
all nine rule files including em-dash. Deleting the file also changes the
model-visible directory/list/read results. Editing the index or subroutine
changes model-visible returned text even when final verdicts happen to agree.
These are seven affected sessions, not every stage in each recording family.
Other coverage-unavailable-guard stages and H review-promote did not show these
reads in the reference/tool-use search and are not claimed stale for this change.
A generic skill listing mentioning humanizer is not proof of exposure to changed
rule text. Search was repository-local, including hidden JSON/JSONL files.

F51. Tier 1, replay source inspection, 2026-11-11.
The replay checks do not detect that model-input staleness:

- T1. B scripts/verify-analysis-completion.ts, buildRun/expectPass/
  expectFailNaming/expectFindingDetails: copies the two current clean-report
  fixtures, overlays six recorded notes/result artifacts, runs the real
  check-analysis-completion script, and asserts pass or named malformed/missing/
  stale-hash findings. It does not run a model or compare source-rule hashes.
- T2. H replay.ts, agentOutputs/overlayAll and DETERMINISTIC_OWNED: copies saved
  agent reports, findings, notes and verdicts while rerunning owned deterministic
  stages. In backlink-audit-spine.test.ts, the known-good replay compares fresh
  deterministic artifacts with recorded bytes, except a clock field is stripped
  for the time-varying JSON. It checks agent findings bind to current rebuilt
  inputs and runs completion on overlaid report/notes/results. It does not
  rerun the humanizer agent or hash C/anti-ai-smell input files.
- T3. backlink-audit-spine.test.ts provenance tests: check recorded revision has
  SHA syntax, dates/metadata exist, one skill dispatch occurred and child tier
  matches the current skill frontmatter. They do not require revision == HEAD
  or compare rule-file content. Promotion later compares saved report/pack
  bytes, not a fresh model report under changed instructions.
- T4. B test/coverage-unavailable.test.ts, RECORDED_STAGES and the
  coverage-unavailable-guard recordings describe: verifies session/dispatch/
  route metadata, selected transcript tokens, and saved unavailable-coverage
  outputs/report statements. Its fresh executable checks concern coverage.
  It does not validate the current humanizer prompt against the old transcript.

Thus an edited C INDEX or anti-ai-smell.md does not itself invalidate saved
report hashes: those hashes cover report bytes, not instruction bytes.
A green replay is evidence for its saved artifacts and current deterministic
boundary, not proof of today's model behavior.

F52. Tier 2, inference from F50-F51, dated 2026-11-11.
**A paid re-record is needed to claim fresh model behavior after 1a.**
The same is true after 1b if that option changes audit instructions or other
model-facing inputs. It is not needed merely to make the examined replay
assertions green, and no test found automatically charges for it.

Do not rerecord seven sessions merely because seven became stale for a current-
input claim. Keep their historical provenance and narrow their claimed coverage.
For the changed validation instruction, recommend one bounded new invocation of
B scripts/capture-analysis-validation.ts after the implementation, with the
operator approving that named call under N1. Its current prompt explicitly loads
the two changed docs. Check that eight remaining rules load, the missing rule is
not improvised back in, both reports receive results and advisory notes, and
completion binds the results. A free CLI check separately proves dash-rich prose
is no longer refused for em-dash. The existing clean-pair recorder alone would
not prove acceptance of dash-rich prose unless that case is actually supplied.
No price or run bound was measured here. The leaf must name its call and bound
before asking for its grant. No paid invocation is authorized or executed here.

F53. Tier 1 plus direct implementation inference, 2026-11-11.
**1b cannot preserve today's six other density counts without two behaviors.**
The shared matchesForParagraph emits one entry per present pattern and the same
runPatternRule consumes those entries for every rule. YAML-only changes cannot
turn a single present dash into its arbitrary occurrence count. Repeating the
adapter entry multiplies presence by a constant and still miscounts. Counting
all patterns then deduplicating the other rules also introduces two behaviors.
[V scripts/lib/rule-runner.ts: matchesForParagraph, runPatternRule]

The smallest honest 1b shape is one explicit em-dash rule-id branch in
matchesForParagraph: emit one `—` evidence entry per actual character for that
id, keep today's presence filtering for every other id, and use the existing
report/density path. No adapter count_mode field, generic strategy registry or
hidden compatibility switch is necessary. It is still a second counting
behavior. If the operator requires no second counting behavior anywhere, 1b is
not available. Choose retirement, 1c or deferment explicitly.

For its fixture pair use 300 neutral words with two versus three prose em dashes.
Two pass. Three fail only the paragraph cap, since 3/300*1000 = 10 <= 12.
At 200 words, three also exceed file density, so that pair does not isolate the
paragraph cap. The code still needs its existing nonempty-word denominator and
report ordering semantics. Do not change quote exemptions, table scanning,
other six thresholds or their matching semantics as incidental cleanup.
[V runPatternRule, wordCount; closed humanizer-exemptions D1-D3;
map-B F9/F39 and the public CLI probe]

F54. Tier 1, baseline observation and control probe, 2026-11-11.
The unmodified temporary copy of verify-analysis-completion already fails its
clean case with six report-hash mismatches. Both source reports in this checkout
contain eight CRLF sequences. Their raw SHA is
`cfbd43f6c8601ddbcfed5e445a6dd662ebeec726feb28a9f06bdca6db6507573`.
Their LF-normalized SHA is
`6469948cacd16ce7de653fe3adbb372cfbd1e202999fce16d008991289544ac2`,
which is what the recorded notes/results carry.
This same failure occurs after the retirement probe. Normalizing only the two
temporary source-report copies to LF makes that completion script pass, without
editing recorded outputs or hashes. This isolates an existing checkout byte
mismatch, not an em-dash retirement regression. No fix or issue was made here.
[B verify-analysis-completion.ts buildRun; check-analysis-completion.ts sha256File;
01-clean-both-reports/report-{team,client}.md; recorded analysis verdicts]

### Pitfalls and what removes them

- R4. Retiring only the adapter leaves Python's dash loop and the audit prompt
  active. Remove H1-H18 together, then test each retained boundary. Keep the
  eight-rule changelog refusal test and generic consistency/cleanup tests.
- R5. Deleting all drift/collect-all tests would lose evidence for surviving
  rules. Retarget their em-dash carrier to existing rules instead. No new
  count-mode abstraction or rule registry is needed.
- R6. Green replay could be called fresh evidence despite changed inputs.
  Preserve historical recordings and distinguish their scope from the new
  bounded capture. Never patch recorded inputs/outputs to look recaptured.
- R7. Removing the whole validator by accident would exceed 1a and leave a
  changelog assistant-residue gap. Delete only em-dash-specific behavior.
  Keep the other eight ids, their checks and common utility dependencies.
- R8. Replacing a mechanical dash cap with mandatory wording that tells every
  writer to avoid dashes recreates the refusal informally. Remove the instruction
  itself, including C SKILL's section and rewrite claim, rather than moving it.
- R9. Mistaking F54 for a new regression could trigger unrelated repairs or
  rerecording. Compare before/after on identical bytes and report the existing
  line-ending cause separately. Do not broaden the retirement leaf to fix it.

### Unasked question

Q8. Will the operator authorize one bounded fresh validation capture for the
changed model inputs, while keeping seven affected old sessions as historical
coverage for their original defects? If not, should 1a explicitly carry a
current-model-evidence gap rather than claim the deletion is fully proven by
unchanged replay tests?

## Q2. Where are the other eight rules and the validator decided?

### Pick

D6. Recommend **2a, framework-check-review**.
Give that chart a named candidate with this map and F48-F54, not a vague note.
The operator can then decide all eight rules and validator retirement against
actual outcomes and valid variations. This chart can retire one unjustified
block without strengthening, replacing or redesigning the others.

After 2a, #595 can close when the chosen em-dash outcome is implemented and
proved. The other eight stay as they are until their separate operator decision.
The candidate must retain the shared-count fault, substring/overlap defects,
35 hypothetical formatting failures, independent audit validators, and the
changelog assistant-residue coverage that full deletion would remove.
It adds a bounded handoff, no framework code and no new review gate.

### Other option

- **2b:** Reject for this fork. It could remove more recurring failure classes
  sooner, but expands one punctuation decision into nine rules, a shared library,
  changelog behavior, audit instructions/result boundaries and paid proof scope.
  It also overlaps the already planned framework-check-review chart. Choosing
  it would require an explicit broader operator decision and a new inventory
  of surviving coverage before whole-validator retirement. Current evidence is
  useful review input, not authority to remove eight more checks.

### Evidence

F55. Tier 1, local source and settled process, 2026-11-11.
The count fault is shared by seven density adapters, but the two hard-fail rules
have contextual faults rather than binary occurrence-count defects.
K runHumanizer is a real output block. Audit agent-built validation and Python
fixtures are separate implementations. These are different rule-fate outcomes,
not one safe generic replacement. [V matchesForParagraph/runPatternRule;
K runHumanizer; B Python anti_failures; committed audit validation tool calls]

Signposts Taken and agent-latitude check-retirement Taken 1.3/2 require a concrete
prevented outcome, one accepted valid variation, and an operator decision for
changes to blocking. Writer-checker-rule-source's carried retirement mechanism
requires each predicate's owner, remedy and mandatory wording to go together,
with the residual coverage or accepted gap named. There is already a later
framework-check-review destination for the broader question.
[This fork's Carries and the signposts previously read; map-B F44-F46]

### Pitfalls and what removes them

- R10. A candidate without exact evidence disappears into the broader chart.
  Name the eight rules, current production caller, independent audit path,
  corpus result and surviving protection requirements in the handoff.
- R11. A later whole-validator deletion can repeat incomplete-retirement work.
  Carry H19-H25 and F50-F54, including stale-input recordings and shared utility
  consumers, so that chart does not equate no new test reds with no behavior
  change.
- R12. A rule might be tightened here while its fate is deferred there.
  Keep 2a paired with 1a or an explicitly narrow 1b. If the operator picks 1c,
  all seven affected rules must earn their stricter blocks in this decision,
  so the clean separation proposed by 2a no longer holds.

### Unasked question

Q9. Who will put the named eight-rule/whole-validator candidate into
framework-check-review, with this evidence, and when will its operator decision
occur? That handoff needs a clear owner without making #595 wait for all eight.

## Work boundary

Only this return file was written in the repository.
Temporary source/fixture copies and local controls lived under
`/tmp/humanizer-fate-B-bsmtrnav` and were deleted before sending the result.
No paid call, outside call, network, subagent, git write, whole verify lane or
recording modification ran. No implementation or blocking change was made.
