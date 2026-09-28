# High-effort list (Fable)

Paths are relative to `.claude/skills/` unless noted. Line refs are SKILL.md unless noted.

## 1. Pin high

- H1 `test-audit-journey-strategy`. This is the whole strategy workspace: 19 of 21 phases in `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` dispatch it. The model synthesizes the audience substrate (:207), places the diffusion curve (:191), builds the R4 manifesto and identity parts (:192-193) and fans every part into one report (:208). The method itself says to run deterministic checks first and then make judgment calls (`_shared/libraries/r1-r7-execution-method.md:116`) and forbids fabricated numbers under thin evidence (:437). Shallower reasoning here degrades every downstream deliverable.
- H2 `arch-create-ia`. Website architecture. The model classifies scope and business model to pick nav structure and page types (:193-197), designs pillar-spoke hubs (:202), maps solutions to personas and cross-links (:207), and designs the URL hierarchy (:209). Templates only shape the output (:66-70); the decisions are the work. Failure modes are judgment errors: cannibalization, missing core pages, orphans (`r1-r7-execution-method.md:195`).
- H3 `arch-create-wireframe`. The parent runs `research/page-section-intelligence` sequentially (:128, :190): competitor research plus domain knowledge plus IA method to decide which sections each template needs. The per-template fill is batched into `arch-template-build-batch`, which stays medium.
- H4 `admin-design-mini-blueprint`. Decomposes a complex operator request into a one-run phase plan (:32) and first decides whether it is a good candidate at all (:48). Pure planning, no scripts.
- H5 `write-draft-landing-copy`. Conversion copywriting (:115) with a VOC research synthesis step that ranks objections and strategic notes before drafting (:318). Persuasion strategy, not template fill.
- H6 `test-audit-technical-seo`. The validation modes diagnose a live site and turn spider findings into a remediation plan (:338, :353), ranked by severity times effort (`r1-r7-execution-method.md:116`). The planning modes (meta tags, schema :340-345) are batched into `test-meta-tag-batch` and `test-schema-batch`, which stay medium.

## 2. Borderline

- B1 `dev-create-pitch`. For: `composition/draft-pitch-outline` decides the pitch narrative (:111). Against: the rest is mode selection, voice resolution, cost gating and clip rendering (:107-110, :112-117). Lean medium.
- B2 `write-draft-pitch-copy`. For: persuasion copy on Copyhackers method (:5-6). Against: it drafts from an approved outline, so the strategic choices were made in B1. Lean medium.
- B3 `write-content`. For: the parent does competitor research and page-section intelligence (:218, :220). Against: unit prep is deterministic (:216) and page writing runs in `write-batch` (:226-229), which stays medium. Lean medium.
- B4 `design-create-design-system` and `design-create-mockup`. For: taste decisions, pick one direction and commit (design-system :123, :127, :138), industry trend research and variant planning (mockup :217-218). Against: the output is tokens and HTML, not synthesis across many inputs, and design-system is shared with the satellite blueprint, so high raises satellite cost. Lean medium.
- B5 `test-audit-backlink-portfolio`. For: the client and team reports carry qualitative findings (:260-261). Against: the analysis chain is explicitly deterministic (:234, :236, :239). Lean medium.
- B6 `test-audit-deliverable`. For: compares deliverables to quality criteria (:272). Against: rule-pack driven (:271) and batched through `test-check-batch`. Medium.
- B7 `meta-create-blueprint`. For: skill sufficiency and gap analysis across all skills (:4, :50, :62). Against: framework tooling, rarely run, not client work. Medium unless framework dev quality matters more than cost.
- B8 `arch-create-analytics-config`. Goal to event mapping is a library lookup plus API calls (:8, :38). Medium.

## 3. Satellite skills and the low option

Low looks safe (deterministic or read-only):

- S1 `arch-differentiate-satellite-anatomy` (:8 deterministic sitemap)
- S2 `arch-discover-page-schema` (:65 deterministic schema.json)
- S3 `design-bootstrap-image-slots` (:6 deterministic SVG assets)
- S4 `dev-anonymize-dom` (:47 deterministic post-process)
- S5 `write-satellite-content` (:7 deterministic page bodies, never invents identity)
- S6 `write-satellite-publish-cadence` (:61 validate inputs then emit typed bundles)
- S7 `cast-satellite-status-report` (:59 read-only, :83-87 script pipeline)
- S8 `admin-satellite-status`, `admin-satellite-mark-handoff`, `admin-satellite-publish-cadence` (thin wrappers, `admin-satellite-help` already low)
- S9 `arch-define-entity` (already low)

Low is risky, keep medium:

- R1 `test-audit-satellite-network`. It is the deploy gate (:6 strict per-site gates, :56 preflight halt) and `admin-satellite-approve` refuses without its pass (:8, :35). Fewer tool calls at low means shallower checks on the one thing that stops a bad site going live.
- R2 `dev-cf-domain-purchase`. Cost-bearing registration (:59). External spend behind a gate.
- R3 `dev-cf-pages-deploy`. External mutation with a preflight that must halt on missing fields (:115, :137). Also shared with the pitch blueprint (:116), so it is not satellite-only.
- R4 `admin-satellite-approve`, `-reject`, `-decommission`, `-decommission-stage2`, `-decommission-abort`, `-republish`, `-resume`, `admin-satellite-network-decommission`. Gate resolution and destructive or irreversible state changes (decommission :44 needs `--confirm`, stage2 :39 retires domains, network-decommission :49). They are script-driven, so low would probably work, but the downside of a misread halt or confirm flag is permanent. Not worth the saving.
- R5 `write-network-link-plan` and `arch-discover-providers`. Both source facts by WebSearch (link-plan :5, :89 quota; providers :63) before a script ranks or allocates. Low cuts search depth, which means thinner citations and provider lists. Medium.
- R6 Shared skills the satellite blueprint reuses (`design-create-design-system`, `dev-build-astro`, `test-audit-design-impeccable`) cannot go low because effort is pinned per skill and the website blueprints use them.
