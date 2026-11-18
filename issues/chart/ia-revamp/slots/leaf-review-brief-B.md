# Leaf draft review (slot B)

You review drafted leaf contracts as the implementer who will build them. Read only; write one file.

Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2a6e2c2c-fbec-47a6-aedf-7cd9add6587e/scratchpad/leaf-drafts/
- CHANGES.md first, then NEEDED-PROOFS.md
- keyword-intent-geo/ (new leaf), competition-read-skill/, ia-skill-revamp/, ia-page-detail-drop/, wireframe-evidence/, wireframe-skill-revamp/
- current versions to compare: /home/ivan/Work/infra/tamdoma/framework/issues/open/{ia-revamp,serp-wireframing}/<leaf>/

Source of truth: issues/chart/ia-revamp/forks/read-scope.md, sections "Final shape (revised)" and "Taken" (F1-F13, operator-confirmed). Do not reopen those decisions.

Operator rules: technical parts (scripts, subroutines, skill structure) must fit existing framework patterns and invent no new mechanisms. Never open any env file other than .env.example.

Check, with file:line evidence from the drafts and the real code (repo /home/ivan/Work/infra/tamdoma/framework, competition worktree /home/ivan/.akrogon/worktrees/framework/competition-read-skill):
1. A draft line that contradicts F1-F13 or misses one.
2. A named file, function, setting or command that does not exist or behaves differently.
3. A new mechanism where an existing pattern would do.
4. A done-criterion an implementer could not pass or would have to guess at.
5. The drafter's open items (in its report): F11 80-char path cut vs extension output limit; hub page query = main office head term; main office as offices[0] ordering; new geo_areas field on IA entries; rebase conflict with the competition branch; office_pause_seconds 300; geo_tasks_per_call 10. Give your pick for each, with reason.

Disagreements only. No praise, no restating agreement. Write to issues/chart/ia-revamp/slots/leaf-review-B.md, then report with: hc send t1xr "done B: leaf-review-B.md"
