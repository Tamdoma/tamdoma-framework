# Rule-fate rebuttal B

Disagreements only, 2026-11-11. No new sources or other peer notes read.

## F56. Where slots differ 1: C SKILL.md

Line: "A leaves it: it is style advice, not a count and not a refusal ...
edit it only if a live step loads it as a mandatory instruction, which the
coverage file lists as not the case (`humanizer | no_libraries`)."

I maintain H12/R8: full 1a removes this rule's instruction text from C SKILL.md,
including section 14, its description entry and the full-example removal claim.
The skill's Your Task tells its reader to identify and rewrite the listed
patterns. Section 14 teaches em-dash removal. It is model instruction even
though it contains neither a numeric cap nor an executable refusal.
The upstream provenance comment does not establish a requirement to keep that
instruction. Preserve bibliography and unrelated punctuation/voice guidance.

The coverage row does not establish that no consumer loads C SKILL.md.
`no_libraries` describes the humanizer skill's own library-loading category,
not all consumers of that skill. My map F27 explicitly distinguished this
inventory from validator invocations. The merged claim overstates that evidence.

Sources already inspected: C SKILL.md, Your Task, section 14 and Full Example;
.claude/hooks/tests/context-loading-coverage.md, humanizer row;
rule-fate-B.md F48 H12/H20/H21/H26 and R8.

Useful advisory guidance may remain under the carry. If the operator explicitly
chooses to retain this particular dash-removal advice, record that narrower
instruction scope. It is not my recommendation for the full retirement in 1a.
The shared retirement inventory also omits C SKILL.md despite attributing the
H1-H18 inventory to B. Mark H12 disputed rather than presenting that list as
my complete list.

## F57. Where slots differ 2: script-side-only fallback

Line: "A ... would name the narrow form only as the fallback if the operator
declines the paid capture."

I reject making that an implicit fallback for 1a. Removing V/K enforcement while
retaining the audit's em-dash refusal is a different policy choice. The operator
would remove a changelog block but retain the same rule in audit instructions
and Python fixtures. It does not retire the rule across its owned surfaces.

Declining a paid call does not authorize that different blocking scope.
If offered, name it as a separate option and obtain the operator's explicit
pick. Without that pick, report the proof gap or use 1d. Do not silently reduce
an approved full retirement to code-only removal.

Evidence: K scripts/humanizer-wrapper.ts, runHumanizer selects the TS rules;
AUD subroutines/validation/anti-ai-smell.md, Pass 1 Contract and Procedure load
C's rules and HALT independently; AUD scripts/verify-validation-fixtures.py,
load_humanizer_rules and anti_failures retain a separate required id and dash
counter. These are distinct enforcement owners. My rule-fate-B.md R4 requires
the full-retirement holders to change together.

## F58. Evidence: the probe was not a complete retirement

Line tagged B: "a partial retirement turns the consistency script or the Python
checker red, a complete one keeps the retained V fixtures, the consistency
script, both collect-all tests and the Python fixtures green."

"A complete one" does not say what I wrote. F49 reports a temporary mechanism
probe that removed/retargeted the relevant executable and fixture dependencies.
It explicitly says it was not a complete proposed diff and did not exercise
all model-facing prose, K's pipeline or a whole verify lane.

Replace that phrase with "the temporary executable/fixture retirement probe".
The named passing results remain accurate. They establish no fresh model proof
and no completed end-to-end changelog proof.

Evidence: rule-fate-B.md F49; V verify-rule-consistency.ts, checkRule and
checkDriftFixture; V collect-all.test.ts, both tests; AUD
verify-validation-fixtures.py, load_humanizer_rules and anti_failures.
Those were the exercised temporary checks. K runHumanizer/runDryRun and a paid
validation session were not exercised by that retirement probe.

Where slots differ 3, deleting C exceptions.md: no disagreement.
