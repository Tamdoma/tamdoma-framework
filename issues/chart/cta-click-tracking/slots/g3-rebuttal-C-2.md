# G3 rebuttal C: disagreements only

Evidence key: T1 is binding operator text. T2 is live source read 2026-10-25 and undated in the file. T3 is the unverified issue report dated 2026-10-05 in INTAKE.md.

## F1 The shared drift pitfall in Q1 cannot happen as stated
- Evidence: T2, `serialize-gtm-import.js` functions `partitionOfferResources` and `normalizedDesiredForCompare`. Only names exempt through `isExemptFromOfferName` reach the before export comparison. Click triggers are emitted before that check.
- Change: remove the claim that expansion must run before `SHARED_BASE_DRIFT` comparison. Keep a shared drift test only as a general regression test.

## F2 Q1 understates the cost of serializer only expansion
- Evidence: T1, `click-targets.md` section Taken, operator 2026-10-06. The click set uses the resolved selector and live containers are read back. T1, INTAKE.md section Scope, operator 2026-10-25. Manual import is the current path.
- Change: do not frame raw desired state as only a future API cost. Name every current reader of desired state and show none treats the raw selector as the live selector. If one does, expansion belongs in desired state or that reader must use the import file.

## F3 Q1 claims coverage that the live serializer shape does not yet give
- Evidence: T2, `serialize-gtm-import.js` functions `buildGtmImport` and `buildOfferImport`. There are two trigger paths and no trigger transform today. `transformTag` exists for tags only. T2, `goal-to-gtm.md` section Process still gives raw selectors and Just Links flags set to true.
- Change: state the exact shared code point used by both import paths. Drop the claim of no model facing text change while `goal-to-gtm.md` still needs the flag change named later in Q1.

## F4 Q2 local proof does not prove GTM firing and 3a is not settled by inference
- Evidence: T1, `click-targets.md` section Taken, operator 2026-10-06. Proof 3a requires a real container and pending pre handoff proof stays pending. T1, INTAKE.md operator quotes 2026-10-25 ask for the issues fixed and closed and do not name a waiver of 3a.
- Change: label `Element.matches` as proof of selector text only. The merged notes reject a local harness because it covers our selector and not GTM. That same limit applies here. Present holding 3a as an operator release from a binding closure gate, not as a settled default.

## F5 The invalid selector and idempotent tests in Q2 are not implementable as written
- Evidence: T1, `click-targets.md` section Taken, operator 2026-10-06 requires invalid branches rejected. T2, `serialize-gtm-import.js` is a plain Node script using `fs`, `path`, and local rules. It has no DOM and no CSS selector parser.
- Change: name the validation method and its limits before making refusal a done criterion. Test an already expanded desired state as input. Feeding serializer output back in tests a shape the serializer does not read.

## F6 Q3 turns one hard coded event into a data driven handler without defining the data
- Evidence: T2, `ga4-direct.md` section Add Custom Event Handlers. The live snippet hard codes `cta_click`, `[data-track-cta]`, and the `cta_location` and `cta_text` parameters. Its inline script receives only `debug` through `define:vars`.
- Change: define how `tracking.custom_events` enters the inline script and where each event name and parameter set comes from. Define build time refusal for a bad selector, since `closest` would throw in the page and stop later events. Define overlap rules before claiming once per activation across events.

## F7 Two off route dismissals are stated as facts without the named evidence
- Evidence: T2, `goal-to-gtm.md` section Process generates `customEvent` triggers for dataLayer goals. T1, `click-targets.md` section Taken, operator 2026-10-06 gives the reason to make the fix reach live containers. T3, INTAKE.md reports the live Stopsol undercount from 2026-10-05.
- Change: scope the dataLayer claim to configs actually checked, or add that check. For Stopsol, name who regenerates the import file and which GTM import conflict choice updates the same named trigger in place.

## Q1 Material question the notes miss
- After serializer only expansion, which artifact is the source of truth for the resolved selector used by census, read back, drift checks, and reimport of an existing container.
- Change: answer Q1 before choosing the expansion owner. The answer can change the owner choice in merged Q1 and the closure claim in merged Q2.
