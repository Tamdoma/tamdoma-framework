# Map brief: lean-tests (slots B and C)

You are a consultant seat for the chart-issues door (A) on repo /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the prompt that pointed you here. Work alone and blind: do not read any other slot's map for this chart (files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/ other than this brief) until you have written yours.

## Task

Write an independent territory map for the chart `lean-tests`: chart 3 of 13 in a session making the framework leaner. Its job: the test estate and the merge verify. The operator wants the main proof to be a small set of fast, cheap headless end-to-end tests; deterministic tests only where they decide something objective (lint, types, schemas, yes/no facts), kept to a minimum; wording and source-shape pins gone; big fixtures shrunk; the 26 frozen satellite renderer versions taken out of verify while the renderers and pins stay (split 3a); full verify at merge stays (4a). Digital twins (fake versions of outside services) only where needed, so tokens are not wasted on unimportant cases.

The map covers, proportional to the work: the material forks (decisions that change what gets built), the questions a practitioner who has cut a large agent-written test suite down to a few end-to-end tests would ask, and pitfalls over the work's lifetime, including what each option could break or invite later and not only now. Ground every claim in inspected surfaces (file path, record, command output). For each fork give options, your recommendation with reason and cost, and the evidence.

Questions you should at least settle a position on (you may find others more important):

1. Which few end-to-end tests make the kept set? What does "headless end-to-end" mean for this framework (a blueprint walk driven by a script with recorded model answers, a live model run, a spine replay), which existing spine and replay tests already are that, and which important outcomes have none today? What does each cost in minutes and tokens?
2. Recorded transcripts and big fixtures (shared map X5: B dedupes and trims by script and replaces recorded service answers with seeded fakes; C trims to under 15 MB keeping one replay per spine; A replaces them with outcome-and-invariant goldens). Which, and how is a recording kept reproducible once models change? Note that walk-control replays must survive until the lean-walk-control rebuild.
3. Which test classes go by rule, approved once (for example wording pins, source-shape pins, self-tests repeating a `bun test`, tests of parts already deleted, proof-runner checks), and which deterministic tests stay as objective checks? How does a cut name what still catches the failure (signposts 3a)?
4. Test wiring: 188 `test*` package scripts, verify lanes `cheap`, `core-lane-*`, `rest-*`; `verify-aliases`; `issues/config.yaml` `checks` and `merge_checks`. Collapse to roots found by folder, or keep named scripts? What does akrogon require?
5. Why is merge verify red on first run about half the time (fix-loop baseline below), which share is flaky tests versus real breaks, and which leaf of this chart removes the biggest share? `akrogon flaky` lists font-gate browser tests, capture goto wait and `test:variant-parity`.
6. Digital twins: which outside services do tests touch (DataForSEO, Google APIs, Cloudflare, browser and Chrome, model CLIs), which already have fakes or fixtures, and where would a twin pay for itself under the operator's "only when needed"?
7. Regrowth: earlier charts (`suite-regrowth`, `suite-reshape`, `test-cost`, `verify-speed`) cut tests before and they grew back. What stops that this time, and which part of it belongs to akrogon (a separate repo, /home/ivan/Work/infra/akrogon: seeds there, not leaves here, per signposts 8a)?

## Context you may read

- Operator words, verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/INTAKE.md (sections `## Source: ...`, especially the eleventh and twelfth messages and the X post transcription).
- This chart's intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/INTAKE.md.
- Session locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/signposts.md (sections `## Taken`, `## Needs`). Binding: 3a proof levels (proofs are records, not new permanent tests); 4a with the deterministic-code rule and the eleventh-message correction; 8a carries (this repo only, seeds into akrogon; fix forward; one implementation per job; delete legacy with no live caller).
- Split: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/split.md (section `## Taken`).
- Shared opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/map-merged.md (whole file; it is short).
- Practitioner research already gathered for the session: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/practitioners-B.md (section `### Tests and evals`), practitioners-C.md (section `## 4. Test and eval estates`), practitioners-C-2.md (whole file).
- Fix-loop baseline: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/baseline/fix-loop.md (whole file).
- Constraint from lean-scoreboard: the step-bench reuses `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` and `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`; a cut there keeps the bench jobs running or moves them with them.
- Live surfaces: the repo itself (`package.json`, `.claude/hooks/tests/`, test files under `.claude/skills/` and `.claude/workflow/`, `bunfig.toml`); `issues/config.yaml`; `issues/verify-runs.jsonl` (per-test durations, rerun failures with names since 2026-11-12), `issues/timings.jsonl`, `issues/merge-attempts.jsonl`; `learnings/LESSONS.md` and `learnings/history/`; earlier charts under `issues/chart/` and closed leaves under `issues/closed/`; the akrogon repo /home/ivan/Work/infra/akrogon (read-only).

## Research

The operator asked for practitioner research from the last 3 to 4 months (roughly August to December 2026) for each question: named people or teams with a track record who cut agent-era test suites, ran headless end-to-end tests or digital twins, or fixed CI red rates, in case studies, talks or first-hand posts. No listicles, affiliate pages or AI summaries. Start from the session's practitioner files above and add only what they lack for this chart's questions. Name who, why they are worth hearing, where they agree or disagree, and what conditions flip their advice. If you find nothing stronger, say which searches you ran.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Limits

Read-only: change no file except your return file. Run no paid model calls. Do not run `framework:verify` or any full test lane; a single small test file run with `bun test <path>` is allowed when it settles a fact.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/map-<your slot letter>.md` (map-B.md for slot B, map-C.md for slot C). Plain words, short sentences, every claim with its source path or command. Keep it under about 6,000 words.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
