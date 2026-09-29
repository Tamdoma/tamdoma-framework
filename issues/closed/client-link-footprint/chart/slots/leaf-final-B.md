# Blocking findings · B

Checked the revised drafts and QI-O1/QJ on 2026-09-28. `skills/` means `.claude/skills/`.

## F1. The shutdown ownership names nonexistent files

`one-client-link` criterion 7 cites `skills/admin-satellite-network-decommission/scripts/link-resolution.ts` and `skills/dev-cf-pages-deploy/scripts/shutdown-core.ts:42-44`. Both reads returned “No such file or directory.” The live dependency design assigns version handling to the shutdown side but does not promise those filenames. Its interface is documented in `issues/open/legacy-route-retirement/repair-shutdown-deploy/design.md`, under Leaf architecture. Today's reader is in `skills/admin-satellite-network-decommission/scripts/teardown-core.ts:687-690`.

Replace criterion 7 and the matching ownership bullet:

> After repair-shutdown-deploy lands, extend its actual shutdown-side plan reader to accept 0.2.0. Own that reader, its schema handling and its tests within admin-satellite-network-decommission. Resolve every footer route and only the planned route of a home or rank site. Preserve the dependency's rejection of a requested route without a client link. Prove removal through the real shutdown operation for footer, home and rank plans. Use the dependency's delivered files rather than assuming link-resolution.ts or shutdown-core.ts exists.

## F2. Writer-phrased homepage anchors still lack an authoritative output

Earlier R4 remains unresolved for home sites. The stated reason only resolves footer anchors. Criterion 3 lets the writer phrase partial anchors, while the design says the plan is the single source of truth for what the link says. Live injection reads `client_link.anchor_text` at `skills/write-satellite-content/scripts/content-weaver-contract.ts:157-160,198-199`. Source parity requires that same text at `:256-261`. Finalization reconstructs it from the plan or brief at `scripts/finalize-network.ts:201-207`. The draft does not say how the writer's different phrase reaches those consumers without changing the deterministic plan.

Replace the interface paragraph and add this to criterion 3:

> The plan owns the destination, placement and anchor type. Branded and naked text comes from the plan. For a home-site partial anchor, the writer records the resolved text and its judgment in page evidence. Assembly uses that text, finalization records the emitted anchor, and parity checks compare against the resolved evidence and manifest. The deterministic plan is not rewritten by the writer. Own the page-evidence schema change. The partial-anchor fixture proves the writer's phrase survives assembly, finalization and verification when it differs from the page title and any planning suggestion.

## F3. The citation failure rules still reject the required rank referral

`readable-outbound-links` criterion 4 permits the client's rank-item website link, but criterion 5 unconditionally fails a provider website link or a provider link outside its recorded profile. That rejects the very link required by QJ. The provider-fact rule also needs a location for profile citations when the fact appears inside a rank item that must contain no hyperlink. The existing writer puts blurbs and dilutors in list entries at `skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:25-29`.

Replace the relevant part of criterion 5 and add the placement sentence to criterion 4:

> Exempt only the exact planned client referral in the client's first rank item on the site's root top-N page from the provider-profile-only rule. It must match the planned client destination. All other provider website links fail. No other rank item contains any hyperlink, including a profile citation, dilutor or internal source reference. Facts inside rank items use plain source labels bound to evidence, with linked profile source notes outside the rank list. Place planned dilutors outside rank items. Tests prove the planned client referral passes while the same website link in another item or paragraph fails.
