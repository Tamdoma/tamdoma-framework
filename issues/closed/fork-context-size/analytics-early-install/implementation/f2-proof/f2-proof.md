# F2 close-out proof — prose-executed analytics installs

Source revision: 8a46ba1b8e100f2d29d8d3baefad7f6fb0088e3f (worktree HEAD, unmodified).
Prose executed: worktree's own .claude/skills/dev-build-astro/subroutines/analytics/*.md, read literally and performed by hand against copied test/mpa-navigation fixture sites under .tmp-f2/<case>/. Integrations /.spec/... resolved relative to each case root. No tracked file changed; no commits.

Route order used everywhere: consent-lifecycle -> ga4-direct -> gtm -> apply-config.

## Results

| Case | Expected | Observed | Pass/Fail |
|---|---|---|---|
| P-install-ga4 | Analytics.astro (gtag.js) created; layout mounts once; sink ga4_measurement_id=G-F2PROOF123; apply-config checklist passes | All of the above; build exit 0; verify-analytics-id ok (id in dist), verify-consent-lifecycle ok | PASS |
| C1-missing-gtm | gtm installs; apply-config HALTs MISSING_ANALYTICS_ID naming file + gtm.container_public_id | gtm installed (ga4-direct self-ended first — prose order); HALT verbatim: "HALT: MISSING_ANALYTICS_ID: /.spec/shared/business/integrations/google-analytics.yaml requires gtm.container_public_id for container.type gtm."; no sink; build fails UNRESOLVED_IMPORT | PASS |
| C2-missing-ga4 | Same, naming ga4.measurement_id | ga4-direct installed; HALT verbatim: "... requires ga4.measurement_id for container.type ga4-direct."; no sink; build fails UNRESOLVED_IMPORT | PASS |
| C3-bound-offer | All four entries end "not applicable"; zero analytics writes | All four self-ended; find shows only input yaml files; no Analytics.astro/sink/offers output; layout diff empty; build clean; verifiers report "no analytics output" | PASS |
| N1 (deleted missing/empty halt) | Halt does not fire / divergent outcome | Divergent: surviving "malformed or denylisted" block still halts MISSING_ANALYTICS_ID but with the generic message — file path + {key}-for-{type} naming is gone. Proves the deleted block produces the discriminating message | PASS (divergence demonstrated) |
| N2 (guards: bound -> absent) | Entries no longer self-end; wrong install recorded | All entries proceeded despite bound offer_slug; ga4-direct installed component+layout, apply-config wrote sink, build ok, verifiers ok — analytics fully installed on a bound offer | PASS (wrong outcome demonstrated) |

## Deliberate-break demonstration

- N1 scratch diff (cases/N1/scratch-apply-config.diff) removes lines "IF resolved_public_id is missing or empty: / HALT: MISSING_ANALYTICS_ID: ... requires {integrations_key} for container.type {container.type}." C2 re-run under it loses the naming message (halts via the second block instead). N1 also surfaced doc ambiguity: undefined is simultaneously "missing", pattern-failing ("malformed"), and literally denylisted ('undefined' in DENYLIST) — the two halt blocks overlap for the missing-key case.
- N2 scratch diffs (cases/N2/scratch-*.diff) flip all four "When offer_slug is bound" guards to "absent". Bound-offer inputs then install fully — the no-op guarantee rests entirely on those four sentences; nothing downstream (verifiers included) re-checks offer_slug.

## Notable finding for the review thread

The halt only prevents the sink write. Provider entries run BEFORE apply-config in prose order, so C1/C2 leave a component + layout importing a sink that never gets written — astro build fails with UNRESOLVED_IMPORT. The halt catches the misconfiguration but cannot produce a buildable site; that is consistent with halt semantics (stop, don't ship), recorded here as observed behavior, not a defect.
