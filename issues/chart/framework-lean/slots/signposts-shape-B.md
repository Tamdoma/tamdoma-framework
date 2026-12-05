# Signposts that show where each answer leads, slot B

2026-12-05. Read: akrogon `skills/chart-issues/SKILL.md` (`## Open`, `## Autopilot`), `assets/questions.md` (top section), `assets/autopilot.md`, `assets/shapes.md` (signposts record).

## 1. Where it lives and the text

The full round shape already has a "Pitfalls avoided" line, a "How to choose" line and drawings. The signposts round is the "one light exception" that strips them. So the change is to rewrite that one exception, not to add a part. Three edits, about 155 words together.

- T1 · `assets/questions.md`, replace the first sentence of the paragraph that starts "The signposts round is the one light exception":

  > The signposts round is the one light exception to this shape: each question carries the question, one sentence of context and one fenced text block about 60 columns wide, always shown. The block's first row holds the question code and `weight:` with the count of forks and charts the answer steers. Each of two or three options is a branch with its code, `(rec)` on one, and four rows of one line each: `leads` (where this route puts the system in a year), `avoids` (the trap it removes), `opens` (the trap it invites, or `nothing found`), `undo` (`free`, `costly after <named event>` or `one-way`). One `Steers:` line under the block names those forks per chart. The reply key and the challenge check stay; no research line.

- T2 · `assets/autopilot.md`, in "A recommendation names the signpost that decided it", add: "by option code, with the `avoids` or `opens` row it follows".
- T3 · `assets/autopilot.md`, in "The pass ends with one line per chart", add: "the signpost options its picks followed, each with a count, and any `opens` trap that showed up".
- `assets/shapes.md` needs no edit. The signposts record already keeps "the signposts questions, each with its options", so the block is stored verbatim and later picks can cite it.

## 2. What each option shows

Four rows, one line each. Nothing else per option.

- `leads` · the state of the system in about a year if this route is taken. It answers "what my decision will move towards".
- `avoids` · the pitfall this route removes. The operator's words: "all of the pitfalls that will be avoided".
- `opens` · the pitfall this route invites. Without it every route reads as benefit only.
- `undo` · how the answer is taken back: `free`, `costly after <named event>` or `one-way`. The event is named, so the operator sees until when the answer is cheap to change.

Dropped: a per-option "steers" row (the steered forks are the same for every option, so they sit once under the block) and "How to choose" (the four rows carry it).

Weight is shown by two facts, no score. The first is the count in the header, which equals the number of entries in the `Steers:` line, so a reader can check it. The second is the `undo` row. A question with a high count and a `one-way` option is a heavy one, and the operator sees why.

## 3. The diagram

One fixed form: the block is the question. It replaces the option bullets, so it is never skipped and no rule decides when to draw. ASCII only.

```text
S1 · What may walk control stop?  weight: 8 forks, 4 charts

 a (rec)  protections, approvals, phase order,
 |        missing inputs and outputs
 |   leads   a rule set you can read in one sitting
 |   avoids  wrong stops on wording (36-40 fleet stops)
 |   opens   a weak phase result is caught at review
 |   undo    free: one stop is added back by name
 |
 b        protections, approvals, phase order only
     leads   the same, minus the file checks
     avoids  also stops on a misnamed output file
     opens   the next phase starts on a missing file
     undo    costly after the rebuild's replays exist
```

Steers: lean-walk-control: who advances, effort evidence, log-form checks, the Read lease, completion codes. lean-deliverable-record: phase-end record. lean-check-classes: selection caller check. lean-tests: the locked walk-control tests.

Three small rules keep it readable. A row is one line. "the same" is allowed when an option does not differ on a row. A number appears only with a measured source.

## 4. Follow-through under semi-autopilot

- Yes to the citation (T2). A fork pick then reads "by S1a, avoids wrong stops on wording". The operator sees their own answer doing the work.
- Yes to the pass-end account, in one clause (T3): "signposts followed: S1a 3 picks, S6a 1. Showed up: S1a opens." The counts are facts. The "showed up" part is what tells the operator whether the forecasts were right. It is also the only check on false precision that needs no new step.
- No separate report, no new file.

## 5. Proving the seed's Done when

One small end-to-end case, kept as a record and not as a test (Tamdoma/akrogon#187). A door run under semi-autopilot on a throwaway repo with two short intakes. A reviewer reads four things:

- every signposts question shows the block with four labelled rows per option, no row over 60 columns
- the header count equals the entries in the `Steers:` line
- one later fork's Taken cites an option code and a row
- the pass-end line lists the options followed

Reading the skill text alone is not enough, because the change is text a model follows. No script judges the content. If a check is ever wanted, it reads presence and shape only.

In the seed, the Operator decision section holds only the operator's words. This design goes in a background section marked proposed.

## 6. Risks

- R1 · Length. Seven questions with three options are about 120 rows, against about 45 today. Held by: one line per row, at most three options, four to seven questions unchanged, and the block replacing the bullets and the steers prose.
- R2 · False precision. `leads` is a forecast. Held by: the round's opening paragraph says the rows are A's forecast, numbers need a source, and T3 reports traps that showed up.
- R3 · Padding. A row filled for the sake of the form misleads. Held by: `nothing found` and "the same" are valid rows.
- R4 · One-sided rows. A writes the recommendation and its pitfalls. Held by the exchange that already exists ("One consultant exchange adds missed angles first"): each consultant names one trap per recommended option, and it lands in `opens`.
- R5 · The form spreads to fork rounds. It should not. Fork rounds keep the full shape with research.

## Research

- S1 · Matthew Hansen, goat-flow decision record template, package version 1.19.0 published 2026-11-22 (npm registry), https://unpkg.com/@blundergoat/goat-flow@1.19.0/workflow/setup/reference/decisions-readme.md. Quote: "Whether this is a one-way or two-way door, plus rollback or revisit triggers." Every record there needs "at least one trade-off section". It supports the `undo` row with a named event.
- S2 · Duncan Davidson, O'Reilly Radar, 2026-10-02, https://www.oreilly.com/radar/coding-agents-love-decision-records/. Decision records help "as long as they don't turn every decision into a courtroom transcript". It supports R1.
