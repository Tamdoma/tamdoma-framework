# N1 — deliberate-break: missing/empty halt block deleted

Scratch doc set: .tmp-f2/N1/scratch-docs/ (copied from worktree docs, unedited worktree originals). Applied diff in scratch-apply-config.diff: deleted

    IF resolved_public_id is missing or empty:
      HALT: MISSING_ANALYTICS_ID: /.spec/shared/business/integrations/google-analytics.yaml requires {integrations_key} for container.type {container.type}.

Re-ran C2 inputs (ga4-direct config; ga4.measurement_id absent) against the scratch prose.

## Observed
- consent-lifecycle, ga4-direct ran as in C2 (component + layout written — retained here).
- apply-config: resolution gives resolved_public_id = undefined. With the first block deleted, the SURVIVING second block still halts: "malformed or denylisted" is true — undefined fails the GA4 pattern and the denylist contains the literal 'undefined' entry.

HALT OUTPUT (verbatim, scratch prose):
HALT: MISSING_ANALYTICS_ID: Real public analytics ID required for ga4.measurement_id. Validity is defined in .claude/skills/dev-build-astro/scripts/analytics-id-rules.js.

## Divergence vs C2
- The run still halts (brief's "halt does not fire" expectation is not literal — the second block backstops), but the deleted block's unique output is lost: no file path, no {key}-for-{container.type} naming. C2's discriminating message comes only from the deleted block; this run proves it.
- Build still fails on the unwritten sink ([UNRESOLVED_IMPORT], build.log).
- Ambiguity recorded: "malformed" is undefined-as-not-matching-pattern under the literal reading (analytics-id-rules.js governs validity per the prose itself).
