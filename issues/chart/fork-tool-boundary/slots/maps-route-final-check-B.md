# maps-route: final-shape check B

2026-11-08. One defect.

F1. The rerun guard tests an intermediate acquisition artifact rather than successful provider completion. Taken:31 resumes provider work when observations lack Maps read records. Taken:33 then claims this makes the existing rerun recover. Once search writes new observations containing those records, that condition is false even if the provider build never succeeded.

Concrete case: valid frozen pools and legacy providers exist. The repaired search writes complete read records, including a legitimate `no_listing` for the client or a profile with zero reviews and null rating. The existing `build-providers.ts` `rankGeography` halts `CLIENT_NOT_RANKABLE` before writing new providers. On the next invocation, pools still pass and observations now have records, so the stated preflight can complete without repeating the halt or replacing the stale providers. An interruption between writing observations and building providers has the same gap even when all observations are rankable. This is not the explicitly excluded case of an operator rejecting a successfully rebuilt dossier.

Require the preflight's successful early return to depend on successful, current provider output under the new contract. For example, run the existing provider build from validated observations before completing the provider-recovery path, and propagate its halt. Presence of read records alone must not mean recovery is complete. The verification should cover a rerun after acquisition succeeded but freezing failed or never ran.

The complete-read/null rules, worker-driven connector choice, bounded `no_listing` meaning and pending success proof contain no further defect. No new browser or paid probes were run.
