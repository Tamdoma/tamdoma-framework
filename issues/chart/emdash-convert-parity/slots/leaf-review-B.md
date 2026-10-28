1. **F1 — setup-doctor-truth: criterion 3 requires the wrong outward error type.** The draft design explicitly retains `cf-setup.ts:mapTransport`, which catches `CfTransportError` and throws `SetupHalt(PROVIDER_ACCESS_FAILED)`. `setup-core.ts:runSetup` recognizes that halt and writes its failure log. A focused call to the real `createCfSetupClient().listZones` with subprocess-local HTTP 403 fetch returned `SetupHalt`, code `PROVIDER_ACCESS_FAILED`, phase `connectors/cf-zone-list`, status 403. Exposing `CfTransportError` instead would contradict the design and bypass that existing log path.

   Replace brief criterion 3 with:

   > A failing later page, a page without `result_info`, and a page whose `result_info.total_pages` is not a positive integer each stop discovery through the existing `PROVIDER_ACCESS_FAILED` setup halt, mapped from `CfTransportError`. The failure identifies the zone-list operation and requested page and retains the received `result_info` or provider body. No partial zone list is returned and no `zone_discovery` pass item is written.

2. **F2 — convert-fit-parity: the absent-route binding has no proof criterion.** The Taken decision and draft design require a route absent from the captured map to emit no JSON-LD. Brief criterion 3 covers a *static route* with no JSON-LD, which can have an explicit empty map entry. It does not cover a missing key, including a CMS-created route. The standing-design rule requires consequential negative/edge cases to be criteria at charting. Existing `test/helpers/content-fixture.ts:setupContentFixture` patches the seed after write-profile, so the required runtime case needs no new machinery.

   Add this done-criterion:

   > A valid CMS page whose route has no key in the captured static route map emits no `application/ld+json`, even when other routes have captured blocks.

   Add this sentence to the design's Standing design interpretation:

   > Prove the absent-route criterion through the existing local EmDash runtime using a page added after the static route map was captured, and show a deliberate map-miss fallback to another route's graph makes the proof fail.
