# Brief 1: provenance contract — technical SEO ingest writer (plan U1, D1)

## 1. Goal

`findings.json` gains a root object `provenance` whose first member is `target_host`, declared in the consumer contract and emitted by the ingest subroutine. Plan decisions D1. A later unit records one real `claude -p` ingest run on this doc and consumes its output; your doc edits must be complete and literal.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` declares the root `provenance` object, names `provenance.target_host` with its exact derivation (lowercase host of the crawl manifest `site` URL, one leading `www.` stripped, trailing dot stripped — never a folder slug), states packs without it are legacy and must not be matched by folder spelling, and bumps `schema_version: "2.0.0"` → `"2.1.0"`.
2. `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` instructs the writer to emit root `provenance.target_host` derived exactly as above (from `manifest.json` `site`, whose value is e.g. `https://mdconsultingny.com`), in the finding-model/output sections and its validation checklist. The `provenance` object stays open for later members (a sibling leaf adds crawl root/date).
3. `.claude/skills/test-audit-technical-seo/SKILL.md` `produces[].technical_seo_audit_pack` description names the `provenance.target_host` root field so consumers discover it.
4. No other files change. No folder renames, no dot/hyphen matching rules anywhere.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (Finding Model, Discovery Rules, Process step 7, Output, Validation checklist)
- `.claude/skills/test-audit-technical-seo/SKILL.md` (`produces:` block ~line 25)
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/manifest.json` — real crawl manifest; its `site` field is the provenance source
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these):

- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`

Interface produced: `findings.json` root `provenance.target_host: string`. Nothing else in the pack shape changes; finding arrays and every existing field stay as today.

Chunks that must land first: none. Shared test resource: none (docs only; the pack-selection test that reads the eventual recording is another unit's problem — its reds are expected and not yours to fix).

## 5. Do-not, reasons and exceptions

- Do not edit `service-page-coverage.md`, any backlink file, or any script — those are other units; touching them forks their diffs. Exception: a revised brief from A.
- Do not add fields beyond `provenance.target_host` to the contract (e.g. crawl_root, crawled_at) — scope is the binding fork; sibling leaves add theirs. Exception: none.
- Do not write or edit any test or fixture. Exception: none; a worker writes and edits no test.
- Do not change finding shapes, categories, or handler rules in ingest — the recording replays this doc; stray changes contaminate it. Exception: the `provenance` emission instruction itself.

Reasons restated: this leaf's locked decision is host-identity-by-provenance only; pack consumers, scripts, and tests are owned by sibling units; contract surface stays minimal.

## 6. Ordered steps

Advisory size: 3 files, under 12 turns.

1. `consumer-design-notes.md`: bump `schema_version` to `2.1.0`; add a short `## Provenance` section declaring root `provenance.target_host`, its derivation, and the legacy rule. (AC1)
2. `spider-findings-ingest.md`: add `provenance` emission — in Finding Model or Output, state the root object `provenance` with `target_host` derived from the crawl manifest `site` field per the normalization above; extend the Process step 7 note or add a line so the writer knows it is required; add a checklist line in Validation. (AC2)
3. `SKILL.md`: extend the `technical_seo_audit_pack` produces description to name `provenance.target_host` (one phrase, same line style). (AC3)
4. Run the changed-test command in section 7; `test:backlink-pack-selection` red on a missing recording fixture is expected, everything else green. (AC4)

## 7. Commands

Changed tests (worktree = your checkout path below):

```bash
cd <worktree> && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun .claude/workflow/scripts/run-test-changed.ts
```

Expected outcome: `test:redirect-continuity`, `test:redirect-continuity:tsc` green; `test:backlink-pack-selection` shows its planned reds (`ENOENT` on `kit/fixtures/recordings/technical-pack-selection/output/findings.json`) — record it as expected-red, not a failure you caused.

## 8. Done-when, evidence and report

Docs declare and instruct `provenance.target_host` exactly; schema_version is `2.1.0`; SKILL.md names the field; no other files touched; one commit on your worktree HEAD (message like `docs(technical-seo): declare findings provenance.target_host`). Return the commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
