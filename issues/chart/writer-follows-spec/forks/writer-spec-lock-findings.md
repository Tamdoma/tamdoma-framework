# #721 findings against the lock

## Question

Q1. Which findings against the #721 lock meet the Fix bar, and what replaces each locked line? Q2. What does the #721 leaf prove, and with which runs?

### Carries

Lock: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-721.md`. Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md` (4a proof tiers). Operator late message 2026-11-19: holes in decisions may be fought and replaced with better solutions.

## Findings

Opening map merged in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-merged.md` section K3, with each slot's evidence in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-{A,B,C,D}.md`.

Rebuttals: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-rebuttal-B.md`, `-C.md`, `-D.md`. Buffalo agent answers: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/buffalo-answers-1.md` (questions `buffalo-questions-1.md`).

- Buffalo Q4: the "never a cap" wording is operator-approved after the lock ("We need to loosen up those rules, so the page writing doesn't get suffocated", 2026-11-19), tested on a rodents pilot (674 to 1,984 body words). The ceiling is one competitor heading's median (`assemble-wireframes.ts:105-110`), and no later phase reads it.
- Local § 4 says "covers every `required_topics` entry as far as § 5 allows"; the lock quote lacks the last five words (B R8, D X7).
- `readSpec` throws on a malformed spec, aborting the whole run; the three passing fixtures carry no `seo.h1` (D X8).
- Buffalo agent will seed the local § 5 claim rules and the town-page rule as a new issue (Buffalo Q4); not in this session's handed list.

## Taken

A's pick under full autopilot, 2026-11-19 (signposts 2a, 4a; operator late message allows fighting holes in decisions). Corrections to the #721 lock, each A's under that message, each with the fact and consequence above:

1. core-contact copies phone, email, address and hours as written from `inputs.phone`, `inputs.email`, `inputs.address` and `inputs.hours`, the names its Input already lists, all used-when-present. Built as written, every framework contact unit would require `inputs.offices` and `inputs.conversion`, which no framework prep writes.
2. D1's "and stays within `word_ceiling` words when that is a number" is replaced by the operator-approved local sentences: a section has no paragraph limit and no word limit; `word_ceiling` is the usual length under one competitor heading, never a cap, and a section with several subjects runs past it. Built as written, a 30-word ceiling over 12 required links cannot be met.
3. D1 says "covers every `required_topics` entry as far as § 5 allows", as applied locally. The rest of the local § 5 rewrite stays with #712 and the Buffalo agent's coming seed; the town-page block stays with the place-pages chart.
4. Locked done-test reading: "all 18 spec sections" is met by a synthetic spec shaped like Buffalo's service specs with 18 sections (Buffalo service specs carry 6, 16 or 18). No client text enters the framework.
5. G1: a page whose spec has a `^hero(-|$)` first section and no `inputs.seo.h1`, or whose H1 differs from it, gets a `structure` finding on that page. It never throws. The fixtures gain `seo.h1`.
6. D5 deletes by heading, then checks no live pointer names a removed heading. D6 is anchored by text (now `SKILL.md:318-320`). G1 and the legal Step 2 land in one leaf. The rendered-worker criterion is read by the reviewing seat, never a grep gate.
7. Proof: script tests for G1; rendered workers for service, location, legal and contact units read by the reviewer; one bounded real write-batch run on the synthetic service spec and a `hero-minimal` legal spec (needs N1).

Rejected: landing D1 verbatim (fact 2); copying the local § 5 rewrite now (C; another issue's design); a required-input throw for `seo.h1` (one legacy spec would stop findings for every page).
Standing dissent: D wants "a section brief is not a record" in § 4 too (X7); answered by point 3, which removes the conflict without moving #712's definition.

### Correction 2026-11-19 (A's, after the final-shape check and seed #722; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

- Point 1 becomes: core-contact copies phone numbers from `inputs.offices` (written by prep from `facts/gbp-profiles.yaml`, owned by the status-pages leaf), and email, address and hours from `inputs.email`, `inputs.address` and `inputs.hours`, used when present. `inputs.conversion` is dropped: the framework has no record shape for it (B X5, D D4).
- Points 2 and 3 are now the operator's, by seed decision #722 decision 2 (`forks/seed-decision-722.md`): the D1 clause "and stays within `word_ceiling` words when that is a number" becomes "it covers every `required_topics` entry as far as § 5 allows". This leaf lands that clause. The T1 subject paragraph, § 5 (T2) and the `word_ceiling` comments land in the #722 leaf (`forks/claim-rule.md`).
- Point 5 addition: the retired-rules expectation that a slug-derived H1 gives no finding is superseded by G1 and flips on purpose, with its reason (D D6, C). G1 compares the H1 only when the hero marker is present; a missing hero marker stays the existing section-missing finding (C).
- Added: `kit/contracts.md`'s hero display-line rule exempts a `hero-minimal` hero, so the locked `hero-minimal` legal page needs no hook (#722 T8).

### Charting observation 2026-11-19 (A, framework 1b553644e)

Paid operation proof for the leaf's real write-batch run: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy` in a throwaway detached worktree at 1b553644e, operator's local Claude Code login (claude 2.1.327). Not run: the host's permission classifier denied the launch ("Destructive or Unwanted Actions"). The worktree was removed; nothing was recorded. A does not retry or route around it. Free part observed: `claude --version` 2.1.327. Limits: no model session launched, so the capture command, pin, dispatch and cleanup are unproven at this head. The leaf's real-run criteria wait for the operator's allowance of this launch (CHART.md `## Autopilot` wait line).

### Correction 2026-11-19, after the #718 leaf review (A's)

This leaf also owns prep's copy of `inputs.offices[]` (`{label, phone}`, forks/status-page-order.md correction after the leaf review) onto core-contact units, beside core-contact's read of it; status-pages-get-a-writer writes the custom-page copy, and whichever lands second keeps one instruction.

### Charting observation 2026-11-24 (A, framework cd021adb3d)

Free part only: `claude --version` answers 2.1.331; `capture-website.ts` still takes `--case <happy|stop|neutral|no-voc|no-voc-approved|refine|repair|rewrite|ecommerce>`; the committed `website/happy` recording's three sessions ran on claude-sonnet-5-5 at 2.0 USD total. Cleanup: none needed. Limits: no model session launched. The paid launch was not retried: N5 stays observed denied for this door session (merge-suite-truth signposts `## Needs`), so the capture command, pin, dispatch and cleanup remain unproven at this head.

## Charting proofs

Budget: one capture run, `capture-website.ts --case happy`, three sessions (prep, write-1, verify). The driver takes no budget parameter; each session is bounded by `session-trace.ts` `SESSION_TIMEOUT_MS` (1,800,000 ms). Reason: it is the smallest call that reaches the leaves' named operation (the capture command, the `PARENT` pin claude-sonnet-5-5 high, write-batch slot dispatch and the driver's cleanup); the committed happy recording took 358 s and 2.0 USD.

### Charting observation 2026-11-24, paid (A, framework 11baee480a, after N5 was supplied)

Command: `akrogon run-check --name wfs-capture-website-happy --holder /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/direct -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy`, run from a throwaway detached worktree at 11baee480a (`bun install --frozen-lockfile`). Identity: the operator's local Claude Code login (claude 2.1.331), no value read. Version: framework 11baee480a, akrogon release b39da300. Date: 2026-11-24T11:18Z-11:25Z. Result: exit 0. Every handoff validated (write-content, write-batch, test-verify); batch-lane sync "6 complete"; prep 189 s 0.87 USD, write-1 119 s 0.51 USD, verify 84 s 0.72 USD, case 393 s, 2.10 USD total. Log `direct/check-wfs-capture-website-happy-1795519390765-331412.log`. Cleanup: the driver's absence check printed case dir absent, evidence root absent and 0 trust entries; the recording it wrote into the throwaway worktree was discarded with `git worktree remove --force`, so no committed recording changed. Limits: it proves the host lets the leaf seat run the website capture driver at its pins with the standing grant's identity, the dispatch path and the cleanup at this head. It does not prove the leaves' new synthetic cases, the 18-section spec, the sibling pair or what the new instructions make the writer write.
