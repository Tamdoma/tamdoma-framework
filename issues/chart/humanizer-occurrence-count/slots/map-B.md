# Slot B territory map: humanizer-occurrence-count

Independent map, 2026-11-11. Source HEAD: 8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc.
No implementation changes. No network, paid calls, subagents or git writes.

## Evidence names

Paths below are relative to the repository root.
These abbreviations always mean these exact directories:

- V = `.claude/skills/_shared/libraries/humanizer-validator/`.
- C = `.claude/skills/_shared/libraries/humanizer-contract/`.
- B = `.claude/skills/test-audit-backlink-portfolio/`.
- K = `.claude/skills/cast-draft-changelog/`.
- H = `.claude/hooks/tests/fixtures/`.
- N = `.claude/workspaces/seo/satellite-network/test/fixture-network/`.

A reference to a contract rule means its Rule statement, Detection list,
Threshold derivation and frontmatter. The complete nine adapters and runner
sources were inspected. Recommendations below are my judgment, not decisions.

## 1. Position

F1. The reported bug is real. One match means one adapter pattern present in
one paragraph. It does not mean one occurrence. All seven density rules share
this counting fault. The two hard-fail rules do not need occurrence counts to
reach their binary verdict. [V scripts/lib/rule-runner.ts: matchesForParagraph,
runPatternRule]

D1. First ask the operator to retire the em-dash blocking rule and its instruction
text. Do not strengthen a shared heuristic engine before deciding which rules
should block. A precise character count still cannot judge whether punctuation
hurts clarity. The existing contract itself says no single signal is dispositive,
but the code lets one signal block by itself.
[C rules/em-dash.md; C INDEX.md: Cumulative-signals caveat;
V scripts/lib/rule-runner.ts: runRules]

F2. This is not dead code used only by tests. Changelog dry runs and writes invoke
it on the rendered body. Backlink audit analysis separately asks the agent to
implement the contract, then checks the agent's saved verdict and report hash.
Fixing this runner does not fix that independently implemented audit checker.
[K scripts/run-dry-run.ts: runDryRun; scripts/atomic-write.ts: atomicWrite;
B subroutines/validation/anti-ai-smell.md: Procedure;
B scripts/check-analysis-completion.ts: RESULT_STEMS and result loop]

## 2. Counting from input to report

F3. `validateMarkdownFile` reads the file, calls `extractMarkdownBody`,
`splitParagraphs`, `loadRules`, then `runRules`. Body extraction normalizes CRLF,
removes leading YAML frontmatter, and stops at a standalone `<!-- METADATA -->`.
It supplies an original-file line offset.
[V scripts/lib/validator-core.ts: validateMarkdownFile;
markdown-body.ts: extractMarkdownBody, frontmatterEndIndex]

F4. The splitter joins adjacent nonblank lines into one paragraph. Blank lines
flush it. Each recognized `-`, `*`, or numbered list item becomes its own
paragraph. Pipe tables with a separator row become one `table` paragraph.
Backtick fences are omitted. A paragraph made entirely of `>` lines becomes a
`blockquote`, with the markers removed. Mixed quote/prose stays ordinary prose.
Headings do not independently flush paragraphs, so a heading immediately followed
by prose can join that prose. Sentence splitting is computed but unused by these
nine rules. [V scripts/lib/paragraph-splitter.ts: splitParagraphs, flush,
markdownTableBlock, sentencesFor; rule-runner.ts: runPatternRule]

F5. `runRules` excludes skipped paragraphs and per-adapter exempt kinds.
All nine adapters exempt blockquotes, not tables. The density denominator uses
only that rule's evaluated paragraphs. `loadRules` loads sorted YAML files,
optionally selects ids, and rejects unseeded blocking density rules. It casts
YAML to a type rather than validating a runtime schema.
[V scripts/lib/rule-runner.ts: runRules; rule-loader.ts: loadRules;
V kit/rules/*.yaml]

F6. `matchesForParagraph` lowercases the paragraph and each literal pattern.
It filters the pattern array with `includes` and emits one Violation per retained
pattern, with paragraph-start line, first 12 whitespace tokens, rule and literal
pattern as evidence. It does not locate each hit. There are no word boundaries,
context tests, stem rules, regex interpretation, or overlap resolution.
[V scripts/lib/rule-runner.ts: matchesForParagraph, excerpt]

F7. Hard-fail returns every match. Density rules calculate matches/words*1000
and matches per paragraph. Exceeding either cap fails. Equality passes.
A file density breach returns all matches, including hits in individually
acceptable paragraphs. `wordCount` counts whitespace tokens containing an ASCII
letter or digit. Pure punctuation and non-ASCII-only tokens do not count.
`runRules` sorts violations, returns `fail` when any exist, and lists checked ids.
[V scripts/lib/rule-runner.ts: runPatternRule, wordCount, runRules]

F8. `emitReport` serializes that object as JSON or YAML. It adds no counts,
thresholds, caveat, severity, or source occurrence offsets. The CLI exits 0 for
pass, 1 for fail, 2 for ValidatorHalt, and suppresses stdout with `--quiet`.
Its stdin envelope lives under the OS temp directory and is deleted in finally.
[V scripts/lib/report-emitter.ts: emitReport;
V scripts/run-validator.ts: top-level and parseArgs]

F9. Reproduction, executed locally through both `validateMarkdownFile` and CLI:
200 whitespace tokens, with tokens 50, 100 and 150 replaced by `word—word`.
This remains exactly 200 words under `wordCount`. Select only `em-dash`.
The current CLI report is:

```json
{"status":"pass","file":"/tmp/humanizer-map-B-sbqm68d2/case.md","checked_rules":["em-dash"],"skipped":[],"violations":[]}
```

The temporary occurrence-count runner returns fail with three violations,
each evidence `—`, line 1. Current density is 1/200*1000 = 5.
Correct density is 3/200*1000 = 15. Paragraph counts are 1 versus 3.
Both intended caps are exceeded after correction.
[Local probe of V scripts/lib/validator-core.ts: validateMarkdownFile;
CLI invocation with `--format json --rules em-dash`]

## 3. Every adapter and its contract

F10. Every numeric adapter threshold matches its rule frontmatter today.
The consistency script passes. The meanings and implementations still diverge.
All literals are case-insensitive substrings, so capitalization never prevents a
hit. Multiword patterns require the exact spaces after paragraph joining.
Repeated literals in different paragraphs count again. Repeated literals in one
paragraph do not. Patterns nested inside another pattern can both count.
[V scripts/verify-rule-consistency.ts: checkRule; executed result;
V scripts/lib/rule-runner.ts: matchesForParagraph]

F11. Em-dash. Cap 12/1000, 2/paragraph. Pattern: `—`.
Contract explicitly counts prose characters, excludes compound-date-range,
and permits em dashes below the caps. Same counting fault, proven by F9.
Case-folding changes nothing. Any em dash anywhere in evaluated raw Markdown
counts, including links, inline code and HTML attributes.
[V kit/rules/em-dash.yaml; C rules/em-dash.md;
V scripts/lib/rule-runner.ts: matchesForParagraph]

F12. Banned-words. Cap 18/1000, 3/paragraph.
Patterns: actually, additionally, align with, bolstered, boasts, comprehensive,
crucial, delve, emphasizing, enduring, enhance, fostering, garner, highlight,
highlighting, interplay, intricate, intricacies, landscape, leverage, meticulous,
meticulously, optimize, optimise, pivotal, robust, showcase, showcasing, tapestry,
testament, underscore, valuable, vibrant, vital.
Contract caps clustered vocabulary usage, not the number of distinct dictionary
entries. Same counting fault. Different faults: `highlighting` also hits
`highlight`, `meticulously` also hits `meticulous`, and `revitalized` hits `vital`.
Literal `landscape` ignores the contract's abstraction qualifier. Contract's
`key (as filler adjective)` is absent from the adapter.
[V kit/rules/banned-words.yaml; C rules/banned-words.md;
V scripts/lib/rule-runner.ts: matchesForParagraph]

F13. Formulaic-sentences. Cap 10/1000, 2/paragraph.
Patterns: serves as, stands as, marks the, represents, functions as, embodies,
not only, but also, not just, highlighting their significance,
reflecting its continued relevance, contributing to the broader landscape,
despite challenges, from x to y.
Contract counts repeated sentence structures and conditions some on meaning.
Same repetition fault. Different faults: one `not only ... but also` structure
counts as two patterns, `misrepresents` contains `represents`, and literal
`from x to y` does not detect actual false ranges with other endpoints.
No detection for rule-of-three meaning, synonym cycling or fragmented headers.
[V kit/rules/formulaic-sentences.yaml; C rules/formulaic-sentences.md;
V scripts/lib/rule-runner.ts: matchesForParagraph]

F14. Promotional-tone. Cap 10/1000, 2/paragraph.
Patterns: nestled, in the heart of, rich cultural heritage, natural beauty,
groundbreaking, renowned, diverse array, profound, must-visit, evolving landscape,
indelible mark, turning point, setting the stage for, stands as a testament,
vital role, pivotal moment, underscores its importance, reflects broader,
contributing to, deeply rooted.
Contract caps promotion and significance inflation, with generic significance
claims flagged when not tied to specific evidence. Same repetition fault.
Different fault: the adapter ignores evidence and meaning, so literal geographic
`in the heart of` and evidenced significance remain hits. Substrings do not need
word boundaries. [V kit/rules/promotional-tone.yaml;
C rules/promotional-tone.md; V scripts/lib/rule-runner.ts: matchesForParagraph]

F15. Vague-attribution. Cap 6/1000, 1/paragraph.
Patterns: experts argue, industry observers, studies show, many sources note,
a recent survey found, industry reports, observers have cited, some critics argue,
several sources, several publications.
Contract requires named dated sources resolving to patent/data-study kits.
Same repetition fault. Different fault: neither source resolution nor the
conditional meaning of `several sources/publications` is checked. A single
unsupported attribution in a long file can pass. A cited attribution can fail.
`studies showcase` even contains literal `studies show`.
[V kit/rules/vague-attribution.yaml; C rules/vague-attribution.md;
V scripts/lib/rule-runner.ts: matchesForParagraph, runPatternRule]

F16. Hedging. Cap 8/1000, 2/paragraph.
Patterns: it is important to note that, generally speaking, to some extent,
from a broader perspective, could potentially possibly, potentially,
broadly speaking.
Contract caps repeated overqualification without added evidence.
Same repetition fault. Different fault: `could potentially possibly` hits both
that phrase and `potentially`; justified uncertainty is not distinguished.
Lowercasing catches sentence starts as well as internal phrases. Arbitrary word
prefixes/suffixes do not protect a substring hit.
[V kit/rules/hedging.yaml; C rules/hedging.md;
V scripts/lib/rule-runner.ts: matchesForParagraph]

F17. Formatting-tells. Cap 12/1000, 3/paragraph.
Patterns: `**`, `**:`, `“`, `”`, `’`, data-driven, client-facing, real-time,
end-to-end.
Contract counts mechanical formatting, exempts genuine label-detail pairs from
its mechanical-bolding description, and also names title-case headings,
decorative emoji, and asterisk emphasis.
Same repetition fault. Different faults: raw delimiters are not formatting acts.
One bold span has two `**` occurrences, a quote pair has two quote characters,
and `**Label**:` also has the nested `**:` pattern. Valid labels are counted.
Title case, emoji and single-asterisk emphasis have no adapter detectors.
Case-folding affects the compound words, not punctuation. Substrings match the
four compounds inside longer terms and code. The broad correction newly rejects
real valid labels in F26. [V kit/rules/formatting-tells.yaml;
C rules/formatting-tells.md; V scripts/lib/rule-runner.ts: matchesForParagraph]

F18. Chatbot-artifacts. Hard-fail, no numeric caps.
Patterns: I hope this helps, let me know if you'd like, of course, certainly,
here is a, great question, you're absolutely right, that's an excellent point,
let's dive in, without further ado, here's what you need to know,
in today's fast-paced, in the dynamic world of, what if I told you,
have you ever wondered, are you struggling with, but here's the truth,
at its core, the real question is, fundamentally, let's explore,
let's break this down, now let's look at, as an AI language model.
No occurrence-count verdict fault: any actual prohibited leakage is enough.
Different faults: `where is a` contains `here is a`; ordinary `certainly` can be
valid prose. Straight apostrophes miss curly-apostrophe variants. Contract
explicitly names `but here's what nobody's saying` and `what really matters`,
absent here, and asks for close variants beyond this literal list.
[V kit/rules/chatbot-artifacts.yaml; C rules/chatbot-artifacts.md;
V scripts/lib/rule-runner.ts: matchesForParagraph]

F19. Knowledge-cutoff. Hard-fail, no numeric caps.
Patterns: as of 202, based on available information,
while specific details are limited, to the best of my knowledge,
up to my last training update.
No occurrence-count verdict fault. Different faults: a dated observation such as
`as of 2026-05-01` is blocked although it can describe the actual source pull,
while dates outside the literal 202 prefix are missed. Contract itself bans
`as of [date]` too broadly for a genre that needs dated evidence. Case-insensitive
substring matching cannot distinguish a model disclaimer from an ordinary
statement or reference. [V kit/rules/knowledge-cutoff.yaml;
C rules/knowledge-cutoff.md; V scripts/lib/rule-runner.ts: matchesForParagraph]

F20. No adapter is free of all semantic problems. Exactly seven have the shared
occurrence-count fault. The other two have different coverage/precision faults,
not that fault. A local selected-rule probe repeated one seed four times in
210 neutral filler words: robust, word—word, data-driven, serves as,
generally speaking, renowned, experts argue. Every density rule passed before
and failed under occurrence counting. This is a controlled mechanism proof,
not evidence that the seven should be blocking.
[Local probes of V scripts/lib/rule-runner.ts: runRules]

## 4. Exceptions and parsing limits

F21. The named `compound-date-range` exception actually specifies EN dashes,
with `March–April 2026` as example. That passes because the adapter only contains
EM dash, not because any exception is implemented. `March—April 2026` fails in
a short file. Neither runner nor splitter interprets exception ids. Therefore
this is not evidence for adding a date parser: first settle whether em-dash
date ranges are intended to be exempt at all.
[C exceptions.md: compound-date-range; C rules/em-dash.md;
V kit/rules/em-dash.yaml; local date probes]

F22. Blockquote exemption is implemented for all nine adapters. It is a binding
closed-leaf choice to preserve contract-forced verbatim reviews. Ordinary inline
quoted text is not exempt. Mixed quote/prose remains scanned. Tables remain
scanned deliberately. An immediately adjacent reasoned pv-skip skips the entire
next paragraph and removes it from every rule's denominator. Blank lines, fence
boundaries or EOF can leave an orphan skip violation. Empty reasons halt.
[V scripts/lib/paragraph-splitter.ts: flush, splitParagraphs;
rule-runner.ts: runRules; skip-marker.ts: parseSkipMarker, noTargetViolation;
issues/closed/content-authoring/humanizer-exemptions/plan.md: Decisions D1-D3]

F23. Triple-backtick fenced code is omitted. Tilde fences, inline code, HTML,
link destinations and indented code are not specially excluded. The prose rule
says count characters used in prose, but the narrow exceptions file does not
separately promise all these Markdown exclusions. Local probes: blockquote and
backtick fence with three dashes pass the corrected runner; inline code and
tilde fence with three dashes fail it. Do not claim general Markdown parsing
or general quoted-content preservation from the existing fixture.
[V scripts/lib/paragraph-splitter.ts: splitParagraphs;
C rules/em-dash.md: Detection list; local parsing probes]

## 5. Callers, consumers and blocking reach

F24. Complete current direct call chain found by hidden-file searches outside
node_modules, .git and historical issues:

| Caller | Input and failure handling | Blocking reach |
|---|---|---|
| V scripts/lib/validator-core.ts: validateMarkdownFile | Markdown file plus selected ids, returns runRules report | Library itself returns data |
| V scripts/run-validator.ts | File or stdin, serializes report, exits 1/2 | Blocks callers respecting exit code |
| V scripts/verify-validator-fixtures.ts: runFixture | Committed fixture Markdown and expected JSON, compares status, unique rule ids, skip count or halt code | Fails its test process on mismatch |
| K scripts/humanizer-wrapper.ts: runHumanizer | Rendered body wrapped with frontmatter and METADATA, all nine explicit ids, invokes CLI quiet | Exit 1 becomes HUMANIZER_BLOCKED, 2 becomes HUMANIZER_CONFIG_HALT |
| K scripts/run-dry-run.ts: runDryRun | Sourced, link-checked rendered claims become bodyMarkdown | Propagates halt before returning rendered changelog |
| K scripts/atomic-write.ts: atomicWrite | Calls runDryRun before hashing/no-op check/write | Both changed and unchanged write attempts validate first |
| K scripts/run-changelog.ts: executePipeline | Dry-run calls runDryRun; write calls atomicWrite | No completed-run log or output on propagated halt |
| .claude/hooks/tests/scratch-writer-isolation.test.ts: writer cases | CLI stdin and wrapper stdin, private TMPDIR roots and cleanup | Tests scratch ownership/cleanup, not density correctness |
| V scripts/collect-all.test.ts: runRunner | Runs fixture/consistency scripts with temporary broken inputs | Two collection/error-reporting tests, not hit semantics |

Only validator-core calls runRules in current production source. Only the CLI
and fixture verifier call validateMarkdownFile. No direct hook calls the runner.
V SKILL.md Runtime documents its standalone command but does not schedule it.
K SKILL.md Process and validation/post-render.md require its production call.
[V and K files/functions named in table; repository symbol search]

F25. Audit path is a separate implementation, not a caller of validator-core:

- B validation/anti-ai-smell.md Pass 1 Contract/Procedure loads C INDEX and nine
  pass-1 rule files, requires independent reports and result JSON, and HALTs on
  any pass-1 finding. Pass 2 writes advisory notes even when pass 1 fails.
- B phases/whole-skill-analysis.md Dispatch Order 16-20 renders both reports,
  invokes source-citation and anti-ai-smell, then check-analysis-completion.
  HALT Propagation forbids review/promotion after a validator failure.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
  backlink-analysis and Analysis -> Review require that sequence and operator
  review of report-bound notes before approval. Its Blocking table lists handoff
  schemas, not a direct humanizer CLI execution.
- B scripts/check-analysis-completion.ts checks nonempty reports/notes, hashes,
  and four result records with pass plus empty findings. It never recounts prose.
- B scripts/verify-validation-fixtures.py implements another checker for fixtures.
  `anti_failures` counts `—` or `--` per LINE, and banned/promotional terms with
  `str.count` per line. It omits the shared per-file density calculation and four
  other density rule evaluations. It can pass while this TS runner is wrong.
- B scripts/capture-analysis-validation.ts tells a recorded agent to follow the
  two subroutines. This map did not execute that paid recorder.

Recorded proof of independent implementations: H backlink-audit-spine/recordings/
analysis-happy/transcript-child.jsonl writes `.temp/bsa/validate.ts` (Write entry
219), using `/—/g`, per-paragraph and per-file occurrence counts. The analysis-
v1-prior transcript Write entry 294 also counts global regex matches. Other
analysis-prior-ask/{ask,reuse} and analysis-second transcripts read C rules and
build their own validation work. These records do not pin matchesForParagraph's
presence-count bug. Their replayed saved verdicts are not fresh executions of it.
[The named transcript tool-use entries and sources above]

F26. Package scripts block repository verification on test defects:
`validators:verify-fixtures` is in framework:verify:rest-d.
`validators:rule-consistency` is in rest-b.
`test:cast-draft-changelog` is in rest-d.
`test:backlink-validation-fixtures` is in rest-b.
`test:backlink-analysis-completion` is in rest-d.
`test:backlink-audit-spine` is in framework:verify:cheap.
Scratch isolation is reached through hooks:selftest in framework:verify:core and
hooks:verify:core. Framework verify runs cheap then core, including rest lanes.
None of those package entries scans all produced website or network copy.
The two collect-all tests can run directly with Bun; I found no dedicated package
entry naming their file. [package.json scripts and the named test sources]

F27. `context-loading-coverage.md` inventories libraries, not validator invocations.
It labels humanizer and humanizer-validator no_libraries. Client-voice-spine
replay's retired-text checks name humanizer-contract/INDEX, proving a removed
context dependency, not an active runtime check. `proper-noun-core.ts` and
`render-ready-core.ts` import body/splitter/types helpers, not runRules.
`check-writing-pages.ts` imports ValidatorHalt. These are survival dependencies
if the validator is removed, not humanizer executions.
[.claude/hooks/tests/context-loading-coverage.md;
H client-voice-spine/replay.ts: retired-string checks;
.claude/skills/test-verify/scripts/{proper-noun-core,render-ready-core,check-writing-pages}.ts imports]

F28. Plain answer: current changelog copy is mechanically checked. Current audit
copy is subject to an agent-run contract gate, with saved verdicts mechanically
checked. Current website, landing, pitch and satellite copy do not run this
shared humanizer validator on every produced file. Their fixtures mentioning it
do not establish that connection. Search found no caller in those live lanes.
[Call inventory F24-F27; write-satellite-content/scripts/verify-network.ts has no
humanizer call; repository hidden-file symbol/reference searches]

## 6. Model instruction readers and agreement

F29. The live detailed instruction owner is C rules/*.md plus C INDEX.md.
The latter agrees on ids, severity and pass binding, but stores threshold STATE
rather than numeric caps. Each of the nine rule files owns the numbers.
C two-pass-audit.md says the validator runs after rendering and before completion,
and promises severity, threshold state, matched text, source location, verdict
and a cumulative-signals caveat. V ValidationReport does not contain those
fields or the caveat. Audit subroutine result shape is a third shape.
[C INDEX.md: Rules, Severity contract, Pass contract;
C two-pass-audit.md; V scripts/lib/types.ts: ValidationReport;
B anti-ai-smell.md: Pass 1 Contract, Failure Record]

F30. C SKILL.md instructs a model qualitatively on all nine topics and more.
Relevant numbered sections: 1/3/4 promotion, 5 attribution, 7 vocabulary,
8-12 formulaic structures, 14 em dashes, 15-19/26 formatting, 20/22/27/28
assistant/authority residue, 21 cutoff, 23/24 filler and hedging.
It gives no 12/1000 or 2/paragraph em-dash cap, and explicitly asks editors to
match user punctuation habits. It is not numerically equivalent to adapters.
Its generic sales/tutorial advice extends beyond the audit-specific contracts.
[C SKILL.md named sections and Voice Calibration]

F31. The actual audit reviewer is explicitly told to load the nine contract
rules in B anti-ai-smell.md. Its pass-2 instructions additionally judge flat
rhythm, synonym cycling, trailing -ing, significance without evidence and
remaining assistant residue, while allowing necessary terminology and minor
style roughness. B SKILL.md registers this subroutine, B kit/INDEX.md resolves
humanizer_contract, and the analysis blueprint dispatches it. The report-writer
Procedure sections load citation/caveat/diff contracts, not C's numeric caps.
This is a checker instruction, not demonstrated common numeric writer context.
[Named B files/sections; B report/render-{team,client}-report.md: Procedure]

F32. K post-render instructions require the wrapper and both blocking exit codes,
but do not restate numeric caps. V SKILL.md and INDEX document the library and
nine adapters, not a common model writer brief. R1-R7's Boundary refers to C as
canon, while its R3 stripped-machinery and Excluded Machinery remove the
humanizer runner. Frontend-design's Process section warns about generic
`WORD — fragment` chrome but explicitly allows any such trait when the client
brief calls for it. That is a different contextual design instruction, not a
12/1000 punctuation rule. Do not delete it as if it were this gate.
[K subroutines/validation/post-render.md;
V SKILL.md Purpose/Runtime; V INDEX.md;
.claude/skills/_shared/libraries/r1-r7-execution-method.md: Boundary, R3, Excluded Machinery;
frontend-design/SKILL.md: Process: plan, review against the brief, build, critique]

F33. Reference search covered hidden source, Markdown/YAML, package scripts,
and JSON/JSONL recordings, excluding dependencies/git and historical issue files
from the live-call inventory. Outside .claude the only live implementation
reference found was package.json. Many transcripts contain an advertised skill
listing or old tool output, not an invocation. I inspected the relevant audit
calls and code excerpts, not every token in every historical transcript.
There is no evidence here that a model reading a contract reliably enforces its
numbers, or that no consumer outside this checkout calls the CLI.
[Repository searches; explicit scope limit]

## 7. Corrected-count probe over saved copy

F34. Method: copied V into `/tmp/humanizer-map-B-sbqm68d2`, linked existing local
node_modules, and changed only matchesForParagraph's pattern selection to emit
one entry per nonoverlapping case-insensitive literal occurrence. Equivalent
count: `lowerText.split(pattern.toLowerCase()).length - 1` for each nonempty
current pattern. No word boundaries, exception parser or semantic repair added.
The em-only variant combines original results for the other eight rules with
corrected em-dash results. This tests the reported mechanism, not a complete
contract-correct validator. Overlapping different patterns still double-count.
[Temporary copy of V scripts/lib/rule-runner.ts; local probe]

F35. Corpus: `git ls-files -z '*.md'`, outside issues/, whose path has a component
matching `fixture[^/]*`, `recordings`, `examples`, or `example-sites`.
Exclude basename INDEX/SKILL/README/AGENTS/CHANGELOG and worker.log, pass-2-note,
return, session, transcript, review-notes Markdown. These explicit exclusions
avoid treating most process instructions as deliverable copy. Remaining support
artifacts are identified below. All copies are read from this checkout.
No source or rendered HTML was misrepresented as Markdown.

Result: 1,979 selected files. Two expected empty-skip fixtures halt, leaving
1,977 comparable reports. An earlier narrower pass used 1,816 files and missed
the singular fixture-network path. The final numbers here include it.
Includes 27 validator fixture Markdown files, 125 backlink fixture/recording
files, 148 N network Markdown files (104 pages, 29 bodies), 53 composition-spine
files and four writer-proof files. [Local probe manifest from git ls-files;
V scripts/lib/validator-core.ts invoked on every selected file]

| Correction | Newly failing files | Rules newly failing |
|---|---:|---|
| Em-dash occurrences only | 0 | none |
| All seven density rules | 35 | formatting-tells only |
| Other eight rule ids in broad run | 0 each | none |

F36. The 35 are not 35 new true writing defects:

- 14 are N homepage-chain/seed/sites/site-2/04-content bodies plus corresponding
  assembled pages. Five provider reviews use normal bold Pros/Cons labels.
  Two comparison articles use bold Google rating / Google review count /
  Listed facts label-detail paragraphs. These are readable structure, not
  mechanical emphasis substituting for a sentence. Body/page copies duplicate
  seven pieces of copy. The contract explicitly allows genuine label-detail
  pairs in its bolding description.
- Five H composition-spine recorded service pages have bold labels for numbered
  process steps. One H writer-proof page uses four separated bold step labels.
  These six are valid structural choices on inspection, not new AI residue.
- The other 15 are prep, design, review-log and cluster-map artifacts: normal
  metadata labels, gap labels and a review evidence table. They are not rendered
  backlink audit prose and should not be treated as 15 customer copy defects.

The new violations are the raw `**` occurrences. No new case here establishes
that increasing punctuation/literal precision improves a client outcome.
[C rules/formatting-tells.md: Detection list; source paragraphs in manifest below]

F37. These are hypothetical validator verdicts on saved files, not proof that
35 existing workflow tests turn red. Those website/network writers do not call
this library today. All 125 backlink corpus files have unchanged rule verdicts.
I did not run corrected K fixture suite, entire workflows, deploys, a network
update or a paid writer. HTML-only built sites, JSON-only copy, ignored files,
and consumers outside this repository are not covered by these Markdown counts.
[Probe scope F35; call inventory F24-F28]

### Newly failing file manifest

All paths below are repository-relative. Every entry adds formatting-tells.

- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md`. Paragraph starts: 3,12.

- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md`. Paragraph starts: 36,37,38,39,40,41.

- `.claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md`. Paragraph starts: 3,12.

- `.claude/hooks/tests/fixtures/client-voice-spine/landing/no-voc-approved/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md`. Paragraph starts: 3.

- `.claude/hooks/tests/fixtures/client-voice-spine/landing/verify/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md`. Paragraph starts: 3,12.

- `.claude/hooks/tests/fixtures/client-voice-spine/landing/verify/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md`. Paragraph starts: 36,37,38,39,40,41.

- `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/log.md`. Paragraph starts: 13.

- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/after/prep/awareness-and-offer-mode.md`. Paragraph starts: 3,12.

- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/after/prep/trust-signal-plan.md`. Paragraph starts: 36,37,38,39,40,41.

- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/before/prep/awareness-and-offer-mode.md`. Paragraph starts: 3,12.

- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/before/prep/trust-signal-plan.md`. Paragraph starts: 36,37,38,39,40,41.

- `.claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/drain-cleaning.md`. Paragraph starts: 33,34,35,36,37.

- `.claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/leak-detection.md`. Paragraph starts: 33,34,35,36,37.

- `.claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/plumbing-repair.md`. Paragraph starts: 33,34,35,36,37.

- `.claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/sewer-repair.md`. Paragraph starts: 33,34,35,36,37.

- `.claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/water-heaters.md`. Paragraph starts: 33,34,35,36,37.

- `.claude/hooks/tests/fixtures/declared-surfaces/family/design-system/design-system.md`. Paragraph starts: 11,32,40,190,191,192,193.

- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/composer/output/design-system/design-system.md`. Paragraph starts: 11,32,40,190,191,192,193.

- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/design-system/output/design-system.md`. Paragraph starts: 11,32,40,190,191,192,193.

- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/content-cluster-map.md`. Paragraph starts: 15.

- `.claude/hooks/tests/fixtures/writer-proof/recordings/writer/output/water-heater-repair.md`. Paragraph starts: 39,42,45,48.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/acoustic-vs-infrared-leak-detection.body.md`. Paragraph starts: 27,29,31.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/catalina-pipe-services.body.md`. Paragraph starts: 8,14.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/desert-line-plumbing.body.md`. Paragraph starts: 8,14.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/mission-district-plumbing.body.md`. Paragraph starts: 8,14.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/old-pueblo-drain-co.body.md`. Paragraph starts: 8,14.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/saguaro-mechanical.body.md`. Paragraph starts: 8,14.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/bodies/standard-vs-high-efficiency-heaters.body.md`. Paragraph starts: 27,29,31.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/acoustic-vs-infrared-leak-detection.md`. Paragraph starts: 39,41,43.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/catalina-pipe-services.md`. Paragraph starts: 20,26.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/desert-line-plumbing.md`. Paragraph starts: 20,26.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/mission-district-plumbing.md`. Paragraph starts: 20,26.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/old-pueblo-drain-co.md`. Paragraph starts: 20,26.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/saguaro-mechanical.md`. Paragraph starts: 20,26.

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/pages/standard-vs-high-efficiency-heaters.md`. Paragraph starts: 39,41,43.

## 8. Existing proofs and what changes

F38. Executed original `verify-validator-fixtures.ts`: 27 fixture cases plus two
CLI usage cases pass. Executed original `verify-rule-consistency.ts`: passes.
Executed `bun test ./.claude/skills/_shared/libraries/humanizer-validator/scripts/collect-all.test.ts`:
two pass, six assertions. A first invocation without `./` matched no test file;
that was corrected, not counted as a test result. Executed copied occurrence-
count `verify-validator-fixtures.ts` against the same committed fixture root:
all 29 cases still pass. No whole verify lane ran.
[Named executed commands and their exit codes, all final commands exit 0]

F39. The known-fail/em-dash sample contains THREE em dashes, but only SEVEN
`wordCount` tokens: `The page leans on breaks—again—and again—and again.`
The current runner counts one match, so density is about 142.86/1000, already over 12.
Its report FAILS today, making the must-fail fixture PASS verification. Its
paragraph cap is never exercised. The corrected count yields about 428.57/1000 and the
same expected rule id. The fixture is not an example of the validator accepting
that sample. It is an example of a test passing without proving the intended
per-paragraph behavior. [V kit/fixtures/known-fail/em-dash/sample.md, expected.json;
V scripts/lib/rule-runner.ts: wordCount, runPatternRule;
V scripts/verify-validator-fixtures.ts: runFixture]

F40. Fixture coverage inventory:
known-pass and known-fail each contain all nine rules. Edge cases cover backtick
fence, lists, metadata boundary and blockquote. Safe-skip covers valid, empty,
whitespace-only, missing target and intervening blank line. Three drift fixtures
cover index state, adapter threshold and wrong source path. None pins exact hit
counts, exact match locations, repeated same-pattern density in long prose,
valid nonzero boundary counts, date semantics, inline code or semantic label
exemptions. The blockquote sample has no planted em-dash/banlist violation, so it
does not meaningfully prove the nine-rule exemption.
[V kit/fixtures/* read; verify-validator-fixtures.ts: runFixture]

F41. Consistency compares adapter source path, severity, pass binding and threshold
state against contract, plus numeric adapter/contract caps. It does not check
pattern semantics, exception behavior, numerical counting, or prose meaning.
The index contains states only. Collect-all tests prove two independent failures
are reported together. A corrected count turns neither of those tests red.
[V scripts/verify-rule-consistency.ts: checkRule, collectConsistencyFailures;
V scripts/collect-all.test.ts: both tests; executed originals/corrected fixture run]

F42. Outside V: K fixtures test envelope body-only, temp cleanup, successful
pipeline cases and HUMANIZER_FAIL with explicit `As an AI language model`.
They contain no repeated-em-dash count assertion. Scratch isolation's CLI/wrapper
cases test private temp roots and cleanup, not counts. Backlink Python fixtures
have their own counting implementation, so changing V does not change them.
B verify-analysis-completion seeds recorded reports/results and deliberately
breaks status, hash, missing/empty files and findings. Backlink-audit-spine tests
replay saved analysis outputs and run completion checks, including a deliberately
bad validation-pass-1-team.json. Those tests pin the result boundary, not V's
matches. Do not rewrite their recordings just because V changed.
[K test/run-fixtures.ts: HUMANIZER_FAIL, HUMANIZER_ENVELOPE_BODY_ONLY,
HUMANIZER_TEMP_FILE_CLEANUP;
.claude/hooks/tests/scratch-writer-isolation.test.ts: writer cases;
B scripts/verify-validation-fixtures.py: anti_failures;
B scripts/verify-analysis-completion.ts;
.claude/hooks/tests/backlink-audit-spine.test.ts: completion deliberate-break cases]

F43. Historical contract-carrying recordings found include backlink-audit-spine
analysis-happy, analysis-v1-prior, analysis-second, analysis-prior-ask/{ask,reuse},
review-promote and B kit/fixtures/recordings/pass-two-review-notes/.
Their source report copies are in the probe. Relevant transcripts carry rule
reads and bespoke validators, rather than current shared-runner count results.
Client-voice, composition, schema, writer-proof and context-delivery transcripts
also mention humanizer through old context or skill listings. A mention alone
pins no executable counting behavior. I did not replay or rerecord any session.
[Transcript reference search and inspected tool-use excerpts F25/F33]

## 9. Binding decisions and related territory

F44. Binding: this chart's signposts Taken/Needs prioritize removing recurring
failure classes, repo-only work, live networks unchanged, fixes available to
networks in flight, per-call approval for paid proofs within the session cap,
and operator decisions on every blocking-rule change. This slot's stricter
limits forbid paid/external calls outright. Agent-latitude check-retirement
Taken 1.3 requires each blocking check to name its concrete prevented outcome
and one valid variation. Taken 2 requires human retirement decisions, not
automatic demotion. No evidence registry or presence checker is requested.
[issues/chart/humanizer-occurrence-count/forks/signposts.md: Taken, Needs;
issues/chart/agent-latitude/forks/check-retirement.md: Taken]

F45. Writer-checker-rule-source binds one owner per rule, no universal rule table,
by-kind instruction delivery, and this report's separation into its own chart.
Its numerical source-ownership choice is relevant if a rule survives, but its
satellite-specific refusal retirements do not settle this humanizer gate.
Client-voice-writing chose voice/source based writing and one defect review after
writing in all four lanes, deleting content-quality. It does not authorize
reinstating humanizer gates there. Closed humanizer-exemptions keeps blockquote
exemptions and intentional table scanning. Reversing that would reopen its D1-D3.
[Related CHART.md Forks taken/Off route;
issues/closed/content-authoring/humanizer-exemptions/plan.md: Decisions]

F46. Other locks checked: batch-library-selection concerns transport, not new
humanizer delivery; unnamed-verify-reds keeps full merge verify and makes test
retirement an operator choice. website-run-defects has no taken fork and calls
its unrelated `--` typography item not actionable. I found no authority there to
remove this gate. The separate report-validation/pass-two-review-notes behavior
is visible in B's current subroutine and completion checker. Its original chart
forks were not located/read, so changing note/completion requirements needs an
additional lock check before leaf writing.
[Named charts: Forks taken, Off route;
B anti-ai-smell.md: Pass 2 Contract, Implementation Notes;
B scripts/check-analysis-completion.ts]

F47. Lesson search: no humaniz-specific active lesson found. Relevant observed
mechanisms: expected results derived from the checker can validate uniformly
wrong behavior (2026-10-22), wrapper-only proof can miss caller behavior
(2026-10-10), historical determinism is not a compatibility contract
(2026-10-03), and last-leaf integration can hide independent checker drift
(2026-09-29). These support independent expected outcomes and actual caller
probes. They do not impose a new gate.
[learnings/LESSONS.md matched observations, not treated as rules]

## 10. Do these rules earn blocking authority?

D2. My answer is no for the nine current broad implementations as a set.
Several name a real bad outcome, but their fixtures mostly accept absence of
patterns rather than an ordinary valid variation containing them. They enforce
signals, not the described defects. A shared numeric correction is therefore
not automatically the right change. [F10-F23, F36, F40-F42]

| Rule | Concrete outcome it could prevent | Valid variation that should survive | Assessment of today's block |
|---|---|---|---|
| em-dash | Punctuation obscures a claim | A clear aside or approved quoted punctuation | Count does not establish obscurity. Retire recommended. |
| banned-words | Generic empty analysis replaces evidence | Literal landscape or repeated necessary technical vocabulary | Context-free substrings and nested hits do not earn it. |
| formulaic-sentences | Template shapes replace reasoning | A factual serves-as statement or necessary contrast | Presence of components is not the semantic structure. |
| promotional-tone | Unsupported praise presented as analysis | A specifically evidenced significant finding | Ignores its own evidence condition. |
| vague-attribution | Unsupported authority claim | Named dated study explaining what studies show | Source-citation owner should judge support. This adapter cannot. |
| hedging | Overqualification makes an audit unusable | Honest uncertainty required by incomplete evidence | No evidence/context check. |
| formatting-tells | Decoration makes a report hard to read | Real label-detail pair or Pros/Cons structure | The corrected probe rejects these valid cases. |
| chatbot-artifacts | Assistant reply leaks into finished copy | Normal prose containing certainly or where is a | Explicit assistant self-identification is useful to catch, broad literals fail precision. |
| knowledge-cutoff | Model limitation substitutes for evidence | As-of date on the actual source snapshot | Date prefix confuses provenance with model uncertainty. |

This is a review judgment grounded in the nine contract Detection lists,
V matchesForParagraph, and inspected copy F36, not a measured false-positive
rate or a claim of real production blocks. The no-pattern fixtures demonstrate
some accepted clean text, but not the meaningful variations above.

D3. The validator as a whole has not earned its present general blocking scope.
There is evidence for preventing explicit assistant self-description, and for
checking citations at the source boundary. There is no measured link here from
punctuation/vocabulary caps to report correctness. Existing audit pass-2 review
and operator report approval can judge prose. Changelog claims/link checks
protect factual provenance and links, but do NOT detect assistant residue.
I found no existing changelog model copy-review step to claim as a replacement.
[K run-dry-run.ts; B anti-ai-smell.md: Pass 2 Review Instructions;
backlink-portfolio-audit.md: Analysis -> Review]

D4. Simpler removal proposals, requiring operator choice:

- O1, recommended initial scope: delete the em-dash rule, adapter, dedicated
  fixtures, consistency id, and numeric/instruction references in both contract
  and audit instructions. Remove its Python em/ASCII-dash fixture detector and
  update exclusively dependent audit cases. Backlink advisory review/operator
  approval still catches unreadable prose. Changelog has no replacement wording
  gate, which means deliberately accepting model/operator judgment for this
  punctuation style signal. Claim/link/protection checks survive.
- O2: retire the seven density blocks together and their instruction/check
  machinery, retaining narrowly justified explicit assistant-leakage protection.
  This deletes more repeat-drift mechanisms but requires an operator decision on
  each rule and careful separation from citation support. No substitute blanket
  word-count or regex gate is proposed.
- O3: retire all humanizer blocking validation. This deletes CLI/runner/adapter
  plumbing, K wrapper and its exclusive tests, consistency fixtures and scripts,
  package entries, and audit pass-1 humanizer artifacts/instructions. Keep the
  body/splitter/types utilities used by proper-noun/render-ready checks, and keep
  audit source-citation and note/report binding. This leaves a real changelog
  assistant-residue coverage gap unless the operator accepts it or separately
  approves an existing-flow review. Do not promise current proofs remain green
  without updating their retired contracts.

Each proposal deletes the guard with the thing it exclusively guards.
Neither a density cap nor an exact format assertion is needed to preserve the
remaining evidence/links checks. O3's shared utility and audit boundary changes
make it materially larger than fixing or deleting one rule.
[Dependency inventory F24-F32, tests F38-F43; judgment under check-retirement]

## 11. Material forks and practitioner questions

O4. If the operator keeps em-dash blocking, define counting precisely and fix
that rule with independent accepted/rejected examples. A single-rule change
avoids strengthening six other defective detectors. Cost: shared pattern
semantics remain inconsistent unless the distinction is explicit. A generic
count fix changes all seven and inherits the valid-formatting regressions in
F36. Changing caps to preserve all old passes would hide the semantics change
and cannot be justified from the current calibration fixtures.
[V rule-runner.ts; C numeric Threshold derivation sections; local probe]

O5. Decide what counts: raw pattern occurrences, prose characters/formatting acts,
or semantic findings. Nonoverlapping literal counting solves F9 only. Markdown
parsing can exclude code/links but does not solve evidenced praise or source
resolution. Adding contextual code for each semantic pattern invites a larger
and still incomplete writing checker. Deletion removes that maintenance class.
[F11-F23]

O6. Decide runtime ownership if anything survives. Shared library and agent-built
audit validators currently differ. One existing owner should supply the kept
mechanical behavior to its real callers. Do not generate a universal rule table,
and do not make the audit agent invent numeric enforcement on every run.
This transport/ownership choice is downstream of which rules survive.
[F25, F29; writer-checker-rule-source Forks taken]

O7. Decide rollout separately from historical artifact editing. Apply agreed
framework behavior to new/in-flight work through the established update route.
Leave live networks unchanged. Recordings are historical evidence, not mutable
proofs to silently rewrite. Rerecord only if a consumer behavior actually changes
and after its separately approved call. The probe is not a reason to rewrite
35 files in lanes that do not invoke this gate. [Signposts Taken; F28/F37/F43]

Q1. What specific customer-visible failure has an em-dash count actually prevented,
and which valid punctuation style must a kept rule accept?

Q2. Is the intended change one rule's removal, all density blocks' retirement,
or a retained checker repair? The operator must decide changes to blocking.

Q3. Should genuine dated source statements remain prohibited by knowledge-cutoff,
or should the surviving outcome be explicit model-boundary leakage only?

Q4. Who owns unsupported-attribution judgment: source-citation validation or a
humanizer substring detector that cannot resolve sources?

Q5. If retaining any density rule, what is one unit: character, word occurrence,
phrase occurrence, bold span, sentence shape, or independently judged defect?
Do quoted content/code and very short paragraphs contribute to the denominator?

Q6. Does removal of the entire changelog humanizer intentionally accept its
assistant-residue gap, or is there already a review owner outside this checkout
that this map could not establish?

Q7. Which in-flight consumers currently carry the older framework and how does
their normal update reach them? No actual network migration was checked here.

## 12. Lifetime pitfalls and proposed split

R1. What stops contract and code disagreeing again? Nothing in today's numeric
consistency test checks semantics. If a rule survives, keep its mechanical
threshold/behavior in one existing owner and test the public result with
independently judged examples: repeated same pattern, accepted nonzero case,
threshold equality, per-paragraph-only and file-only breaches, plus its actual
exceptions. Inspect those examples at review. Do not derive expectations from
the checker or add prose-presence checks. If em-dash is deleted, its count/text
agreement problem disappears entirely. [F39-F41; lesson F47]

R2. What happens to previously passing copy? The blanket count fix makes 35 saved
Markdown files fail in the final corpus, all formatting. The em-only correction
adds zero observed failures. Neither proves future or external copy unaffected.
A kept stricter rule must expose actionable evidence to the real caller and
must not rewrite live sites or old recordings. K currently invokes `--quiet`,
so HUMANIZER_BLOCKED usually has an empty report message. This loses even the
existing match evidence at the production boundary. If a block survives, that
caller problem belongs in its bounded implementation outcome.
[K humanizer-wrapper.ts: runHumanizer; V run-validator.ts: quiet output; F35-F37]

R3. Other lifetime risks: substring overlap inflates totals; a short file can fail
on one perfectly valid pattern; ASCII word counting distorts other languages;
prose and Markdown syntax are conflated; skip/exempt denominators change density;
separate audit scripts drift; hardcoded nine-rule id lists frustrate deletion;
replaying old pass JSON does not prove fresh enforcement. Do not repair all
these as incidental cleanup in an em-dash leaf. Use them to decide whether the
gate deserves repair at all. [F3-F8, F12-F25, F41-F43]

D5. Proposed independently checkable outcomes, after the operator's rule decisions:

- A1. One em-dash retirement outcome, if O1: delete its blocking behavior,
  owned instruction text and exclusive proofs across V/C/B/K, preserve the
  remaining rules and external utility consumers, and show the real changelog
  flow still enforces claim/link failures. This is one cross-surface outcome,
  not separate code and docs leaves that can land out of sync.
- A2. If O4 instead: one retained-em-dash behavior outcome, with public CLI
  acceptance/rejection cases and real K caller evidence. This depends on the
  exact rule decision, including exceptions. Do not include other detectors'
  count strengthening by accident.
- A3. A distinct retirement/precision outcome for the other eight rules, grouped
  only where the operator chooses the same fate. Evidence for reviewing them is
  independent of A1/A2. Any shared-runner change depends on deciding their units
  and valid variations first. Whole-validator deletion supersedes A1/A2.
- A4. Audit runtime ownership/boundary change, only for surviving checks or O3.
  It depends on the retained rule set, preserves source-citation and advisory
  review semantics, and needs the original report-validation lock check F46.
  The shared TS count fix alone does not complete this outcome.
- A5. In-flight update proof, only if the chosen behavior needs propagation.
  Depends on the implementation and existing update ownership. It is not a
  rewrite of live networks or all historical recorded copy.

No implementation leaf is authorized by this map. My concrete recommendation
is A1/O1 first. The confirmed count bug does not justify strengthening a style
block that has not shown it prevents a concrete defect while accepting valid
writing. [F1-F2, F35-F37; signposts and check-retirement]

## Probe cleanup and limits

All free probe files, copied source, temporary Markdown and the node_modules
symlink were under `/tmp/humanizer-map-B-sbqm68d2`. That directory was deleted
before handoff. The map is the only repository file written by this slot.
No whole verification lane, paid recorder, outside call, git mutation, deployment
or network update ran. Existing unrelated working-tree changes were untouched.
