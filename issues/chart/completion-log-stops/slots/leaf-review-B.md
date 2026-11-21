# Leaf review B: completion-log-stops

Slot B, 2026-11-19. Disagreements only. Paths are on framework main.

## apply-change-skeleton-in-context

- D1, criterion 3 cites a check I cannot find. No script in `hooks:verify:core` (`package.json:198`) renders every apply-change route for fit. Fit is judged per handoff at render time (`context-pages.ts:93-132`), and an over-limit render exits 1. Consequence: the criterion passes without proving anything. Restate it as: the criterion 1 renders exit 0.
- D2, the interface line gives the injected section the title `## Subroutine: <id>`. The wrapper already renders as `## Subroutine: targeted/apply-change` (`context-build.ts:330-334`). Consequence: two sections with one title, and `inject-context.test.ts:364` cannot tell them apart. The plan needs a distinct title, as formspark has (`context-build.ts:342`).
- Settled, "match on file text or frontmatter": file text. The wrappers' frontmatter has no pointer field (`write-content/subroutines/targeted/apply-change.md:1-19`), and wrapper edits are excluded.
- Settled, context-delivery: it re-hashes the page bodies found in the child's own prompt against the fingerprint lines in that prompt (`context-delivery.ts:143-145`, `178`). It reads no stored render. Recorded transcripts keep passing.

## positional-fork-completion

- D3, criterion 2's "unverified effort still returns blocked" may be unreachable for the #738 case. With no dispatch record, `effort` is null and `effortEligible` is true (`skill-completion.ts:396`). A pinned recordless positional run has its effort judged before completion is called, and a mismatch never calls it (`pretool-skill.ts:181-193`). `subagentstop-skill.ts:100-101` returns when no dispatch binds to the agent. Consequence: the implementer cannot build that fixture until the plan names which path printed #738's notice and whether a positional fork holds a dispatch record. I could not settle this. Make it the first plan step, and make the effort clause conditional on a record existing.
- Settled, killed fork: `skillFailure` is set in one place, the Skill tool-failure hook (`posttool-failure-skill.ts:96`). A fork that ends without a tool failure carries none. The stated cost is real.
- Settled, `result.log` readers: only `formatCompletionNotice` (`skill-completion.ts:179`, `181`). No other non-test file reads it.

## halt-outranks-residue

- D4, owned surface contradicts the brief. The design owns "the gate-skip reason order (around :348-352)". That string is the reason written into skipped-check triage records (`skill-completion.ts:359-361`). The brief says "Triage filing does not change". Consequence: built as designed, the triage record text changes. Remove that line from Owned.
- Settled, accepted residue plus a HALT line: main already reports HALT. An excused residue skips the log-failure arm and falls to the signal arm (`skill-completion.ts:417-419`). No change needed, one fixture.

## provision-pause-halt-codes

- D5, criterion 3 tests another leaf's surface. `matchHaltSignal` matches any line starting `HALT:` and knows no codes (`halt-signal.ts:11-14`). The fixture passes or fails only on halt-outranks-residue's reorder, and repeats that leaf's criterion 1. Consequence: this leaf's done state depends on nothing it builds. Move the `REVIEW_EVIDENCE_MISSING` case to halt-outranks-residue, which is where the "real halts still block" mechanism lives, and drop criterion 3 here. The blocked-by edge then has no consumer and can go.
- D6, the design's "no parity check exists" is wrong. `verify-connector-fixtures.ts:1389` fails when any code in `CONNECTOR_HALT_CODES` is missing from SKILL.md, and `test:lens-connector` runs it (`package.json:51`). It covers one direction only (list to table). Criterion 4 should name that check instead of the whole suite. The table-to-list direction stays a reviewer read.

## apply-change-rerecord

- D7, criterion 3 ("no Read of the shared file") is a script check on model behavior with no one-right-answer source. A worker that reads the file anyway does nothing wrong. Keep only "the skeleton is in the first prompt".
- D8, criterion 2 checks an "empty `## Affected Files` section" in the log body. The contract says body headings are ignored (`log-facts.ts:494`). Consequence: a format check on model prose. Keep "changes no file" (the diff) and criterion 1's facts.
