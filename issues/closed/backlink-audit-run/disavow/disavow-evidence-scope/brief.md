# Brief: disavow-evidence-scope

## What
Toxicity tiering and the disavow build become one deterministic builder reading `kit/disavow-rules/rules-adopted.yaml` and `kit/toxicity-rules/` as its only rule definitions. It adds an anchor-content Tier 3 rule, uses the exact source host for new candidates with a protected list, preserves prior lines, drops surge-alone justification, turns TLD review lines into comments, turns hosts the analysis agent marks as legitimate content in `analysis/disavow-legit-marks.json` (host, content class, reason) into review comments, labels each rendered line, lists `flagged_hosts` in the toxicity summary in `findings.json`, and the reports give upload advice from `disavow_justification`. Consumes: the spine test and capture script from backlink-audit-spine.

## Why
#228 items 2 and 5: on Robert's run 59 rows from 32 `.shop` hosts share one 393-character promotional anchor, 61 of 62 are `is_spam=true`, yet all sit in Tier 0 and 0 lines render. `rules-adopted.yaml:29-32` renders `domain:{tld_without_dot}` and :121 requires same-root corroboration, so root collapse can emit `domain:pages.dev` (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md:106,125,195`). No protected set exists (`prep/justification-gate.md:45`).

## Done-criteria
1. A Robert-shaped case (one normalized anchor of at least 200 characters on at least 10 distinct source hosts, not URL-only, with Ahrefs high or critical) renders disavow lines, each with a reason label.
2. Cases that each fail exactly one trigger predicate render no line: Ahrefs below high (syndicated release, directory description, widget), fewer than 10 distinct hosts, a URL-only anchor, or a vendor flag on content the anchor rule does not fire on.
3. A host meeting every trigger predicate that the agent marks as legitimate content (press release, directory listing, widget, vendor-flagged good content) appears only as a review comment with its reason, never as an uploadable line; an unmarked host meeting every predicate renders a labelled line.
4. Every new candidate line names its exact source host. `bad.pages.dev` never yields `domain:pages.dev`.
5. The manifest holds `protected_domains` (host, scope, reason) with the target host added automatically. A new candidate hitting it is left out with a recorded reason. A prior line is carried unchanged, and a prior line covering a protected host stops the cumulative build for operator correction.
6. A surge with no other evidence leaves `disavow_justification.status` not justified.
7. TLD review lines appear only as comments, absent from the normal and cumulative files.
8. The toxicity summary in `findings.json` lists `flagged_hosts`: the target's in-window Tier 1-3 exact hosts.
9. The reports state upload advice from `disavow_justification`: upload for a manual action or bought-link history, otherwise optional.
10. Changing a rule value in `rules-adopted.yaml` changes the builder's output with no code change.
11. In the replayed audit spine, the disavow builder runs for real on its upstream stage's output and its output feeds the next stage; the agent-run tiering and tail-build procedure in the two subroutines is deleted. The report stage is re-recorded with the new labels and advice.
