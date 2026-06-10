# Position

The journalist pitch should remain a dedicated `browser-core` checkpoint phase, not a new PR-domain writer or a branch of the client-pitch presentation workspace. The live data-led PR campaign blueprint already names `pr-journalist-pitch` as a `browser-core` phase that produces a hard deliverable under `seo/deliverables/pr/`, and its skill-gap table explicitly treats PR-domain writing skill ownership as unresolved rather than something this leaf should invent. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

The strongest planning correction is to reconcile this leaf against the current digital-PR reference library and runtime-pack contract. That means the phase should shape the ChatGPT prompt surface and `journalist-pitch.md` runtime artifact around journalist triggers JT01-JT09, journalist filters, and the pitch output format, while preserving the standing zero-writers constraint that the framework authors no campaign copy itself. `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

# Recommended Direction

Implement the phase as a prompt/runtime-pack contract update for `browser-core`: the worker should compose the ChatGPT UI pitch steer from QA-approved research, final copy context, and the digital-PR pitch slice, then capture the generated pitch into the runtime pack and hard deliverable. The runtime artifact must keep the shared data-led PR frontmatter shape and the phase-specific `consumed_research_qa` plus `placeholder_scan: clear` fields. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`

The pitch template should become more specific than the current minimal `Subject Line`, `Pitch`, and `Supporting Links` skeleton. It should require subject line options, one primary 100-200 word pitch body target, beat-fit reasoning, why-now hook, headline data point, reader trigger, visual or asset hook, client expert lens, caveat or claim boundary, CTA, and one follow-up note. Those fields map directly to the library's JT01-JT09 triggers and checklist filters: beat relevance first, non-promotional data-led framing, original research, visuals/assets, emotional or practical reader value, rankings/comparisons when present, geography when localizable, and a short usable pitch. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`; `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`

The hard deliverable name should follow the live artifact contract as `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`, not only `journalist-pitch-mm-dd-yyyy.md`. The planning brief's shorter filename is useful shorthand, but implementation should follow the client-prefixed hard deliverable table because that is the current repository contract. `.claude/workspaces/seo/data-led-pr-campaign/README.md`

Do not add media-list building, journalist scraping, outreach sending, or outlet targeting spreadsheets. The pitch can be personalization-ready by exposing fields to customize for beat, outlet, recent coverage, or reporter context, but it must not pretend a media list exists inside this blueprint version.

# Risks

- Creating a `write-draft-pr-campaign` or outreach-specific writer skill would conflict with the live blueprint posture: `browser-core` is the execution lane and the PR-domain methodology is reconciled into prompt surfaces, not implemented as framework-authored campaign copy. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`
- Leaving the runtime template too generic would let ChatGPT produce a compressed press release instead of a journalist-centered pitch. The library evidence makes beat fit, subject-line clarity, original data, non-promotional framing, visuals, and a short pitch first-class requirements. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`
- Omitting the client slug from the hard deliverable path would diverge from the live data-led PR artifact contract and make multi-client archives ambiguous. `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- Mixing placeholders with known facts would be especially risky here because the pitch is explicitly personalization-ready. The implementation must keep only deliberate customization fields and still satisfy `placeholder_scan: clear` for runtime artifacts and hard deliverables. `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- If the pitch over-centers the client, promises backlinks, or implies guaranteed coverage, it breaks the digital-PR trust posture and turns the outreach copy into SEO spam rather than a media pitch.

# Simpler Alternative

Only update the current `journalist-pitch.md` template with a subject-line field, pitch body, and supporting links, then rely on the ChatGPT prompt to remember the rest.

I reject that as the main plan because this issue exists to make the phase repeatable. The lowest-complexity durable fix is still small, but it should encode the pitch slice where the repository already keeps campaign contracts: the runtime-pack template, handoff prompt wording, and acceptance checklist. That avoids a new skill while making the journalist-pitch phase testable against concrete fields.

# Checklist

- [ ] Keep `pr-journalist-pitch` as a `browser-core` checkpoint phase in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; do not introduce a PR-domain writer skill.
- [ ] Reconcile `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md` against `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` for the `10p-pr-journalist-pitch` pitch slice.
- [ ] Preserve the shared runtime frontmatter fields from `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`.
- [ ] Preserve phase-specific `consumed_research_qa` and `placeholder_scan: clear` on the journalist pitch runtime artifact.
- [ ] Include `research-bundle.md`, `research-qa.md`, and final copy context from press release/research article surfaces in `source_inputs` or equivalent handoff evidence where the runtime-pack contract supports it.
- [ ] Expand the markdown body to include subject line options, beat-fit note, why-now hook, headline data point, reader trigger, visual/assets hook, expert lens, caveat, CTA, and follow-up note.
- [ ] Encode JT01-JT09 without turning them into generic advice: every field should help ChatGPT write a shorter, more journalist-centered pitch.
- [ ] Keep the primary pitch body short enough to satisfy the library's 100-200 word preference unless the approved research needs a clearly justified exception.
- [ ] Require at least one direct data-led subject line; clever variants can exist, but one option must be plain and evidence-forward.
- [ ] Make client credibility secondary to the story, data, and expert/source availability.
- [ ] Require claim boundaries so rankings, proxies, estimates, and limitations remain honest.
- [ ] Use `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md` for the hard deliverable path.
- [ ] Do not create a media list, journalist database, contact scraping flow, outreach sender, or outlet targeting spreadsheet.
- [ ] Do not include backlink, guest-post, coverage-promise, or link-building language in the pitch.
- [ ] Verify the implementation with a focused placeholder scan of the runtime artifact and hard deliverable path.
- [ ] Verify the final-review contract still has a deterministic barrier for the journalist pitch deliverable before campaign completion.

## Rebuttal Addendum

Claude's position is directionally right and should be folded into synthesis: this leaf should stay a thin `browser-core` phase over merged contracts, should use the client-prefixed hard deliverable path, should keep runtime state under the data-led PR runtime pack, should reject a new `write-draft-pr-campaign` skill, and should avoid a parallel best-practice note because the shared `digital-pr-angles` library is now the durable methodology source. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

I also agree with Claude's strongest added correction: the source prompt's PHASE 20 asks for a 15-audience pitch matrix, including local outlet targeting, while the planning brief excludes media-list work and the shared library favors short, usable pitches. The merged plan should explicitly mold that source-prompt material into one primary 100-200 word pitch, 3-5 subject-line options, and bounded beat-category hooks. It should not produce per-outlet pitches, journalist names, outlet lists, contacts, or targeting spreadsheets. `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`; `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`

My remaining pushback is on how strongly to freeze the body shape to the current three headings. Claude is right that the shared runtime schema only constrains frontmatter and that no `_schema_version` bump is needed for body-internal structure. But the current template's three headings are too thin to be the execution contract by themselves. Synthesis should preserve schema `1.0.0` while naming the required body subsections or labels under those headings: subject-line options, primary pitch, beat-fit hook, why-now, strongest data point, reader trigger, asset/visual hook, expert lens, caveat, CTA, follow-up note, and personalization fields. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`

Claude's personalization-token proposal should be adopted with one guardrail. Lowercase mustache tokens such as `{{journalist-first-name}}` avoid the current all-caps bracket placeholder regex, but they should be allowed only for journalist-side send-time customization fields and must be enumerated in a "Personalization fields" legend. Client facts, research facts, dates, deliverable paths, and claims must be fully resolved before `placeholder_scan: clear`; otherwise the token syntax becomes a loophole. `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

I would not make "bounded beat variants" a fallback. The shared library treats beat relevance and geography as real pickup multipliers, and the source prompt's useful non-conflicting elements should be molded rather than dropped. The safe middle is not a matrix and not a single generic pitch: one reusable pitch plus short category hooks for relevant beats or geographies, with no outlet targeting artifact. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`

For synthesis, the smallest safe merged plan is therefore: keep `browser-core`; update the runtime-pack pitch contract without a schema bump; use the client-prefixed hard deliverable path; consume approved `research-qa.md`, the research bundle, selected angle, business context, and final-copy context; define the mustache-token personalization contract; strip runtime frontmatter for the hard deliverable; verify word count, subject lines, beat fit, data-point fidelity, caveats, no SEO spam, no media-list scope creep, and placeholder cleanliness. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-06-10: Strengthened Codex planning position against the live `browser-core` blueprint, data-led PR runtime-pack contract, and digital-PR pitch-slice library. Rebuttal remains pending.
- 2026-06-10: Added Codex rebuttal to Claude's planning position, accepting the contract corrections and narrowing the pitch-matrix, body-shape, and personalization-token decisions for synthesis.
