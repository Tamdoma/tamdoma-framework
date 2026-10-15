# Leaf review brief, Slot C

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-crawl-evidence (read CHART.md, needs.md and the Taken and Proof sections of forks/*.md). Your earlier fork notes and rebuttals are in slots/.

Review every draft leaf as the implementer who must build it, read-only against main. Draft tree: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/seo-crawl-evidence/ (EPIC.md, three ISSUE.md, and five leaves with brief.md, design.md, readiness.yaml, state.yaml).

Check:
1. Each done-criterion is checkable, matches the Taken answers, stays in the leaf's ownership, and names no test file, assertion or count.
2. Nothing forces a guess: owned surfaces, interfaces, file names, statuses, exclusions, and what each blocked-by leaf hands over.
3. The split and order: crawl-run-binding first, then schema-capture and page-speed-collect side by side, then schema-value-flags and page-speed-ranking. Say if a leaf should merge, split or reorder, with the reason.
4. Live parts: crawls share one Screaming Frog on the VPS; grants, cleanup, and the real PSI and CrUX calls. Does any criterion need an outside call or behaviour the recorded proofs do not cover?
5. The design choices a peer has not seen yet: upload of the committed profile into each run folder (schema-capture), the file-to-URL rule and the rule file (schema-value-flags), the slot statuses and holds (page-speed-collect), and error/warning/info for poor/needs-improvement/good (page-speed-ranking).
6. Anything on main the drafts contradict (cite path:line).

Return disagreements only, each with evidence and a concrete fix, to /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-crawl-evidence/slots/handoff-leaf-review-C.md. Write nothing else. Do not edit the drafts.
