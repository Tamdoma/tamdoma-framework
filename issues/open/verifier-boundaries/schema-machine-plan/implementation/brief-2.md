# Brief 2 — U2 producer prompts + kit template (leaf schema-machine-plan, wave 1)

Leaf worktree base; your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-u2`. Run `bun install` there first. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verifier-boundaries/schema-machine-plan/plan.md` (decisions D1/D2/D4 bind you). These are prompt/doc edits only — no code.

## 1. Goal

Every schema producer (planning-local `schema-recommendation.md`, `national-schema-recommendation.md`, `ecommerce-schema-recommendation.md`) and the kit template `schema-recommendations-template.md` emit one explicitly marked machine plan inside `schema-recommendations.md`, so the shared reader (built in parallel per the contract below) can parse it. Prose and examples stay human documentation and are not a second authority.

## 2. Acceptance criteria

1. The kit template carries a `## Machine Plan` section (or equivalent) containing exactly one `<!-- schema-plan:v1 -->` marker followed by a fenced `json` skeleton of the plan below, plus a sentence that this block is the only machine-read region.
2. Each of the three subroutine docs instructs: (a) emit exactly one marked plan block per artifact after the prose; (b) `scope` set to `local` / `national` / `ecommerce` matching the subroutine; (c) `producer_revision` stamped as `<subroutine name>@<its version>`; (d) one `templates` entry per documented template type that doc produces; (e) `routes` binding every route of the artifact's page inventory to a template name; (f) `tokens` listing every substitution token the plan uses, and per-route `tokens` values where the producer knows them.
3. Each edited doc's frontmatter `version` bumps (patch level) and the template's `version: 2.0.0` bumps to `2.1.0`.
4. No `.claude/schemas/` file changes (the schema-producer-gate bump rule does not fire).
5. Each subroutine states that route↔template binding uses the page inventory the planning stage already holds (IA/sitemap input), and required entities/properties/relationships in each template mirror what that subroutine's examples already show — the plan is the same rule restated, not new schema advice.
6. Hand-filled sample artifact: produce one filled `schema-recommendations.md` (local scope, ≥2 routes) under your worktree `.temp/` (uncommitted) whose marked block conforms to the schema; show it parses as JSON when the fenced block is extracted mechanically (e.g. a one-line node/bun extraction). Paste the validation output.

## 3. Read-first list

- `plan.md` decisions D1, D2, D4 (copied below).
- `kit/schema-recommendations-template.md` — current template; insert the marked block section near `## Schema by Template Type` and reference it from Implementation Notes.
- The three subroutine docs (full reads) — keep each one's existing examples/id conventions authoritative; the plan restates them.
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — least text that unambiguously instructs the emission.

## 4. Change list

Owns (edit only these four files):
- `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`

Plan schema emitted (contract, verbatim):
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local|national|ecommerce",
  "producer_revision": "<subroutine>@<version>",
  "tokens": ["site-url", "business-name", "..."],
  "templates": { "<NAME>": {"@type": ["..."], "ids": {"<logical>": "<@id pattern>"}, "required_entities": ["..."], "required_properties": {"<type>": ["<prop>"]}, "required_relationships": [{"from": "<@id>", "via": "<prop>", "to": "<@id>"}]} },
  "routes": { "/route/": {"template": "<NAME>", "tokens": {"<name>": "<value>"}} }
}
```
Token names inside graphs keep the producer's existing bracket convention (`[site-url]`); `tokens` lists their canonical names.

## 5. Do-not, reasons, exceptions

- Do not create `.claude/skills/_shared/libraries/schema-plan/` or touch the reader/verifier/injector — other units own them; your contract here is the schema text only.
- Do not change what schema the producers recommend (entities, @id conventions) — the plan restates the docs' existing rules; changing recommendations is scope creep and would invalidate the recordings contract.
- Do not convert the artifact to JSON or move the plan to a separate file — foreclosed by the design.
- Do not add tests/fixtures — producer correctness is proven by U6's real-run recordings through the shared reader; a doc-only diff needs no test here beyond criterion 6's mechanical validation.
- A conflict with this contract is a mismatch return with evidence; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Edit the template: add the marked-block section + skeleton + "only machine-read region" sentence; bump `version` to `2.1.0`.
3. Edit each subroutine: add a `Machine plan` emission subsection (marking, scope, producer_revision, template-per-type, routes from page inventory, token declaration); bump each `version`.
4. Fill a sample `schema-recommendations.md` under `.temp/` per criterion 6; extract the marked fenced block mechanically; `JSON.parse` it; paste output.
5. Check the three docs stay internally consistent (their examples' @ids/types are the ones the plan requires).
6. One commit, only the four files: `feat: schema producers emit marked machine plan`.

Advisory size: ~4 files, under ~18 turns.

## 7. Commands

```bash
# mechanical validation of your .temp sample (adjust path):
bun -e 'const t=require("fs").readFileSync(".temp/sample-schema-recommendations.md","utf8");const m=t.split("<!-- schema-plan:v1 -->")[1];const b=m.match(/```json\n([\s\S]*?)```/);const p=JSON.parse(b[1]);console.log(p.plan_format,p.scope,Object.keys(p.routes).length+" routes")'
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

Four edited files, one commit, mechanical parse proof of the sample. Report with commit ID and pasted outputs, ending with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
