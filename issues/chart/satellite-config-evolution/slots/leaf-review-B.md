# Leaf contract review B

2026-10-19. Reviewed the supplied scratchpad drafts against Taken and framework `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`. Disagreements only.

## legacy-config-compat

**R1: Restoring all four retired properties as strings prevents criterion 1 from passing.** The design's Schema paragraph says the four keys return as optional strings. `page_inventory_freshness_threshold_days` was an integer. Restore each property's historical type and constraints, with the agreed optional/deprecated status. A string freshness threshold would still reject the frozen historical config.

Evidence: `better-than-training`, checked 2026-10-19, `git show dda95eaaa^:.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`, `properties.drip_cadence.properties.page_inventory_freshness_threshold_days` is `{ "type": "integer", "minimum": 1, "default": 30 }`. Draft `legacy-config-compat/design.md`, Leaf architecture, Schema paragraph, conflicts with draft brief criterion 1.

**R2: The claimed inline-policy producer is incorrect.** The design says `init.ts` writes new configs and must “keep writing the inline list ... never the legacy path.” `runInit` does not generate a cadence policy. It preserves the supplied cadence block while adding hosting assignments. Do not require it to convert an accepted legacy config implicitly. State that current examples/config-authoring inputs remain inline, and initialization preserves the supplied supported policy representation.

Evidence: `better-than-training`, checked 2026-10-19, `.claude/skills/arch-plan-satellite-network/scripts/init.ts`, `runInit`, clones the supplied config at `:232`, updates hosting fields, and writes it at `:275`; it contains no assignment to either ban-policy field. `operator`, checked 2026-10-19, fork Taken 1 forbids rewriting/defaulting/deleting config properties to perform compatibility repair.

**R3: Criterion 3 adds candidate filtering that the proposed resolver integration does not provide.** It requires proposal context to exclude banned domains “from candidates.” The context currently publishes raw research citations alongside a separate ban list. Replacing its ban resolver changes the policy field, not the citation list. Either define the additional eligible-candidate output/filter explicitly in ownership and architecture, or make the criterion require the context to expose the effective bans and the engine to reject forbidden targets. The latter matches the settled resolver contract without adding another producer behavior.

Evidence: `better-than-training`, checked 2026-10-19, `proposal-context.ts:59,61` emits `banned_domains` separately from unfiltered `readCitations(...)`. Draft architecture specifies replacing the ban-input call only. `operator`, checked 2026-10-19, fork Taken 1 specifies one shared ban resolver and engine enforcement, without requiring context to remove source citations.

**R4: The required cheap-check integration has no declared home.** The Standing design paragraph requires the frozen-config check to run through an existing `framework:verify:cheap` script, but that command does not run the satellite config, planner, or cadence suites. The listed owned surfaces do not include the package-script integration needed to put this guard there. Name that integration and its ownership explicitly, or choose an existing declared blocking route and describe it accurately. Do not leave the implementer to attach satellite checks to an unrelated cheap script.

Evidence: `better-than-training`, checked 2026-10-19, `package.json:174` defines `framework:verify:cheap`; the satellite suites appear in `framework:verify:rest-a` at `:176`, including `test:satellite-network-plan` and `test:drip-cadence`. Draft design requires cheap integration but its Owned surfaces omit `package.json`. `operator`, checked 2026-10-19, supplied shapes `## Leaf files` requires binding decisions to have an ownership home.

## site-client-target

**R5: Criteria 1 and 2 cannot describe the same planned input.** Criterion 1 assigns a target to every site in the ten-site network, two per each of five URLs. Criterion 2 requires a site in that same network to have no target. Use a separate omitted-target input or explicitly describe a second planning run. Keep the complete ten-site assignment outcome intact.

Evidence: `operator`, checked 2026-10-19, draft `site-client-target/brief.md`, Done-criteria 1–2, and fork Taken 3's distinct explicit-target and omitted-target states.

**R6: The design relies on URL normalization the planner does not perform.** The Audit paragraph requires equality “after the same URL normalization the planner applies.” There is no such full-URL normalization in the inspected planning path. Specify the comparison rule directly, including whether equivalent URL serializations compare equal, while retaining the path, query and fragment. Do not leave a nonexistent shared rule for the implementer to discover.

Evidence: `better-than-training`, checked 2026-10-19, `network-plan.ts:605,916` passes the configured string to `allocateSiteLinks`; `link-allocator.ts:336,338,359` copies `args.clientUrl` into the link and plan header. Its `hostnameOf` helper normalizes anchor display only. Foundation `lib/origin.ts`, `normalizeOrigin`, returns `new URL(url).origin`, which cannot supply full-destination equality.

**R7: The bound-target edit refusal lacks a done-criterion.** The brief proves unchanged hashes when the optional field is absent, but does not require refusal when a target is added or changed after binding. Add that observable negative outcome. The legacy leaf's drip-value edit criterion does not own this new field's contract.

Evidence: `operator`, checked 2026-10-19, fork Taken 3 and draft site-target design Hash paragraph explicitly require target additions/changes on bound networks to remain hash mismatches. `better-than-training`, checked 2026-10-19, `network-plan.ts:525,532` is the relevant real refusal boundary. Draft brief criterion 5 covers only configs without targets. Supplied standing design requires consequential negatives to be criteria at charting.

**R8: The existing content fixture path is described as a recording without established provenance.** The design calls its content stage a replay of recorded output. The runner reads Markdown templates, substitutes title/site placeholders, and programmatically inserts links and other text. That is reusable deterministic fixture input, but the inspected path does not establish a real captured model output. Describe it as synthetic content input for real deterministic consumers and limit the proof to routing/wiring. If claiming model-output replay instead, supply the required source, revision/date and capture command. This correction does not require a live model call for the proposed routing proof.

Evidence: `better-than-training`, checked 2026-10-19, `one-client-link-e2e-runner.ts:458` substitutes `{{TITLE}}` and `{{SCOPE}}` in fixture templates; `:496–519` composes session content and invokes the real link injector. `test/fixtures/one-client-link-e2e/body-generic.md` and `body-home-client.md` contain those templates. `operator`, checked 2026-10-19, supplied standing design distinguishes captured model/outside-stage recordings from handwritten inputs, and draft site-target Standing design claims recorded-output replay without naming capture provenance.
