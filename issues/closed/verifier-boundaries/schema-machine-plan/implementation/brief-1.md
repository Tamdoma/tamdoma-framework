# Brief 1 — U1 shared schema-plan reader (leaf schema-machine-plan, wave 1)

Leaf worktree base; your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-u1`. Run `bun install` there first. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verifier-boundaries/schema-machine-plan/plan.md` (decisions D1/D2/D3 bind you).

## 1. Goal

Create the single shared reader for the machine schema plan: one CommonJS library `.claude/skills/_shared/libraries/schema-plan/` that parses `schema-recommendations.md`, extracts the one explicitly marked plan block, validates it into a typed plan, and returns named input failures otherwise. Every later consumer (injector, verifier, spine test) uses this module and nothing else reads the plan.

## 2. Acceptance criteria

1. `parseSchemaPlan(markdown)` returns `{ plan }` for a markdown doc containing exactly one `<!-- schema-plan:v1 -->` marker followed by a fenced ` ```json ` block with a valid plan.
2. A markdown doc with no marker returns `{ error: { code: 'SCHEMA_PLAN_MISSING', message } }` where message names migration or a new producer revision (done-criterion 4). Prose and unmarked fenced examples are never read as the plan.
3. Invalid JSON in the marked block → `SCHEMA_PLAN_PARSE`. Wrong `plan_format` → `SCHEMA_PLAN_VERSION_UNKNOWN`. `scope` not in `local|national|ecommerce` → `SCHEMA_PLAN_SCOPE_UNKNOWN`. Missing/invalid required keys → `SCHEMA_PLAN_INVALID:<field>`.
4. A `routes` entry whose `template` names no template in `templates` → `SCHEMA_PLAN_INVALID`. Route keys must start with `/`. More than one marker in the file → `SCHEMA_PLAN_INVALID:marker` (one plan per artifact).
5. A doc containing unmarked ` ```json ` blocks before or after the marked one still parses only the marked block.
6. The module is plain CommonJS loadable by `node` and `bun` (no TS syntax, no bun-only APIs) — the verifier runs under `node` (`.claude/skills/dev-build-astro/test/mpa-navigation/run.js`).
7. `bun test .claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts` is green.

## 3. Read-first list

- `plan.md` decisions D1, D2, D3 (copied below — they are the contract).
- `.claude/skills/_shared/libraries/meta-slice/index.js` — sibling CJS library shape to copy (error class + module.exports + colocated doc).
- `.claude/skills/_shared/libraries/build-record.ts` + `build-record.test.ts` — colocated bun-test convention.
- `learnings/LESSONS.md` line for 2026-09-29 (`partial-record-validation-misroutes-finding`): validate every field a "malformed" finding covers.
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns (create only; edit nothing else):
- `.claude/skills/_shared/libraries/schema-plan/index.js`
- `.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts`
- `.claude/skills/_shared/libraries/schema-plan/schema-plan.md` (doc page like `meta-slice.md`: one page, what the plan is, marker, error codes)

Marker and plan schema (verbatim from plan D1/D2):
- Marker: the HTML comment `<!-- schema-plan:v1 -->`. The next fenced `json` block after the marker is the plan; it is the only machine-read region.
- Plan JSON:
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local|national|ecommerce",
  "producer_revision": "<string>",
  "tokens": ["<declared substitution-token name>", "..."],
  "templates": {
    "<name>": {
      "@type": ["<schema.org type>"],
      "ids": {"<logical id>": "<@id pattern>"},
      "required_entities": ["<type>"],
      "required_properties": {"<type>": ["<property>"]},
      "required_relationships": [{"from": "<@id-pattern>", "via": "<property>", "to": "<@id-pattern>"}]
    }
  },
  "routes": { "/<route>/": {"template": "<name>", "tokens": {"<name>": "<value-or-token>"}} }
}
```
- Export: `module.exports = { parseSchemaPlan, SchemaPlanError? , PLAN_FORMAT, PLAN_SCOPES }` — keep the shape `{ plan } | { error: { code, message } }`; do not throw for input failures (callers branch on `error`), throw only on programmer misuse.

## 5. Do-not, reasons, exceptions

- Do not edit the verifier, injector, producers, or any test outside `schema-plan/` — those are other units; colliding paths would conflict on cherry-pick.
- Do not add dependencies — `node` compatibility and ponytail: stdlib only.
- Do not read unmarked fenced blocks or fall back to whole-file JSON.parse — foreclosed by the design; a bound `.md` without the marker must fail named, not guess.
- Do not make the reader fetch or resolve tokens — it parses/validates only.
- A conflict with this contract is a mismatch return with evidence, not a scope change; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Write `schema-plan.test.ts` first: valid doc (prose + marker + plan), and the §2 failure cases as separate tests (tests 1–5 map 1:1). Run: all fail red (no module yet) — paste that.
3. Write `index.js` until green. Re-run the test file.
4. Write `schema-plan.md` doc.
5. Deliberate break: flip one expected error code in a scratch copy of the test (not committed) and confirm it goes red, then discard — or break the module to show red. Paste evidence.
6. Commit your files in one commit (`git add` only your three paths). Message: `feat: schema-plan shared reader for machine schema plans`.

Advisory size: ~3 files, under ~15 turns.

## 7. Commands

```bash
bun test .claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

Green test file, green parity+contracts, one commit with only your three paths. Report with commit ID and pasted outputs, ending with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
