# Worker brief 1 — Schema + validator + blueprint + docs (plan W1U1)

## 1. Goal

Implement plan decisions D6, D7, D8 of the gate-approval-skill leaf: the blueprint
frontmatter schema gains `approval_skill` as an optional string phase field; a
non-string value is refused by blueprint frontmatter validation at every
`_schema_version`, including legacy and unpinned documents (new opt-in item-field
flag `always_check_type`); `satellite-network-v2` declares the field on
`network-human-gate` and pins the bumped schema version; checkpoint docs name the
refusal. Scope: schema + frontmatter validator + one blueprint + doc lines only.
The runtime field plumbing and prompt refusals belong to a sibling unit — do not
touch them.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` is green,
   including the new `approval_skill` cases: `approval_skill: 3` refused with
   `phases[0].approval_skill: must be a string` at unpinned, `"1.0.0"` and
   `"1.0.4"` `_schema_version`; `approval_skill: admin-satellite-approve`
   validates at `"1.0.4"`. These cases are red before this unit.
2. `.claude/schemas/blueprint.schema.yaml` top-level `version:` is `"1.0.4"`
   (was `"1.0.3"`; the `test:schema-version-bumps` producer gate refuses a
   changed schema without a bump).
3. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` frontmatter has
   `_schema_version: "1.0.4"` and phase `network-human-gate` has
   `approval_skill: admin-satellite-approve`; `bun` validation of that file
   accepts it (`validateYamlFrontmatter` allows it).
4. The three named docs each gain one line: a checkpoint phase may declare
   `approval_skill`; a generic approve/`CHECKPOINT OVERRIDE: SKIP` on such a
   gate is refused naming that skill.

## 3. Read-first list

- `.claude/schemas/blueprint.schema.yaml` — `phases.item_fields`; the
  `invokes_blueprint` and `browser_packs` entries are the pattern to copy.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` —
  `SchemaItemFieldRules` (:42), the pre-legacy unknown-phase-field scan
  (:192-202), the `isLegacy` early return (:204-208), item_fields type checks
  (:330-360).
- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` — new cases already
  committed; run, do not edit.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — frontmatter
  (:1-11 for `_schema_version`, `network-human-gate` ~:75).
- Docs: `.claude/docs/phase-lifecycle.md:36`,
  `.claude/workflow/orchestrator/interaction-checkpoints.md:284-288`,
  `.claude/workflow/orchestrator/invoke-contract.md:115` — copy the existing
  `approval_required` sentence style.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/schemas/blueprint.schema.yaml`: `version: "1.0.4"`; add to
  `phases.item_fields`:
  ```yaml
  approval_skill:
    type: string
    required: false
    always_check_type: true
    pattern: "^[a-z][a-z0-9-]*$"
    description: "Optional skill name that owns this checkpoint's approval. When set, a generic Approve or CHECKPOINT OVERRIDE: SKIP is refused naming this skill; only the named skill resolves the gate. always_check_type refuses a non-string value even on documents pinned at a legacy schema version."
  ```
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`:
  `SchemaItemFieldRules` gains `always_check_type?: boolean`. In the existing
  pre-legacy `phaseFields` scan (~:192-202), after the unknown-key error for a
  key not in `phaseFields`, add: for a present item key whose rules carry
  `always_check_type === true && type === 'string'`, when
  `typeof item[itemKey] !== 'string'` push
  `phases[${index}].${itemKey}: must be a string`. This runs before the
  `isLegacy` early return so legacy documents also refuse. Do not reorder or
  alter the existing item_fields type-check block post-legacy.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: frontmatter gets
  `_schema_version: "1.0.4"` (after `type: blueprint` or near `version:`,
  matching sibling blueprints' ordering); `network-human-gate` phase gains
  `approval_skill: admin-satellite-approve` on its own line.
- Docs: phase-lifecycle.md — extend the `approval_required` sentence area with
  one sentence for `approval_skill`; interaction-checkpoints.md — the
  `A`/`Approve` bullet and the `CHECKPOINT OVERRIDE: SKIP` bullet each gain the
  `approval_skill` refusal phrase; invoke-contract.md — the SKIP row gains
  "refused at `approval_skill` phases naming the owning skill".
- Shared test resource: none. Chunks that must land first: none (wave 1).
- Owned paths: only the five files above. Tests live in the lane commit —
  do not create or edit test files.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/infrastructure/*.ts` or `userprompt-controls.ts`
  or `posttool-core.ts` — sibling unit owns runtime field plumbing and prompt
  refusals; editing them collides on cherry-pick.
- Do not edit `validate-yaml-frontmatter.test.ts` or add test cases — tests are
  locked after planning; a red planned test on correct code returns a mismatch.
- Do not change existing validator semantics beyond the listed scan addition —
  the `isLegacy` early return and post-legacy type checks stay as they are;
  generic strictness for all fields is explicitly out of scope (plan D8).
- Do not bump any blueprint's `_schema_version` other than satellite-network-v2 —
  old pins keep legacy compatibility by design.
- A conflicting requirement or a schema shape that cannot express
  `always_check_type` returns a mismatch with evidence to A; the exception is a
  revised brief from A authorizing that change.

Reasons restated: file collisions on cherry-pick, locked tests, unchanged
legacy contract, scope per plan D6-D8; deviations only via revised brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install
   --frozen-lockfile --backend=copyfile'` in the worker worktree.
2. Edit `blueprint.schema.yaml` (version + item field). Criterion 2.
3. Edit `validate-yaml-frontmatter.ts` (`always_check_type` on
   `SchemaItemFieldRules` + the pre-legacy scan addition). Criterion 1.
4. Edit `satellite-network-v2.md` (pin + phase field). Criterion 3.
5. Edit the three docs, one line each. Criterion 4.
6. Run section 7 commands; the frontmatter suite must be fully green
   (new cases go green, old cases stay green).

Advisory size: about 5 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name frontmatter-tests -- bun test
  ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`
- Blueprint acceptance: `akrogon run-check --name blueprint-pin -- bun -e
  "const v=require('./.claude/hooks/validation/validate-yaml-frontmatter');
   const fs=require('fs');
   const p='./.claude/workspaces/seo/blueprints/satellite-network-v2.md';
   const r=v.validateYamlFrontmatter(p, fs.readFileSync(p,'utf8'));
   console.log(JSON.stringify(r)); process.exit(r.allowed?0:1)"`

No other test command is run; `akrogon verify` and criterion proofs are A's.

## 8. Done-when, evidence and report

All four acceptance criteria green with pasted `check <label>: <exit> <path>`
lines; one commit on the detached worktree HEAD containing only the five owned
files; report the commit id. Commit message: `feat(gate-approval-skill):
approval_skill phase field schema, validator and satellite-network-v2 pin`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
