# Review A: unit-spec-yaml

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Reviewed head: `4c1646e4b`
Phase: `check.review` (initial, slot A). `debate: no` — no positions/rebuttals to consult, expected.

## Verdict: `nits`

## Scope reviewed

- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — `readUnitSpec` now parses whole file via shared `parseYamlObject`; `extractFrontmatter`/`isFrontmatterError` import and branch removed.
- `.claude/hooks/tests/context-embed.test.ts` — fixtures converted to bare `.yaml` via `unitSpecYaml` builder; added malformed-YAML, missing-file, and voice-null cases; rooted-path case kept on `.yaml`.
- `.claude/hooks/tests/rule-pipeline-order.test.ts` — unit-spec fixture converted fenced `.md` → bare `.yaml`; assertions untouched.
- `.claude/hooks/checksums.json` — exactly the three touched files' entries updated; surgical per D5.

## Acceptance criteria

- AC1 (C1): Pass. Passing test asserts `context-embed-validated` + zero blocks on a bare `.yaml` spec with populated `inputs.voice`, running the real rule against the real `write-content` manifest (`embed_as: inputs.voice` confirmed at SKILL.md:47). Producer greps re-run verbatim: `grep -rn "frontmatter"` on both prep dirs → one hit (`extract-unit-specs.md:165`, reads wireframe input, not emission); `grep -rlnF "[unit_id].yaml"` → `unit-spec-generation.md` (Step 3, bare), `extract-unit-specs.md` (Step 5, bare), `SKILL.md` (index ref). `extractFrontmatter` absent from `context-embed.ts` (grep exit 1). `contracts.md:331` "unit spec frontmatter" is loose wording as plan D2 judged — verified, no fenced emitter.
- AC2 (C2): Pass. Malformed YAML (`inputs: [unclosed`) → `context-embed-spec-unreadable`; missing file → `context-embed-spec-unreadable`; `voice: null` → `context-not-embedded`. Embed check untouched. Fail-closed path confirmed in `frontmatter-utils.ts`: `parseYamlObject` throws on non-object/empty/array → caught → null → block.
- AC3 (C3): Pass. `bun test --isolate ./.claude/hooks/tests/context-embed.test.ts` → 5 pass, 0 fail (re-run by me at head). Pipeline-order test → 3 pass.
- AC4 (C4): Pass. Re-run at head: `bun run hooks:typecheck` → 0; `AKROGON_BASE=… bun run hooks:parity && bun run contracts:verify` → 0 (parity 17/0; pre-existing `malformed outputs_written` warnings on `test-audit-backlink-portfolio`, unrelated, contracts ok).

## Docs surface

No agent or human doc describes `readUnitSpec`'s parse path — `docs/` and `.claude/hooks/AREA.md` have zero `context-embed`/`unit_spec` mentions. No documented behavior changed. No AREA.md in the diff.

## Findings

### Fixes

None.

### Nits

- N1 — Fixture drift from the live Step 3 template. `unitSpecYaml` mirrors the template's core fields but omits `content_origin` (now mandatory on generated specs per `extract-unit-specs.md` Step 3) plus `title`, `team`, `sections`, `internal_links`; and the `rule-pipeline-order` fixture writes `voice: "Embedded voice"` as a bare string, not the nested voice object prep emits. Nothing under test reads those fields, so this is realism only, not a defect — but the fixtures now sit one template revision behind the documented producer shape.

## Verification evidence

All commands re-run at head `4c1646e4b` (code change present in diff, so evidence re-generated rather than trusted):

- `bun test --isolate ./.claude/hooks/tests/context-embed.test.ts` → 5 pass, 0 fail
- `bun test --isolate ./.claude/hooks/tests/rule-pipeline-order.test.ts` → 3 pass, 0 fail
- `bun run hooks:typecheck` → exit 0
- `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625 bun run hooks:parity && bun run contracts:verify` → exit 0

Report claims (commits, surgical checksums, bun.lock revert, selftest 1880/0 at this head) all consistent with the diff. Unplanned-but-necessary repair of `rule-pipeline-order.test.ts` verified: it was the one consumer of the dead fenced convention, repair is minimal and correct.

---

# Merge evidence (slot A)

Rebase target: `origin/main` = `34338b540a44fcfc37f36c660daae7a3297518aa` ("Fix jsconfig.json missing comma and add validity test")
Prior reviewed head: `4c1646e4b` — rebased head: `807730e90`
Rebase: clean, no conflicts (4 commits replayed verbatim; range-diff not required).

Checks re-run post-rebase at `807730e90` (new `AKROGON_BASE` from `akrogon config`):

- `bun run hooks:parity` → exit 0 (17 pass, 0 fail)
- `bun run contracts:verify` → exit 0 (pre-existing `malformed outputs_written` warnings on `test-audit-backlink-portfolio`, unrelated)
- `test_changed` (`AKROGON_BASE=34338b540…` + parity + contracts) → exit 0
- `bun run hooks:selftest` → exit 0 (1880 pass, 0 fail, 122 files)

No reusable lesson from N1 (fixture drift is a case-specific observation, not a mechanism).

Pending: fast-forward push `HEAD:main`.
