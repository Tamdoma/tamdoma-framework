# Brief: package-chrome-freshness

## What

`_shared/libraries/build-record.ts` `currentBuildInputHashes` hashes `04-content/chrome.json` for package sites instead of pinning the `chrome` slot to EMPTY_SHA256. `staleBuildInputs` skips `chrome` for a package site whose record holds EMPTY_SHA256 there, since such records were written with the pinned value regardless of the file. Non-package behaviour is unchanged.

## Why

Package renderers read chrome.json for nav routes, labels and the menu label today, and the next renderer (leaf `package-output-signatures`) also builds the 404 from it, yet a chrome.json edit leaves a package build fresh, so approval and deploy accept a build that no longer matches its inputs. A bare restore would mark every existing package build stale at once, and approval (`resolve-gate.ts` `SATELLITE_APPROVAL_BUILD_INPUTS_STALE`), deploy preflight (`STALE_BUILD_DETECTED`) and snapshot rebuild (`SNAPSHOT_SOURCE_CHANGED`) would halt on networks nobody changed. A record holding EMPTY_SHA256 for `chrome` (written before the change, or by a build without chrome.json) stays exempt until the next build that has chrome.json; every such build records the real hash.

## Done-criteria

1. A package site built after the change records the sha256 of its `04-content/chrome.json` in `input_hashes.chrome`, and editing only chrome.json afterwards makes `staleBuildInputs` report `chrome`.
2. A package site whose existing record holds EMPTY_SHA256 for `chrome` and whose chrome.json exists reports no stale inputs when nothing else changed.
3. A non-package site keeps today's behaviour: a recorded EMPTY_SHA256 `chrome` with a chrome.json present reports `chrome`, and a chrome-only edit after its build reports `chrome`.
