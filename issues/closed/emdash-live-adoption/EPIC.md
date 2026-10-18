# Epic: emdash-live-adoption

- [preflight-transition](preflight-transition/ISSUE.md): EmDash launch preflight leaves the deploy config unchanged until prep, so a failed conversion leaves a static site static (#232 part)
- adoption-candidate (held): dedicated adoption blueprint and isolated candidate Worker (#232), blocked by emdash-launch fresh-bringup, launch-recovery and d1-location
- adoption-cutover (held): final-origin build, domain ownership move, rollback and retirement (#232), blocked by adoption-candidate, waiting on a live grant
