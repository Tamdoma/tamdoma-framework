# Chart: analytics-setup

## Destination
Analytics setup receives operator consent decisions as one confirmed privacy-context record, and documentation lookups pick their source by recorded identity with honest version labels, use a web search when the installed version is unestablished, and every lookup agent has WebSearch and WebFetch. CTA click tracking (#149) is held, see Held scope.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `analytics-setup` (sources #148, #150):
  - `privacy-context-record`, blocked-by none
  - `lookup-tools-webfetch`, blocked-by none
  - `docs-source-identity`, blocked-by `lookup-tools-webfetch`

## Held scope

- Issue `cta-click-tracking` (#149) with leaves `cta-click-coverage` (blocked-by verifier-boundaries `dist-root-binding`) and `gtm-managed-reconcile` is not handed off.
- Reason: operator A1 2026-10-06, "no testing on GTM, we'll test it live later". Both leaves call the Tag Manager API or load a real container, the proof rule has no waiver, so they wait for the live GTM test to record that proof.
- The Taken decisions in [Click trigger type](forks/click-targets.md) stay valid for that later handoff. #149 stays open on GitHub until then.

## Forks taken
- [Consent and operator inputs](forks/consent-inputs.md): one privacy-context record from info-gathering for all website build blueprints (and the landing page), read by analytics and legal pages (1a); Clarity choice in the same record (2a); goals only from conversion.md (3b).
- [Click trigger type](forks/click-targets.md): clicks on any part of the action count (1a); no navigation wait (2a); census on every page plus one click per test class (3a); managed triggers updated in place with change list and read-back (19b).
- [Documentation library identity](forks/docs-identity.md): agent picks the source with a recorded reason, no ID table (1a); honest version labels then a normal web search (2); wrong matches never become evidence (3a); WebFetch unbanned and helpers get lookup tools (20b).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-07
