# Rebuttal B: wrong-stops merged notes

Slot B, 2026-12-04. Disagreements only. Read: `slots/wrong-stops-merged.md`.

## Q1 Checkout guard

- D1 · Option (b) "keep as decided: 131 stops continue" contradicts the fork's own text. `forks/wrong-stops.md` question 1 says "Settled: fix the cause". Change: if the operator is asked (D's framing), the question is a yes or no on narrowing the 2026-10-10 sentence to scripts. Option (b) is dropped.
- D2 · "`ensureSpecExists()` moved after parsing and limited to the project" is listed as a pitfall fix without the failure it removes. `infrastructure/ensure-spec-exists.ts` resolves through `resolveInRepo` and `rootSpecDir`, so once the hook entry binds the session root it already lands in the session project. Change: state the failure that remains after the bind, or drop the move.
- Origin, right stops, rejected options, proof: none.

## Q2 fork-scratch

- D3 · Option (a) names the wrong catchers. `worker-write-scope` and `declared-output-window` judge a deliverable's path and window. The #51 failure is one fork's scratch content replaced by another's, then copied to a correct deliverable path. Neither check reads content. Change: (a) says "catcher for #51: none in the framework, the start notice prevents it".
- D4 · A catcher candidate is missing. The host Write tool refuses to overwrite an existing file the caller has not read (this session's Write tool description: "Overwriting an existing file you haven't Read will fail"). If that holds for forks, it catches #51's shape for Write with no framework code. Change: the headless probe that tests the start notice also tests this, in the same run: fork X writes a root file, fork Y writes the same name without reading it. Record refused or allowed.
- D5 · A's move, "(a) with the start notice when the probe passes", has no branch for a failed probe. No skill text mentions the scratchpad today (`grep -rn scratchpad .claude/skills/*/SKILL.md .claude/skills/_shared` returns nothing), so the notice is the only delivery. Change: the round states both branches. My pick on a failed notice probe: (a) still, if D4's host refusal holds. If both fail, (c) as it stands, because then nothing prevents or catches #51.
- D6 · (c)'s cost is understated as "3 of 26". My local count is 24 of 64 rows aimed at a parent-named place: 18 in named folders (`out/`, `facts/`, `reviews/`) and 6 in one parent agent's folder `acedcc5f99ec95559/` (`jq` on the four ledgers, my notes F6). Change: (c) carries both numbers with their sources.
- D7 · The self-edit trap is attributed to C alone. My notes state it as the cost of my own option, and I accept A's move off (b) for that reason. Change: attribution (B, C).
- N3, proof: none.

## Q3 spec-path malformed lane

- D8 · "Typo and category-first branches … become advice (C)" should not be offered. Advice is a warn-only check, and classes 1a deleted seven of those today. Also the two branches have no record: 0 rows across the five local ledgers carry "Known structured-path typo" or "Category-first" (`jq` over the five `.git/tamdoma-blocks.jsonl` files). Change: both branches are left untouched and out of this leaf.
- D9 · "Readers by pattern: `logs/` only (C)" is stated as settled while the pitfall line still asks the leaf to trace readers. My grep found non-test code that names `context` or `deliverables` and lists a directory: `contracts-verify.ts`, `ensure-spec-exists.ts`, proof recorders under `.claude/workflow/scripts/`. I did not trace them. Change: mark the line "C traced, B's grep hits unresolved", and keep the trace as a done-criterion.
- Options, catcher, proof: none.

## Q4 selection-writer

- D10 · A's reason for leaving (b), that it "repeats K1, which all four rejected under the lock's own test", applies to (a) as well. The current match fails the same test. The regex is `/(select-mockup|approve-checkpoint)\.ts/` (`pretool/pretool-bash-lease.ts`), and bun runs a script named without its extension: a scratch file `probe-main.ts` printed "ran" for `bun probe-main`, `bun ./probe-main` and `bun run ./probe-main` (free local probe, file removed). So a fork's `bun .claude/workflow/scripts/select-mockup select …` passes today. Change: the round states that no option here keeps every known launch refused, including (a). The options then differ only on false stops and on work done here.
- D11 · With D10 stated, I accept (a) plus the walk-control line as A's pick, on one condition: the line has a named destination. Change: fork `wrong-stops` Taken records a carry into lean-walk-control with the done-criterion "a fork launch of `select-mockup.ts`, with and without the extension, is refused by the script when no operator stamp exists, and the hook branch is deleted in the same leaf". Without the carry, (a) is a keep with no end date.
- D12 · (a)'s cost should be a total, not a rate. 12 local rows since the lock in 21 days (`jq`, `ts > 2026-11-13T15:10:28Z`, five ledgers). Change: the option says "about 4 a week until lean-walk-control lands".
- D13 · N3 wording. The merged line says the hook "is its only guard" for selection. After D10 the row should read: selection has no reliable guard today. Extensionless launches pass, and the Bash hook passes on a crash.
- Proof: under (a) nothing changes here, so the proof list (recorded commands, launch forms, bypass forms) moves to the lean-walk-control leaf. Change: say so.

## Research added

None.
