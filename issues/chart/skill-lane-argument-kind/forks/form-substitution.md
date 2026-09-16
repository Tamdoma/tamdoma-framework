# Does the Skill dispatch lane substitute $ARGUMENTS in shell blocks?

## Question
Q1: #6 claims the Skill-tool lane never substitutes braced `${ARGUMENTS#/}`; #11's guard relies on it. Measure once, on both lanes, before touching 80 files: does the installed host substitute bare and braced forms inside `!` blocks and in body text when invoked via `/command` and via the Skill tool?

### Carries
- argument-kind-contract taken: the settled design uses bare `$ARGUMENTS` in one injection call for handoff skills and body substitution for positional skills. This measurement confirms the design works, it does not reopen it.
- Claude Code docs (retrieved 2026-09-15, skills#pass-arguments-to-skills): `$ARGUMENTS` is substituted in skill text, and appended when no placeholder exists. Shell injection is a separate host feature. Installed-host preprocessing order is not verified.

## Findings
- (A) `_template/SKILL.md:137` uses braced form, `:140` passes bare form to inject-context. #6's discriminator ("arch-create-ia uses bare and runs") is false at HEAD (`:183` braced).
- (B) The seed's `|| true` guard would suppress a real cat failure as well as an intentional skip. Test matrix: empty positional input, name input, valid repo-relative and marker-rooted handoffs, missing intended handoff, malformed existing file.
- Pitfall (both): an 80-file + template + 2-hook sweep with the wrong form breaks every dispatch at startup.
- No live result yet. Scratch skill for the measurement is discarded after.
- (both, round 2) Not a design fork once argument-kind is taken. It is acceptance validation of the replacement, owned by the fixer per disposition.md: verify on direct command and Skill-tool dispatch with positional, valid, missing and malformed handoff inputs. A helper-script test alone cannot prove host substitution.

## Taken
Settled by disposition.md (operator lock, 2026-09-15): verification belongs to the fixer. No operator answer needed. Foreclosed: charting a measurement leaf.
