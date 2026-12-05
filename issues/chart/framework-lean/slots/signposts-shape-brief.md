# Brief: seed for akrogon, signposts that show where each answer leads (slots B, C and D)

You are a consultant seat for the chart-issues door (A). Your slot letter is in the prompt that pointed you here. Write blind: do not read other slots' returns for this brief.

## Operator, 2026-12-05, verbatim

"Before I answer, this gives me an idea. Even during the signposts, I need you to, in addition to effects, give me all of the pitfalls that will be avoided if we take certain routes. I want this to be a really crucial part of the framework where you actually tell me what my decision will move towards in the future. Because eventually I want to do everything in semi-autopilot mode if possible. Can you seed it into the Akrogon after you consult with the consultants on how to do this in the most elegant way so that the signpost phase, the questions, gives me the whole picture overview and even creates diagrams by default for every signpost question I answer? Something that is very simple and easy for me to understand, where the weight of the decision is known to me."

## What exists today

The chart-issues skill is akrogon's: source at /home/ivan/Work/infra/akrogon/skills/chart-issues/ (installed copy under ~/.akrogon/releases/). Read by named section:
- `SKILL.md` `## Open` (the signposts round paragraph and the needs sheet paragraph), `## Autopilot`.
- `assets/questions.md` top section (round shape, the drawings rule, "The signposts round is the one light exception to this shape": question, two or three options, a recommendation and what it steers; no research line; drawings only when options differ in something a person sees).
- `assets/autopilot.md` (Semi-autopilot: the operator answers the signposts once, A answers every fork after; A's pick names the signpost that decided it).
- `assets/shapes.md` (signposts record and copy rules).

An example round in the new spirit, written by hand today: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/signposts-semi-merged.md and A's printed rounds (each question listed "Affects" per chart; no pitfalls per route, no diagrams).

Akrogon's own rules for seeds and proofs: Tamdoma/akrogon#187 (core proof rule, tests only where they matter; a rule is proven by a small end-to-end case where possible). Seeds are filed with the seed-issue skill; a seed's Operator decision section holds only the operator's words, the design goes in a background section marked proposed.

## Task

Propose the most elegant change: fewest words added to the skill, nothing a script must judge (a script may check only presence and shape), no new machinery.

1. Where it lives (which section of which file; replace or extend the light exception) and the exact proposed text, under 200 words.
2. Per option, what the signposts round shows. Candidates: what it steers (forks per chart), pitfalls avoided by this route, where it leads in a year (the direction it moves the system), how reversible it is, the decision's weight. Pick the smallest set that gives "the whole picture" and "the weight of the decision", define each in one line, and say how weight is shown without a computed score (standing design forbids scores standing in for a model's choice; a count of steered forks or charts is a fact, not a score).
3. Diagram by default: one small text diagram per signpost question, fit for a terminal about 60 columns wide. Propose one fixed, simple form (for example options as branches leading to their outcomes and pitfalls), with a worked example for one of today's questions (S1 walk control or S2 unused parts in signposts-semi-merged.md). Say when, if ever, a diagram is skipped.
4. Semi-autopilot follow-through: should A's later fork picks cite the signpost and the pitfall it avoids, and should the pass-end account show the path taken against the signposts? Smallest form.
5. How the seed's Done when is proven (one small end-to-end case per #187, or reading only).
6. Risks: length (the operator reads at "explain like I'm 18" level), false precision, padding. How the form stays short.

## Research

One practitioner source from 2026-08 to 2026-12 on decision records or decision briefs that show consequences and reversibility to a decision maker (for example one-way and two-way doors, consequence sections in ADRs), with date, URL and the quoted line.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Name sections, never line ranges.

## Limits

Read-only except your return file. No paid model calls. Under 1,200 words.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/signposts-shape-<your slot letter>.md`. Codes: T1... for proposed text pieces, R1... for risks.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
