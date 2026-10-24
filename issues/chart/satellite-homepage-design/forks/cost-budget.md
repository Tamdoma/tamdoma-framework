# Cost budget

## Question

Q6. What does designing a network cost, what ends repair attempts, and how is the first delivery proven before a full network runs?

### Carries

- variety-gate D16, upgrade-path D21. Opening map K7.

## Findings

- Rendered review runs on `claude-opus-5-5` at medium effort (`.claude/skills/test-rendered-satellite-batch/SKILL.md:9-10`). (A, inspected 2026-10-23)
- No inspected design procedure records a measured per-site cost or time (B map D6). (B)
- Final-leaf integration exposed renderer defects visible only in a browser (`learnings/LESSONS.md:120`). (B)

Options:

- O1. One design unit per site plus one network plan, no creative call on unchanged rebuilds, record real spend and time per site, and at most one design repair round per site per review before the site is reported to the operator as blocked.
- O2. Unbounded repair until the reviewer passes.
- O3. Three variants per site with an operator choice.

## Taken

A's pick (autopilot, 2026-10-23): O1.

Reason: cost lands only on first design and on named repairs, and a single repair round bounds spend while a site that still fails goes to a person instead of looping. O3 triples spend and adds a human step the operator did not ask for.

Rejected: O2 has no spend bound. O3 as above.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B7 and B8 in `../slots/leaves-review-B.md`): the run stays on two sites with the approved launches. Site-1 is designed by the model, site-2 first carries a planted look-alike (site-1's composition, CSS and fonts bound to site-2's content with a distinct palette so the unchanged build and design-system audit pass, hand-written negative input, no launch), the review should name the pair, site-2 gets the one repair as the second design, both homepages are rebuilt and recaptured, and the re-review must clear the pair (B final check N1, N2). This gives one known-unacceptable and one known-acceptable case at size two. The review's judgement at the 10-site target size stays unproven and is reported, narrowed here because the operator allowed one paid test. Operator confirmed 2026-10-23 after the handoff (O1, "o1"): one two-site test, the 10-site size stays unproven. This resolves B final check B8. The run moves to a fifth leaf, `homepage-chain-recording` (split D26 note).

Binding decisions:

- D23. Spend and elapsed time for the plan, each site unit and each repair are recorded in the network's files.
- D24. The design manifest carries a revision number. A site gets one paid repair per revision: the repair raises the revision once, and its re-review, a resume or a re-entry spends nothing new. A site still named after that repair is reported to the operator as blocked with the reviewer's reasons, and only the operator naming the site for redesign opens a new allowance. (B rebuttal B5)
- D25. Operator 2026-10-23: "how much will these tests cost? just do one test". One paid test in total: a single real run on a throwaway two-site network (display copy, network plan, two designs, build, network review), done in `network-variety-review` after the other leaves land. Every other leaf proves its work with recorded fixtures and no paid launch. Charting adds one short `claude -p --model claude-opus-5-5` call to prove the launch command. Estimate at $4/$20 per million input/output tokens (claude-api skill pricing table, cached 2026-10-06): about $3 to $10 for the run, up to about $15 if a repair round runs, and cents for the charting call. Labelled an estimate; no measured case exists.

Consultant rebuttal: B5 (`../slots/forks-rebuttal-B.md`) accepted into D24.

Consultant dissent: none. B asked what budget should end repairs (map D6) and gave no number.

## Proofs

- P1. Paid launch command (2026-10-23, operator grant "yes, go" 2026-10-23). Command: `claude -p --model claude-opus-5-5 --output-format json "Reply with the single word: ok"`, run from the session scratchpad. Identity: this machine's logged-in Claude Code CLI (credential source not inspected, the check was denied by the operator's permission settings), the identity the leaves' `claude -p` runs use. Version: Claude Code 2.1.309. Observed: `result` "ok", `is_error` false, one turn, `modelUsage` key `claude-opus-5-5`, `total_cost_usd` 0.15, 1.3 s. Cleanup: the output file was deleted; the call creates no remote resource. Limits: proves the launch flags, model id and JSON cost field. It does not prove a design unit's tools, length or cost, which the one D25 run measures. The $0.15 floor per session (startup context) raises the D25 estimate's floor by about $1 for its roughly six sessions.
