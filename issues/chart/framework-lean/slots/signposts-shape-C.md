# Akrogon Seed Proposal: Signposts Shape — Slot C

Source inspected: `/home/ivan/Work/infra/akrogon/skills/chart-issues/{SKILL.md,assets/questions.md,assets/autopilot.md,assets/shapes.md}`, `/home/ivan/Work/infra/akrogon/tests/chart-shapes.test.ts`, and `issues/chart/framework-lean/slots/signposts-semi-merged.md`. Read-only; no paid calls.

## 1. Where It Lives & Exact Proposed Text (`T1`–`T3`, 170 words total)

Replace the light-exception sentence in place inside `assets/questions.md` (which already owns round shape, 60-column drawings, pitfalls-avoided, and ELI18 register), add two follow-through sentences in `assets/autopilot.md`, add one carry sentence in `assets/shapes.md`, and drop the single word `"light"` from `SKILL.md` (`## Open`, signposts paragraph). Zero new files, zero new scripts.

- **T1 (`assets/questions.md`, top section — replaces the first sentence of the signposts paragraph, 113 words):**
  > The signposts round replaces the research line with a whole-picture view of where each route leads: each question states its **Weight** (factual count of steered charts and forks, plus `one-way` or `two-way` reversibility — never a computed score), two or three options with a labelled recommendation, a default 60-column text branch diagram, and per option four one-line fields: **Steers** (named charts and forks), **Moves toward** (the future system shape), **Avoids** (traps this route removes and what removes them, never warnings), and **Undo** (how to reverse it, or why it cannot reverse cleanly). Skip the diagram only for a flat keep/drop table, naming why in one line. The reply key and challenge check stay.

- **T2 (`assets/autopilot.md`, top section & pass-end paragraph, 36 words):**
  > Under Semi-autopilot, each A pick cites the signpost code and avoided pitfall (`per S1a, avoids <trap>`). At pass end, print a compact **Path taken** block above the per-chart lines grouping forks steered under each signpost code.

- **T3 (`assets/shapes.md`, `forks/signposts.md` paragraph, 21 words):**
  > Under `## Taken`, keep each chosen option's **Avoids** line and diagram verbatim so later charts carry them without re-reading the round.

## 2. Per-Option Fields & Decision Weight

Smallest complete set (four one-line fields per option + one factual `Weight` line per question):

- **Weight (question header):** `<N> charts, <M> forks · <one-way | two-way>` — pure verifiable blast radius plus door type; no numeric score or rubric (honoring `standing-design.md`).
- **Steers (per option):** Concrete `<chart>: <fork>` list reshaped by picking this route.
- **Moves toward (per option):** Plain-English future system direction this choice builds toward (structural state, not a guessed 12-month forecast).
- **Avoids (per option):** Each real trap removed by this route and what removes it (part of the option, probe, done-criterion, or operator step); unremoved traps stay as the option's cost, never warnings.
- **Undo (per option):** Exact exit path (e.g., `two-way: restore git tag`) or why exit compounds (`one-way: consumer state schema changes`).

## 3. Default 60-Column Diagram & Worked Example

**Fixed form:** One fenced `text` tree directly after the option bullets, max 60 columns wide, no ASCII boxes (boxes wrap and waste space). Root line holds the question title and factual weight; each option branch (`├─` / `└─`) carries at most three indented lines: `->` target state, `avoids:` removed traps, and `undo:` or `cost:`.

**When skipped:** Only for a flat keep/drop/strike checklist table (such as `S3`/`N1`) where a tree duplicates the table — print `Diagram skipped: flat keep/drop table.` in one line.

**Worked example (`S1` walk control from `signposts-semi-merged.md`, max line 53 cols):**

```text
S1 Walk control (3 charts, 8 forks · one-way)
 ├─ 1a (rec) Advance-only + N3/approval/order hooks
 │   -> Thin core; model decides quality and effort
 │   avoids: log-form loops (36-40 stops), twin state
 │   undo: one-way (rebuilds state schema)
 └─ 1b Rebuild current hook enforcement cleanly
     -> Same rule surface, fewer hook bugs
     avoids: mid-walk behavior drift
     cost: keeps form stops and transcript scraper
```

## 4. Semi-Autopilot Follow-Through

- **Per fork pick (`T2`):** Append one clause to A's signpost citation in `## Taken` and `CHART.md` `## Autopilot` (`per S1a, avoids log-form loops`). Adds ~6 words and lets the operator verify A stayed on the trap-avoiding route.
- **At pass end (`T2`):** Print a compact **Path taken** block above the existing one-line-per-chart pass-end summary — one line per signpost code (`S1a -> lean-walk-control/{advance,effort}, lean-deliverable-record/outbox`). No prose recap and no new file.

## 5. Seed `Done when` Proof (`Tamdoma/akrogon#187`)

No brittle regex or wording test. Prove the seed with **one small end-to-end charting case** (recorded in the leaf report, no permanent test file unless `tests/chart-shapes.test.ts` adds a purely structural `<= 60`-column width check on the example diagram): run a 2-question signposts round on a minimal fixture intake (one route fork like `S1` + one flat strike table like `S3`) and confirm:
1. Question header prints factual `Weight` with no computed score; every option prints the four one-line fields (`Steers`, `Moves toward`, `Avoids`, `Undo`).
2. `S1` prints a `<= 60`-column branch diagram; `S3` prints the one-line skip reason.
3. Answering `1a 2a` writes chosen **Avoids** and diagram verbatim under `forks/signposts.md` `## Taken`, and one Semi-autopilot fork pick prints `per S1a, avoids ...` plus the pass-end **Path taken** line.

*(Seed filing note: keep the operator's verbatim 2026-12-05 quote alone in `## Operator decision`, placing `T1`–`T3` and Sections 2–5 in `## Background (proposed)`.)*

## 6. Risks (`R1`–`R4`) & Keeping It Short

- **R1 · Wall-of-text bloat (breaks ELI18 clarity):** Seven questions x 3 options x 4 lines + diagrams can balloon past a screenful. *Guard:* Enforce strict one-line fields (one short sentence max), cap diagrams at 4 lines per option (`<= 60` cols), and keep `Weight` once per question rather than per option.
- **R2 · False precision ("in a year" guesses or disguised scores):** Made-up timelines or `High (9/10)` weights mislead the operator. *Guard:* Ban scores and date forecasts in `T1`; report only verifiable counts (`<N> charts, <M> forks`), concrete `one-way`/`two-way` undo steps, and structural direction.
- **R3 · Padding `Avoids` with generic warnings:** Turns traps into "watch out for X" fluff. *Guard:* Reuse `questions.md`'s existing rule — list only traps removed by that option with their mechanism; unremoved traps sit as `cost:`.
- **R4 · Useless diagrams on checklists:** Forcing trees onto N1-style strike tables adds noise. *Guard:* Explicit single escape hatch for flat keep/drop tables with a one-line skip note.

## Research

- **Ricardo Vano**, *"Architecture Decision Records for Executive Stakeholders"*, *TalkingTech*, **2026-09-22**, `https://www.talkingtech.online/articles/architecture-decision-records-for-executive-stakeholders`:
  > "Lead with reversibility. Executives manage risk portfolios. The most useful question is not 'is this the best architecture?' but 'how expensive is it to undo?' A two-way-door decision can be delegated and made quickly. A one-way-door decision deserves review and a written record."
  - Grounds putting factual `one-way`/`two-way` reversibility in the question `Weight` header and exact exit cost in each option's `Undo` line, so the operator sees decision weight immediately in Semi-autopilot.
