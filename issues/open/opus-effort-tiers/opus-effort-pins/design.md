# Design: opus-effort-pins

## Binding decisions, verbatim

From `forks/effort-table.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3 - we'll do the testing along the way. Nothing right now. The skills that I would put on a high are definitely the ones that involve strategy. So everything in the strategy department, the 7R, the strategy workspae, also the architecture creation, that is very important inside of the website workspace, etc. Find the ones where that require a bit more thinking. Consult with slot b and fable sub agent. | 4a | 5a - low effort is enough on satellite websites |"

- W1-A: explicit medium on every live skill. Carriers take the worker's effort (slot-execution). `_template` starts at opus-5-5/medium. Retired notices low. All 11 Fable and 1 Sonnet pins move to opus-5-5.
- W2-A: low only for `admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`.
- W3 (operator choice, neither slot's option): high ships now, by operator judgment, for skills that need more thinking: strategy work (journey-strategy / R1-R7, strategy workspace) and architecture creation in the website workspace, plus others found by A, B and a Fable subagent. No pre-ship test for these; testing happens along the way. No xhigh/max. List: consult below.
- W4-A: paired side-by-side check (effective effort recorded, repeated trials, fixed criteria, blind judge for design/copy, time and tokens) before any low assignment ships and before any later change. The operator's W3 high list is the named exception.

Operator 2026-09-23 (consult round, slots/high-list-merged.md and rebuttal): "h-a | s - a"

- H-A: high for `test-audit-journey-strategy`, `arch-create-ia`, `arch-create-wireframe`, `admin-design-mini-blueprint`, `write-draft-landing-copy`, `test-audit-technical-seo`. Their batch workers (`arch-template-build-batch`, `test-meta-tag-batch`, `test-schema-batch`) stay medium. Foreclosed: B's 9 (adds `arch-design-landing-wireframe`, `meta-create-blueprint`, `write-content`).
- S-A: low now, on operator call, checked along the way: `write-satellite-content`, `arch-differentiate-satellite-anatomy`, `write-satellite-publish-cadence`. A W4-A exception like the high list. `arch-discover-page-schema`, `design-bootstrap-image-slots`, `cast-satellite-status-report`, `admin-satellite-status` stay medium until a paired check passes. Gates, approve/reject, decommission, domain purchase, deploys, the satellite audit, `arch-discover-providers` and `write-network-link-plan` stay medium. Foreclosed: all 7 low (S-B), content writer only (S-C).
- Everything else: medium.

From `forks/effort-table.md`, "Correction (2026-09-23): W2-A lows ship now": (A)

Operator answer, verbatim: "3a" (A)

Option 3a was "Ship now (recommended): the 5 go to low right away and get checked as they run." The W2-A lows (`admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`) are a named W4-A exception, like the W3 high list and S-A. W4-A still governs every other low and every later level change. Final counts: 6 high, 10 low (5 W2-A, 3 S-A, 2 retired notices), 67 medium. (A)

From `forks/slot-execution.md`, Taken:

Operator 2026-09-23: "1a"

- X1-A: `make-batch-slots.sh` writes `model: claude-opus-5-5` and `effort: medium` into all 5 slots. Dispatch is blocked when a `batch:` worker's pin differs from the slot pin (check owned by effort-enforcement). A future worker on another tier needs an explicit pool decision. Verified by regeneration keeping the pins, a mismatched worker rejected, and one scratch run from a different session model/effort showing opus-5-5/medium. Foreclosed: tiered slot pools (B).

From `forks/effort-enforcement.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3a"

- N1-A: contracts-verify checks each skill's approved assignment through a small expected-assignment oracle in the verifier (6 high, 8 low, retired notices low, rest medium, all `claude-opus-5-5`), covering `_template`, slot/worker equality and slot regeneration. The satellite generator is checked by a request-building test asserting the real model and low effort. Frontmatter stays the runtime declaration. Foreclosed: vocabulary-only check (B).

From `forks/fable-review.md`, Notes (no decision), constraining here:

- CS2: W4-A paired low checks go first to the high-volume mechanical batch workers (dev-extract-batch, test-meta-tag-batch, test-schema-batch). A passing check still needs the explicit pool decision X1-A names before any batch worker runs low.
- D5: per-token prices differ by usage type (cache reads). All savings are estimates.

Excluded here:
- W5-A and Y1-A, plus the N1-A request-building test and the N3-A generator evidence, are owned by `satellite-generator-opus`. This leaf still sets the `write-satellite-content` SKILL.md frontmatter pin to `claude-opus-5-5` / `low` (S-A), because that is a skill pin.
- The X1-A dispatch block for a worker/slot pin mismatch, N2-A, N3-A and Y2-A are owned by `effort-dispatch-guard`. This leaf owns only the static slot/worker equality check in contracts-verify.
- CS3 is owned by `effort-dispatch-guard`.
- CS2 ordering and D5 are notes only. This leaf runs no paired checks and makes no savings claims.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests. The oracle is tested through the existing fixture-tree harness in `.claude/hooks/tests/contracts-verify.test.ts`, which calls the real `verifyContracts(root)`. No mocks. Every rule has a failing fixture and a passing fixture (brief criteria 3 and 4). No vanity tests. Each test asserts a named finding string, not just "findings non-empty".
- Negative and edge cases:
  - a missing pin, a wrong model, a wrong effort in each direction, and an unpinned slot
  - a worker/slot mismatch, `_template` drift, a stale oracle entry, and an unknown operator-basis entry
  - a missing paired-check record, and a new skill on low
  - Edges: a new skill on medium passes, and nested `_shared/libraries/*/SKILL.md` files are ignored.
- End-to-end verification artifact. The slot scratch run writes `.temp/opus-effort-pins/slot-scratch-run.json`. The check script exits non-zero on any assistant entry that is not `claude-opus-5-5` / `medium` or on zero entries. `.temp/` is gitignored.
- Human prerequisites: none. The scratch run uses the operator's logged-in `claude` CLI, which the agent already runs under.
- Secrets: none.

## Leaf architecture

Owned surfaces:
- `.claude/workflow/scripts/contracts-verify.ts`
  - `collectSkillFrontmatterFindings` at 270-330. It walks recursively and skips `_template` at 278.
  - The only effort rule sits at 323-325: `model pinned without effort`.
  - `verifyContracts(repoRoot)` is at 637. `toExitCode` is at 673.
  - It imports `extractFrontmatter`, `isFrontmatterError` from `../../hooks/infrastructure/frontmatter-utils`.
  - Add the oracle and its checker here. The existing 323-325 rule stays.
- `.claude/hooks/tests/contracts-verify.test.ts` (371 lines, fixture harness `setupFixture` / `run(tree)`, tests T01-T28). Add oracle, template, slot/worker and regeneration tests.
- `.claude/skills/_shared/scripts/make-batch-slots.sh`: add `model: claude-opus-5-5` and `effort: medium` to the heredoc at lines 12-28.
- `.claude/skills/meta-batch-slot-{1..5}/SKILL.md`: regenerate them with the script. Do not hand-edit them.
- `.claude/skills/_template/SKILL.md:25-26`: change `model: claude-opus-4-8` to `claude-opus-5-5`, keep `effort: medium` and keep the trailing comments.
- The `model:` / `effort:` lines of every top-level `.claude/skills/<name>/SKILL.md` in the table below. Where the table says "add", add the two lines to the frontmatter.
- meta-create-skill scaffolds, so new skills start at the W1-A default:
  - `.claude/skills/meta-create-skill/kit/skill-template.md:7-8` (now `claude-opus-4-8` / `low`)
  - `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md:7-8` (now `claude-opus-4-8` / `low`)
  - `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md:128-129` (now `claude-opus-4-8` / `medium`)
  - All three become `claude-opus-5-5` / `medium`.
- New scratch runner `.claude/workflow/scripts/run-slot-scratch.ts`. It launches the scratch `claude -p` run and writes the run receipt. (B)
- New check script `.claude/workflow/scripts/check-slot-scratch-run.ts`. It takes `--receipt <path> --child <path>` and writes the artifact. (B)
- New checker test `.claude/hooks/tests/check-slot-scratch-run.test.ts` with the brief's negative fixtures. It runs under `hooks:selftest`. (B)

Interfaces:
- Oracle shape, exported from `contracts-verify.ts`. The checker takes the oracle as a parameter so fixtures can pass their own.
  ```ts
  type Effort = 'low' | 'medium' | 'high';
  type AssignmentBasis =
    | { kind: 'operator-2026-09-23'; decision: 'W2-A' | 'W3/H-A' | 'S-A' | 'W1-A retired notice' } // 'W2-A' basis: ships now as a named W4-A exception (`forks/effort-table.md` "Correction (2026-09-23): W2-A lows ship now") (A)
    | { kind: 'paired_check'; record: string }; // repo-relative path to a committed W4-A record
  type ExpectedAssignment = { effort: Effort; basis: AssignmentBasis };
  const EXPECTED_MODEL = 'claude-opus-5-5';
  const DEFAULT_EFFORT: Effort = 'medium';
  const EFFORT_ORACLE: Readonly<Record<string, ExpectedAssignment>>; // the 16 non-medium entries only (6 high, 5 W2-A, 3 S-A, 2 retired notices) (A)
  const OPERATOR_2026_09_23: Readonly<Record<string, Effort>>;     // frozen copy of the same 16 names/efforts (A)
  ```
- Rules:
  1. Every top-level `.claude/skills/<name>/SKILL.md` must have `model` = `EXPECTED_MODEL`. Its `effort` must be `EFFORT_ORACLE[name].effort`, or `DEFAULT_EFFORT` when the name is absent. Directories without a `SKILL.md` (`_fixtures`, `_principles`, `_shared`, `admin-fetchmerge`) are skipped. Files nested below a skill directory are skipped.
  2. `_template/SKILL.md` must also match `EXPECTED_MODEL` / `DEFAULT_EFFORT`. Its frontmatter does not parse as YAML: `extractFrontmatter` reports "bad indentation of a mapping entry (6:15)" on `name: [prefix]-[action]-[object]`. So read `^model:` and `^effort:` line-wise and strip the `# ...` comments.
  3. A slot is a skill whose name matches `isSlotSkillName` (`meta-batch-slot-<n>`). Every skill with a `batch:` frontmatter key is a worker. Every worker's `model` and `effort` must equal every slot's `model` and `effort`. The finding is `slot-worker-pin-mismatch`.
  4. An oracle key with no `.claude/skills/<key>/SKILL.md` is a finding (`stale-oracle-entry`).
  5. An entry with `basis.kind === 'operator-2026-09-23'` must match `OPERATOR_2026_09_23[name]` exactly. So adding a new low or high on the operator's basis fails.
  6. An entry with `basis.kind === 'paired_check'` names a committed repo-relative record. This is how the repo records W4-A. Any future low assignment, or any change to an existing one, switches that skill's basis to `paired_check` and commits the record in the same change. (B)
     - The record must contain the W4-A comparison (effective effort recorded, repeated trials, fixed criteria, blind judge for design and copy, time and tokens) and an accepted verdict. The change review judges this. The verifier imposes no exact wording or format. (B)
     - The verifier mechanically rejects a missing record (`paired-check-record-missing`) and an empty or whitespace-only record (`paired-check-record-empty`). All other oracle checks still apply to the entry. (B)
     - A present, non-empty record passes only the mechanical check. It is not proof that the paired check passed. (B)
- These frontmatter fields are shared with `effort-dispatch-guard`: `model` and `effort` in SKILL.md, the `batch:` key marking a worker, and the slot name pattern `meta-batch-slot-<n>`. Both leaves read the same keys. The guard reads frontmatter at runtime. It does not import the oracle.
- Run receipt `.temp/opus-effort-pins/run-receipt.json`, written by `run-slot-scratch.ts`: (B)
  ```
  { argv: string[],               // the exact claude CLI arguments the runner spawned (B)
    cwd: string, session_id: string, // session_id from `claude -p --output-format json` (B)
    slot: "meta-batch-slot-1", worker: string, handoff_path: string,
    tool_use_id: string,          // from the captured PreToolUse(Skill) payload in .temp/hook-capture/ (B)
    agent_id: string, child_transcript_path: string } // from the captured SubagentStop payload (agent_id, agent_transcript_path) (B)
  ```
- Checker CLI: `bun .claude/workflow/scripts/check-slot-scratch-run.ts --receipt <run-receipt.json> --child <child transcript>`. (B)
  - It reads the `--child` path directly and does not derive it. The path must equal `receipt.child_transcript_path`. (B)
  - Every child entry's `agentId` must equal `receipt.agent_id`, and its `sessionId` must equal `receipt.session_id`. Otherwise the result is `unrelated-child`. (B)
  - `receipt.argv` must contain `--model <m>` where m is not `claude-opus-5-5`, and `--effort <e>` where e is not `medium`. Otherwise the result is `no-contrasting-session`. (B)
  - The child must have at least one assistant entry (`no-assistant-requests`). Every assistant entry must carry `effort` (`effort-missing`), and must show `message.model` = `claude-opus-5-5` and `effort` = `medium`. (B)
- Scratch-run artifact `.temp/opus-effort-pins/slot-scratch-run.json`: (B)
  ```
  { receipt_path, argv, session_id, agent_id, slot: "meta-batch-slot-1", worker, child_transcript_path, host_version, assistant_entries: [{ model, effort, version }], pass: boolean, failure: string | null } (B)
  ```

Resulting assignment (83 top-level SKILL.md files). Every row ends on model `claude-opus-5-5`. "Lines" is the current `model:`/`effort:` line pair. "add" means that no pin exists today.

| # | skill | current model / effort | lines | model | effort | basis |
|---|---|---|---|---|---|---|
| 1 | `admin-activate-partner` | claude-opus-4-8 / medium | 9-10 | claude-opus-5-5 | medium | default |
| 2 | `admin-activate-workspace` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 3 | `admin-apply-framework-update` | none | add | claude-opus-5-5 | low | W1-A retired notice |
| 4 | `admin-bootstrap-operator-ds` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 5 | `admin-create-resume-state` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 6 | `admin-design-mini-blueprint` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | high | W3, H-A |
| 7 | `admin-factory-update` | sonnet / medium | 3-4 | claude-opus-5-5 | low | W2-A, W4-A exception per Q3 correction | (A)
| 8 | `admin-project-init` | claude-opus-4-8 / medium | 3-4 | claude-opus-5-5 | medium | default |
| 9 | `admin-project-status` | claude-opus-4-8 / medium | 3-4 | claude-opus-5-5 | low | W2-A, W4-A exception per Q3 correction | (A)
| 10 | `admin-satellite-approve` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 11 | `admin-satellite-decommission` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 12 | `admin-satellite-decommission-abort` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 13 | `admin-satellite-decommission-stage2` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 14 | `admin-satellite-help` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | low | W2-A, W4-A exception per Q3 correction | (A)
| 15 | `admin-satellite-mark-handoff` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 16 | `admin-satellite-network-decommission` | claude-opus-4-8 / medium | 8-9 | claude-opus-5-5 | medium | default |
| 17 | `admin-satellite-publish-cadence` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 18 | `admin-satellite-reject` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 19 | `admin-satellite-republish` | claude-opus-4-8 / medium | 9-10 | claude-opus-5-5 | medium | default |
| 20 | `admin-satellite-resume` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 21 | `admin-satellite-status` | claude-opus-4-8 / medium | 11-12 | claude-opus-5-5 | medium | default |
| 22 | `admin-schema-sync` | none | add | claude-opus-5-5 | low | W1-A retired notice |
| 23 | `admin-select-blueprint` | claude-opus-4-8 / medium | 3-4 | claude-opus-5-5 | medium | default |
| 24 | `admin-select-extensions` | claude-opus-4-8 / medium | 3-4 | claude-opus-5-5 | medium | default |
| 25 | `arch-create-analytics-config` | claude-opus-4-8 / medium | 13-14 | claude-opus-5-5 | medium | default |
| 26 | `arch-create-ia` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | high | W3, H-A |
| 27 | `arch-create-wireframe` | claude-opus-4-8 / medium | 8-9 | claude-opus-5-5 | high | W3, H-A |
| 28 | `arch-define-entity` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | low | W2-A, W4-A exception per Q3 correction | (A)
| 29 | `arch-design-landing-wireframe` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 30 | `arch-differentiate-satellite-anatomy` | claude-opus-4-8 / medium | 9-10 | claude-opus-5-5 | low | S-A |
| 31 | `arch-discover-page-schema` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 32 | `arch-discover-providers` | claude-opus-4-8 / medium | 6-7 | claude-opus-5-5 | medium | default |
| 33 | `arch-template-build-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 34 | `cast-draft-changelog` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 35 | `cast-satellite-status-report` | claude-opus-4-8 / medium | 9-10 | claude-opus-5-5 | medium | default |
| 36 | `design-bootstrap-image-slots` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 37 | `design-compose-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 38 | `design-create-components` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 39 | `design-create-compositions` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 40 | `design-create-design-system` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 41 | `design-create-mockup` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 42 | `design-shape-extraction-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 43 | `design-variant-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 44 | `dev-anonymize-dom` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 45 | `dev-assemble-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 46 | `dev-build-astro` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 47 | `dev-build-redirects` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 48 | `dev-cf-domain-purchase` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 49 | `dev-cf-pages-deploy` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 50 | `dev-cf-workers-deploy` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 51 | `dev-cf-workers-setup` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 52 | `dev-create-pitch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 53 | `dev-extract-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 54 | `dev-index-urls` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 55 | `dev-lens-connector` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 56 | `meta-batch-slot-1` | none | add | claude-opus-5-5 | medium | X1-A slot (generated) |
| 57 | `meta-batch-slot-2` | none | add | claude-opus-5-5 | medium | X1-A slot (generated) |
| 58 | `meta-batch-slot-3` | none | add | claude-opus-5-5 | medium | X1-A slot (generated) |
| 59 | `meta-batch-slot-4` | none | add | claude-opus-5-5 | medium | X1-A slot (generated) |
| 60 | `meta-batch-slot-5` | none | add | claude-opus-5-5 | medium | X1-A slot (generated) |
| 61 | `meta-create-blueprint` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 62 | `meta-create-extension` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 63 | `meta-create-skill` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 64 | `meta-update-skill-subroutines` | claude-opus-4-8 / medium | 3-4 | claude-opus-5-5 | medium | default |
| 65 | `_template` | claude-opus-4-8 / medium | 25-26 | claude-opus-5-5 | medium | W1-A template |
| 66 | `test-audit-backlink-portfolio` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 67 | `test-audit-deliverable` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 68 | `test-audit-design-impeccable` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 69 | `test-audit-journey-strategy` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | high | W3, H-A |
| 70 | `test-audit-satellite-network` | claude-opus-4-8 / medium | 9-10 | claude-opus-5-5 | medium | default |
| 71 | `test-audit-technical-seo` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | high | W3, H-A |
| 72 | `test-check-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 73 | `test-content-quality` | claude-opus-4-8 / medium | 6-7 | claude-opus-5-5 | low | W2-A, W4-A exception per Q3 correction | (A)
| 74 | `test-meta-tag-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 75 | `test-schema-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 76 | `test-verify` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 77 | `write-batch` | claude-opus-4-8 / medium | 7-8 | claude-opus-5-5 | medium | default, batch worker = slot pin |
| 78 | `write-content` | claude-opus-4-8 / medium | 6-7 | claude-opus-5-5 | medium | default |
| 79 | `write-draft-landing-copy` | claude-fable-5-1 / medium | 9-10 | claude-opus-5-5 | high | W3, H-A |
| 80 | `write-draft-pitch-copy` | claude-fable-5-1 / medium | 7-8 | claude-opus-5-5 | medium | default |
| 81 | `write-network-link-plan` | claude-opus-4-8 / medium | 6-7 | claude-opus-5-5 | medium | default |
| 82 | `write-satellite-content` | claude-fable-5-1 / medium | 8-9 | claude-opus-5-5 | low | S-A |
| 83 | `write-satellite-publish-cadence` | claude-opus-4-8 / medium | 8-9 | claude-opus-5-5 | low | S-A |

Totals: 6 high, 10 low (5 W2-A, 3 S-A, 2 retired notices), 67 medium (61 live skills, 5 slots, `_template`). The 5 W2-A lows ship now as a named W4-A exception (`forks/effort-table.md` "Correction (2026-09-23): W2-A lows ship now"). (A)
 N1-A's "8 low" counts the 8 live lows. The 2 retired notices are the separate "retired notices low" clause. The 10 batch workers stay medium, which equals the slot pin.

End-to-end (X1-A scratch run):
1. Create the scratch consumer `.temp/opus-effort-pins-live/`. Follow the precedent in `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` (read only). Copy `.claude/` from the working tree and add a fixture batch worker `test-live-batch` with `batch:` and `claude-opus-5-5` / `medium`.
2. Run `bun .claude/workflow/scripts/run-slot-scratch.ts --consumer .temp/opus-effort-pins-live`. It spawns `TAMDOMA_CAPTURE_HOOK_STDIN=1 claude -p --output-format json --model sonnet --effort high '<invoke meta-batch-slot-1 with a handoff naming test-live-batch>' --dangerously-skip-permissions` in the consumer. It then writes `.temp/opus-effort-pins/run-receipt.json` from its own argv, the JSON result's `session_id`, and the captured PreToolUse(Skill) and SubagentStop payloads. (B)
3. Run `bun .claude/workflow/scripts/check-slot-scratch-run.ts --receipt .temp/opus-effort-pins/run-receipt.json --child <receipt.child_transcript_path>`. It writes the artifact and exits 0 only on pass. (B)

Exclusions:
- Nothing under `issues/`.
- No runtime hook changes (`pretool-skill.ts`, `subagentstop-skill.ts`, `skill-completion.ts`, `skill-registry.ts`). The runtime mismatch block belongs to `effort-dispatch-guard`.
- No edits under `write-satellite-content/scripts/`, `test/` or `data/`.
- No `settings.json`, personal or managed settings edits.
- `.claude/agents/_template/agent.md:10` (`claude-opus-4-8` / `low`) is an agent, not a skill. Out of scope.
- `.claude/workflow/skill-dependencies.yaml` carries no model or effort. Leave it alone.
- No paired checks and no new tiers. The W3 high list, S-A and the W2-A lows are named W4-A exceptions. (A)

Dependencies: none. The oracle reads frontmatter only. It needs no guard or generator code.

Credentials: none.

Docs relied on (read 2026-09-23):
- code.claude.com/docs/en/skills: frontmatter `model` and `effort`. With `context: fork`, `model` sets the subagent model. `effort` overrides the session effort while the skill is active.
- code.claude.com/docs/en/model-config: "Frontmatter effort applies when that skill or subagent is active, overriding the session level but not the environment variable." The session level comes from `--effort` / `/effort` / `CLAUDE_CODE_EFFORT_LEVEL`, then settings, then the model default (Opus 5.5 defaults to medium). So a session started with `--effort high` still runs a medium-pinned forked skill at medium, which is what the scratch run proves. "Opus 5.5 requires Claude Code v2.1.280 or later."
- code.claude.com/docs/en/cli-reference: `--effort` sets "the effort level for the current session". `--model` "Sets the model for the current session".
