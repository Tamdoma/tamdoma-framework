# Final-shape check B

HEAD: `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`.

## 1. content-prep-forecast

**F13. The recorded-outcome location is wrong, and the forecast must retain
the network's request scope.**

The brief and design put recorded outcomes in the site's real folder.
Today `prepare-briefs.ts::main` calls
`unfinishedUnits(artifactRoot, {units: requestUnits, ...})`, where
`artifactRoot` is the network root. `unit-outcomes.ts::outcomesPath` returns
`<manifestDir>/unit-outcomes.json`. The store therefore lives at
`<network_root>/unit-outcomes.json`, not beneath `<site_id>`.
Bodies and page evidence do live beneath each site.

The same call uses the whole network's unit list. `requestIdFor` hashes that
list, so a changed page inventory on site-2 can invalidate the request used
for an otherwise unchanged site-1. A site-local request identity would give
the wrong forecast even if it read the right store.

Correct the outcome-store location and make the interface retain the full
projected network request while returning per-site results. Its changed-plan
proof should include an unchanged sibling whose completion is affected by
the other site's inventory change. These surfaces are already owned by the
new leaf. No further leaf is needed.

## 2. Separate earlier forecast leaf

2: no disagreement.

## 3. Scratch staging for the proposed plan

3: no disagreement.

## 4. Remaining corrections

**F11, remaining qualification.** `replan-walk` criterion 7 now handles a
no-op replan, but still says any changed “plan file” requires deploy refusal.
It must say a changed **hashed render input**.

`network-plan.ts::planSites` publishes `01-persona/persona-log.json` as one
of its plan files. `_shared/libraries/build-record.ts::currentBuildInputHashes`
does not hash that log. A replan changing only the log leaves the build
fresh. Requiring refusal in that case would still need the event tracking
the fork excluded. Qualify the changed-file arm to an input the existing
freshness check actually covers.

F1–F6, F9, F10 and F12 corrections: no disagreement.

Read-only source inspection only. No new probe or temporary file was created.
