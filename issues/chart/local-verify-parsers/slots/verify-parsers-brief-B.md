# Brief: verify-parsers fork notes, slot B

You are consultant slot B for the chart-issues door (slot A) on chart local-verify-parsers, running on autopilot. Write blind notes per question: your own position, not a review of A.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence in the repository.

Note shape: follow section "Blind peer exchange" in /home/ivan/.claude/skills/chart-issues/assets/questions.md (the five parts of a returned peer file). Research tiers: section "Research" in the same file.

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-verify-parsers/INTAKE.md (sections Source: Tamdoma/tamdoma-framework#419, #420, #425, #428, #438 and Source: operator 2026-10-27T19:03Z). Repo root /home/ivan/Work/infra/tamdoma/framework, main at 4d6c1ff7f. Do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-verify-parsers/forks/ or other files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-verify-parsers/slots/.

## Questions


Q1 (#419). In a root checkout with no `--base` and no `AKROGON_BASE`, how does `schema-producer-gate.ts` get its base so `framework:verify:cheap` can pass, without the silent local-main fallback the 2026-10-10 lock forecloses?

Q2 (#420). How does `loadSpamSignals` in `build-disavow.ts` stop reading an empty detection list from a CRLF working-tree kit file, so the four backlink checks pass on that tree?

Q3 (#425). How do the three `verify-aliases.test.ts` staged-run fixtures run when the checkout path holds a space?

Q4 (#428). What splits satellite body prose into sentences in `verify-network.ts` `rawPageSentences`, so list markers, decimals and bare domains stop becoming cross-site "sentences"?

Q5 (#438). How does `batch-lane.ts sync` bind each `status:` line to its top-level `units:` record when a template unit carries a nested `members:` list of `- unit_id:` items?

### Carries

- Lock, merge-gate chart [cheap-checks.md](../../merge-gate/forks/cheap-checks.md) Taken 2a (operator 2026-10-10): "schema-producer-gate takes its base from AKROGON_BASE, or from an explicit `--base <ref>` for standalone runs. With neither, it fails and says which to supply. No silent fallback to local main. The resolved base is recorded in the gate's evidence." Foreclosed: 2b local main.
- Shared opening map: [map-merged.md](../../satellite-design-lane/slots/map-merged.md), systemic cause "handwritten parsers inferring structure from punctuation/indentation (#420, #428, #438)" (A,B), and the differing picks for #419, #428, #438.
- Operator values (INTAKE.md, 2026-10-27T19:03Z): lean toward removing code and bloated subsystems, faster, cheaper, better quality.


Return your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-verify-parsers/slots/verify-parsers-B.md
