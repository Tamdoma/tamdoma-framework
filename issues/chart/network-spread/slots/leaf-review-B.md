# Slot B leaf review

Paths are relative to the repository root unless absolute.

## heading-floor-scale

F1. Criterion 2 needs to distinguish missing affected bodies from missing peer bodies.
- Draft: issues/chart/network-spread/slots/leaf-draft/heading-floor-scale/brief.md:14 promises that a missing body is reported rather than silently dropped, without limiting this to affected sites.
- Existing contract: .claude/skills/write-satellite-content/scripts/verify-network.ts:1328 explicitly permits missing/unreadable peer content to contribute nothing. The missing-page finding is in affected-page checking at :522-527. The leaf owns only the heading floor and its call site (draft design.md:21).
- Correction: require the existing missing-page refusal for an affected carrier, and separately prove that missing peer content contributes no invented headings or peer repairs. Do not accidentally replace the read-only peer contract.

## directions-variety-axes

F2. The criteria can pass while both new fields are dropped before site-design receives them.
- Draft: issues/chart/network-spread/slots/leaf-draft/directions-variety-axes/brief.md:5 promises delivery to site-design, but :13-15 only require checker cases, rule agreement and copied fixtures.
- Actual boundary: .claude/skills/design-satellite-homepage/scripts/design-prep.ts:625-630 constructs the designer spec from direction/kinds. The fixture spine bypasses that boundary and copies packages directly (.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:789-796).
- Correction: add a deterministic handoff criterion proving each site's declared values reach the real designer inputs, including repair. If adding spec keys, include check-design-instructions.ts in ownership: its SITE_KEYS at :23 and refusal at :103-105 reject undeclared keys. A changed model output is not required.

F3. The frozen-network compatibility promise has a known counterexample, not just an investigation left for planning.
- Draft: issues/chart/network-spread/slots/leaf-draft/directions-variety-axes/design.md:23 says frozen networks are not migrated and asks to confirm the gate only reruns after an operator redesign.
- Code: .claude/skills/design-satellite-homepage/scripts/design-prep.ts:477-480 validates the entire directions file and emits plan repair before reading operator_named_sites at :484-485 or selecting site work at :520-529. Existing directions without the new required fields therefore enter plan repair on ordinary prep.
- Correction: settle the intended existing-network behavior and give it an acceptance criterion. The current code cannot support the stated compatibility claim unchanged.

## directions-variety-axes and package-text-repeat

F4. Both ownership lists omit the existing shared rule definition and repair-side consumer.
- Drafts: issues/chart/network-spread/slots/leaf-draft/directions-variety-axes/design.md:21 and issues/chart/network-spread/slots/leaf-draft/package-text-repeat/design.md:18 name the CLI and writer changes, but omit .claude/skills/_shared/libraries/site-design.ts and the repair rule block.
- Existing mechanism: site-design.ts:147 defines sitePackageRules and :178 exports SITE_PACKAGE_RULES. .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts:51-67 requires both units/site-design.md and repairs/site-design-repair.md to carry that rule block. The agreement already has coverage at test/design-instructions.test.ts:49-70 under the same skill.
- Correction: explicitly own and reuse this rule definition for pinning and sentence-repeat refusals, keeping both consumers in agreement. Adding an isolated writer rule duplicates the existing mechanism.

## package-text-repeat

F5. Clarify the proposed sentence-helper reuse and cover the template surface.
- Draft: issues/chart/network-spread/slots/leaf-draft/package-text-repeat/design.md:14 proposes reusing the exported sentence split/normalization, while brief.md:13 exercises only footer-to-footer repetition despite :5 covering page templates too.
- Wrong helper for this surface: .claude/skills/write-satellite-content/scripts/verify-network.ts:1170-1172 strips entire footer elements before splitting, and exported pageSentences at :1191-1194 calls it. Reusing it for package HTML loses the reported footer sentence. normalizeSentence at :1200-1201 does not have that exclusion.
- Correction: distinguish reusable normalization from body-only extraction, and require the same literal sentence to be caught across a template and sibling chrome, including inline HTML around its words. This proves the declared package surface rather than only one footer representation.
