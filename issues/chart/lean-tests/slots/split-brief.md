# Split brief: lean-tests leaf tree (slots B and C, blind)

Every fork of chart lean-tests is now taken. Propose, independently, the leaf tree the chart hands off, plus the evidence the handoff review needs. Work alone: do not read another slot's split return.

## Read

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/CHART.md
- Every file in /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/ (each `## Taken` is binding; signposts.md `## Needs` lists pending operator rows N1, N3, N5, N6, N7, N8)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/INTAKE.md
- Your own earlier returns in /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/ (cut-B.md or cut-C.md, last-B.md or last-C.md) as your own measurements
- Process text, by section: /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Handoff tree`, `## Leaf files`, `## Preflight and validation`; /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (whole, short)
- The repo at /home/ivan/Work/infra/tamdoma/framework (main checkout, read only)

Reading rule: read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Constraints

- Read only on the repo. Scripts you write go under /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/split-<your letter>-scripts/ so A can rerun them. No paid model runs. Never open, print or write `.env` or `.env.*`.
- Known order (B and C agreed, taken in wiring 1a): verify-aliases unlock, spine trims, class leaf (cut-rule step 1, alone), area audit leaves (step 2, parallel), one collapse leaf last.
- Akrogon #187 is not landed: briefs state proofs as records, never new permanent tests beyond the new technical-SEO spine and the brake checks the forks name.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/split-<your letter>.md with these parts:

1. Tree. Owner shape (one issue or an epic with issues), every slug (lowercase hyphenated, unique against /home/ivan/Work/infra/tamdoma/framework/issues/open and issues/closed), and per leaf: What in two sentences, owned folders and `package.json` lines, `blocked-by` with the output it consumes and why it is a real dependency, three to six done-criteria as observable results (no test file, assertion or test count; no `merge_checks` command), and whether it needs a paid or live run.
2. Area partition for the step-2 audit leaves: each leaf's folders, file and line counts measured on today's main, and where each of these lands: rescued flaky tests (flaky 1a), emdash test-by-test check (flaky 2), custom runners (wiring 2a), fixture trims (fixtures 2a), Formspark runner and its checks (kept-set 2a), walk-control and N1-pending exclusions (cut-rule 2a).
3. Class-leaf approval package (cut-rule 1a: the operator approves predicates, counts and samples once at handoff), computed on main HEAD (name the SHA): each class's script-checkable predicate, file count and line count, risk-flagged files moved out with the flag, and a seeded 10-file sample per class with your verdict per file (label right or wrong, one-line reason). Give the script path and seed.
4. Pre-existing key parts the done-criteria rest on (existing checkers, recordings, runner behavior such as Bun failing on zero matching tests, the merge-base diff verify needs for the path-triggered renderer sweep) and the smallest free observation for each; run the free ones and record command, result and limits.
5. Pitfalls over the work's lifetime and what removes each (a part of the tree, a done-criterion, a probe, or a named operator step).
6. Any question the split raises that only the operator can answer, or "none".

When done, run: hc send t4vv "done <your letter>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/split-<your letter>.md"
