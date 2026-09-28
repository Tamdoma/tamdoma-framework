# High-effort consult · B

Operator-directed workload recommendations, not measured Opus 5.5 gains. Paths below are relative to `.claude/skills/` unless stated otherwise. Neither other high-list slot was read.

## H · Pin high

| ID | Skill | Why, with evidence |
|---|---|---|
| H1 | `test-audit-journey-strategy` | Owns R0 synthesis, R1–R7 production, report synthesis and strategy distillation. `SKILL.md:174-177,188,207-208`; `_shared/libraries/r1-r7-execution-method.md:128-144` requires positioning trade-offs and evidence-linked messages. One high pin covers its simpler phases too. |
| H2 | `arch-create-ia` | Combines business offerings, segments and scope into the site's architecture and page taxonomy. `SKILL.md:244-286`. |
| H3 | `arch-create-wireframe` | Researches section needs and chooses their order across page families. Its short output does not make the structural decisions simple. `SKILL.md:261-271`. |
| H4 | `arch-design-landing-wireframe` | Chooses ad-to-page conversion paths, message match, CTA hierarchy and proof placement. `SKILL.md:92-95`. |
| H5 | `write-content` | Synthesizes business evidence, voice and competitive section research before writing. `SKILL.md:299-320`. |
| H6 | `write-draft-landing-copy` | Turns customer pains, desires and objections into one controlling idea, promise and offer. `SKILL.md:190-211`. |
| H7 | `write-draft-pitch-copy` | Converts approved evidence into persuasive copy and narration while balancing conversion intent and factual limits. `SKILL.md:58-62`. |
| H8 | `design-create-design-system` | Establishes a coherent brand direction and identity before producing reusable tokens. `SKILL.md:119-133,270-277`. |
| H9 | `design-create-mockup` | Balances visual direction, responsive interaction and client content across competing design variants. `SKILL.md:3-4`. |
| H10 | `design-variant-batch` | Performs the actual HTML variant construction, so high only on the parent would miss this design work. `SKILL.md:3`. |
| H11 | `dev-build-astro` | Makes cross-component architecture, content extraction, interactivity and security decisions. `SKILL.md:5-6`. |
| H12 | `test-audit-technical-seo` | Diagnoses interacting crawl/indexation/architecture failures and prioritizes remediation, beyond operating the crawler. `SKILL.md:5-6,353,406`. |
| H13 | `admin-design-mini-blueprint` | Decomposes complex requests, selects phase owners and places verification/approval boundaries. `SKILL.md:32-34,46-68`. |
| H14 | `meta-create-blueprint` | Reasons about skill sufficiency, dependencies and capability gaps across a workflow. `SKILL.md:3-4`. |

## B · Borderline, keep medium initially

| ID | Skills | For high / against high |
|---|---|---|
| B1 | `arch-template-build-batch`, `write-batch` | They author substantive artifacts, but execute prepared units. The writer specifically skips business discovery and section research. Worker `SKILL.md:3` in each; `write-content/SKILL.md:301`. Do not automatically inherit the parent's tier. |
| B2 | `test-audit-deliverable`, `test-check-batch`, `test-audit-design-impeccable` | Independent judgment can benefit from depth, but much work applies bounded criteria to existing artifacts. `test-audit-deliverable/SKILL.md:5-6`, `test-check-batch/SKILL.md:3`, `test-audit-design-impeccable/SKILL.md:5-6`. |
| B3 | `test-verify` | Used in strategy, but checks coverage and fidelity rather than creating the strategy. `SKILL.md:5-6`; `test-audit-journey-strategy/SKILL.md:177`. Workspace membership alone does not justify high. |
| B4 | `test-audit-backlink-portfolio` | Apparent multi-input diagnosis, but many core stages compute deterministic benchmarks, tiers and packaged findings. `SKILL.md:234-239`. Keep medium unless the judgment-heavy report stages prove dominant. |
| B5 | `meta-create-skill`, `meta-create-extension`, `meta-update-skill-subroutines` | Framework correctness matters, but much work scaffolds supplied process steps or validates declarative inputs. Respectively `SKILL.md:21-34,90-101`, `SKILL.md:3-4`, `SKILL.md:3-4`. |
| B6 | `arch-create-analytics-config` | Goal-to-measurement decisions favor high, but container selection, configuration and API application are constrained. `SKILL.md:269-279,312-348`. |
| B7 | `design-create-components`, `design-create-compositions`, `design-compose-batch`, `dev-assemble-batch` | Require structural judgment, but mostly transform a chosen design and prepared content into prescribed artifacts. Each `SKILL.md:3-4`. |
| B8 | `dev-create-pitch` | Outline and presentation choices favor high; narration, rendering and staging account for substantial procedural work. `SKILL.md:5-6`. |

## S · What “low on satellite websites” could cover

This is a candidate interpretation of that operator note, not an expansion of the brief's already-decided five-skill low list.

| ID | Candidate set | Assessment and evidence |
|---|---|---|
| S1 | `arch-define-entity`, `arch-differentiate-satellite-anatomy`, `arch-discover-page-schema`, `design-bootstrap-image-slots`, `cast-satellite-status-report` | Satellite artifact generation/reporting. Entity is already low. The others are plausible low candidates, but multi-step schema and identity handling need checking. Entity `SKILL.md:54-83`; anatomy `SKILL.md:75-101`; schema `SKILL.md:3-4`; image bootstrap `SKILL.md:105-117`; status report `SKILL.md:5-6`. |
| S2 | `arch-discover-providers`, `write-network-link-plan`, `write-satellite-content`, `write-satellite-publish-cadence` | Could fit the intended cheap satellite production lane, but facts, identity, citations and link restrictions remain judgment-sensitive. Respective `SKILL.md:3`, `:5`, `:77-108`, `:7`. Content also calls a separate API model: `write-satellite-content/scripts/llm/anthropic.ts:22-33`. Its wrapper's low pin would not set prose-generation effort. |
| S3 | `dev-anonymize-dom`, `test-audit-satellite-network` | Script-heavy candidates with failure consequences. Sanitization must preserve reference integrity; the audit gates deployment and compares sites. `dev-anonymize-dom/SKILL.md:121-126`; `test-audit-satellite-network/SKILL.md:5-6`. Keep medium pending evidence that low follows the failure contracts. |
| S4 | `dev-cf-domain-purchase`, `dev-cf-pages-deploy`, `admin-satellite-network-decommission` | Low is risky for purchasing, production changes and irreversible retirement. Each `SKILL.md:5-8`. These are operational controls, not just cheap website production. |
| S5 | `admin-satellite-approve`, `-reject`, `-resume`, `-republish`, `-mark-handoff`, `-publish-cadence`, `-decommission`, `-decommission-abort`, `-decommission-stage2` | All could be called “satellite skills,” but they mutate gates/state or coordinate teardown. Each corresponding `SKILL.md:7-8` defines the transition. Keep medium rather than interpreting the website remark as permission to lower every control-plane skill. |
| S6 | `admin-satellite-help`, `admin-satellite-status` | Help is already low. Status is a further plausible low candidate, but resolves network state and regenerates its report, not just displaying static help. Respectively `SKILL.md:24-42` and `SKILL.md:7-8`. |

**S7 · Shared skills cannot be low only for satellite work under the current rule.** `.claude/workspaces/seo/blueprints/satellite-network.md:26-33,47-56` reuses `design-create-design-system`, `test-audit-design-impeccable` and `dev-build-astro`. Keep their high/medium pins above for their full workload. Do not globally lower them to satisfy the satellite remark. If the operator means literally every satellite phase must be low, that conflicts with the one-pin-per-skill lock and needs an explicit decision.
