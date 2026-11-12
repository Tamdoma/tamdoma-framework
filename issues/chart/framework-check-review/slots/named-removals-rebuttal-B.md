# Rebuttal B: named-removals

2026-11-11. Disagreements below, including the three requested answers.
No other slot's blind notes were read. No paid/outside call or Git write.
One free probe used a new directory outside the repo and was deleted.
Only this return file was written in the repository.

## R1. Q3: I do not accept the proposed mechanism

The two stated costs do not describe its whole loss. It admits an actual
launch of the original named script, without copying or hiding its filename.

The proposed pattern is:

/\b(bun|node)\b[^;&|\n]*select-mockup\.ts/

A counterexample has this form:

bun -e 'const note = ";"; const result = Bun.spawnSync([process.execPath, "/absolute/path/select-mockup.ts", "select", "variant.html", "--words", "pick", "--variants-dir", "/absolute/variants"]); process.exit(result.exitCode);'

The semicolon inside the quoted JavaScript is not a Bash command separator.
It stops the regex's match anyway. The later spawn uses process.execPath,
so there is no second lowercase bun/node word to rescue the match.
The old filename predicate refuses this form. The proposed predicate does not.
The same launch can carry import instead of select and the ordinary real CLI
arguments. This is distinct from the two costs disclosed in the merged file.

Free probe, 2026-11-11: I wrote a harmless select-mockup.ts under
/tmp/selection-rule-rebuttal-0ha7jg6i that prints LAUNCHED. A bun -e program
with the quoted semicolon launched it through Bun.spawnSync(process.execPath).
Result: old match true, proposed match false, exit 0, stdout LAUNCHED.
No real selector or repository mutation was executed. The directory was removed.

Code evidence: H/pretool/pretool-bash-lease.ts main has the original filename
predicate. W/scripts/select-mockup.ts main dispatches select/import to
runSelect/runImport; admitSelected writes the selection. No independent
caller-identity guard was established there.

The cheaper existing protection boundary is to retain main's current refusal
until a supported repair actually preserves known launch refusals. That keeps
false read refusals, which is why it is temporary, not a completed repair.
I have not found a cheaper complete replacement that distinguishes arbitrary
shell programs. Do not claim another regex patch establishes that boundary.

A print-only launch string staying refused could be an explicitly accepted
bounded cost. Copying the script being newly permitted also needs explicit
operator acceptance as a protection loss. Neither accepts this additional
ordinary launch hole. My 3a remains repair intent, not endorsement of this
pattern or its leaf readiness. Remove the (A,B) attribution from the proposed
mechanism/two-cost contract until that distinction is reflected.

## R2. Q1: recommend both places with paid proof, preserve the explicit gap choice

Yes to recommending removal in both places with the one named capture:

bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts

Yes to changelog-only as a free, narrower policy choice. State that the audit
continues enforcing the rules. Declining spend is not consent to that scope.

Offer a third choice, both places without a paid capture, only as an explicit
operator exception to the fresh-proof obligation, with the gap stated. It is
already option 3b in the parked humanizer fork. Do not silently discard that
choice, or imply the agent can take it while claiming the normal proof rule
was satisfied. If the operator chooses it, old sessions remain history and
nothing claims current audit model behavior was proven.

Evidence: named-removals-B.md Q1 R2/R3 and M1; the parked
humanizer-occurrence-count/forks/rule-fate.md Question 3; the standing design's
recorded-output/fresh-model-input line, already read in the blind exchange.
The capture driver explicitly supplies anti-ai-smell.md and the humanizer
index to its model session. No paid call was made here.

One attribution correction: I wrote that no dedicated changelog capture or
affected changelog recording was found, not that no such recording exists.
Replace the stronger absence claim tagged (B) with that bounded finding.

Also keep humanizer-contract/SKILL.md on the duty-text trace. My blind notes
included its relevant directions. The merged audit-holder list omits it and
leaves the parked dash-advice question separate. That question must remain an
explicit pending decision or be answered here. Whole-family retirement does
not silently settle whether that model-facing file remains optional advice.

## R3. Q7: disclosure is fine, the default contract rewrite is not settled

Naming the mismatch in one informational line without asking Q7 does not
break the check-retirement rule. It changes no refusal and can clearly say
the rule was left unchanged.

I disagree with the additional plan to correct the contract line in
skill-deps-remnant unless the operator objects. That chooses the hard scanner
as the intended policy without establishing which side is wrong. Silence
should not settle that duty-text decision or expand another leaf's scope.

Evidence: W/skill-shape-contract.md SKILL.md Ownership explicitly calls the
recommended size guideline a pressure signal, not a functional limit, and
says obligations do not disappear to satisfy a line budget.
H/scripts/scan-skill-shape.ts checkSize blocks above its limit.
The conflict alone does not prove the contract is the defective side.
The keep-test and "a rule a chart touches first earns its place" carries apply
before rewriting the rule's instruction text as well.

Keep both unchanged while reporting the mismatch. If its origin/intent is
established, return the actual correction to the appropriate owner, naming
any policy decision needed. This is not an objection to the one-line notice.
