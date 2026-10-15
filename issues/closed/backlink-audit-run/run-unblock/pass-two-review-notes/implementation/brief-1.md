# Brief 1: analysis-completion checker + promotion smoke analysis/ exclusion

## 1. Goal

Implement plan decisions D1, D2, D3 (the binding contract) and D5 for leaf
`pass-two-review-notes`: create the single binding gate script
`.claude/skills/test-audit-backlink-portfolio/scripts/check-analysis-completion.ts`
and teach `smoke-promotion.ts` the new `analysis/` run-root subtree. This
unit's chunk lands first in wave 1; it shares no paths and no test resources
with the sibling units.

## 2. Numbered acceptance criteria

1. `bun scripts/check-analysis-completion.ts --run-root <dir>` exits 0 and
   prints a pass line on a run folder carrying all eight artifacts present,
   non-empty, well-formed and bound.
2. It exits 1 printing one `FAIL <kind>: <path>` line per failure, collecting
   every failure in one run; a failing artifact path is named verbatim.
   Kinds: `missing`, `empty`, `invalid`, `status`, `findings`, `sha-mismatch`.
3. Missing or empty `report-team.md`/`report-client.md` fails naming the file.
4. Result JSONs `analysis/validation-pass-1-{team,client}.json` and
   `analysis/source-citation-{team,client}.json` must exist, be non-empty,
   parse as objects with exactly `report` (`"report-team.md"`/`"report-client.md"`
   matching the filename's side), `status`, `findings` (array),
   `report_sha256` (64-hex); `status` must be `"pass"`, `findings` must be
   empty, `report_sha256` must equal the sha256 of the corresponding report
   file's bytes. Any violation fails naming the result file.
5. `pass-2-note-{team,client}.md` must exist, be non-empty, and carry a
   `report_sha256: <64-hex>` line inside a leading `---` frontmatter block;
   the value must equal the corresponding report's sha256. Violations fail
   naming the note file.
6. `smoke-promotion.ts` still passes after `createRun` writes `analysis/`
   result files (the `unknown` top-level enumeration treats `analysis` like
   `raw`, an excluded subtree).
7. A deliberately broken case (flip one recorded sha) exits 1 naming the
   flipped file — evidence in your report.

## 3. Read-first list

- `plan.md` is already summarized here; the binding contract is section 4.
- `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts` —
  style to copy (plain asserts, mkdtemp, no framework).
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts` —
  the verifier that drives your script; read it end to end, your contract is
  exactly what it asserts.
- `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` —
  RunnerHalt/exit pattern.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/test-audit-backlink-portfolio/scripts/check-analysis-completion.ts`:
  arg `--run-root <dir>` (required; anything else -> usage error exit 2 or 1
  naming usage). Required artifact set, all relative to run_root:
  - `report-team.md`, `report-client.md` (non-empty files; compute sha256 of bytes)
  - `pass-2-note-team.md`, `pass-2-note-client.md` (non-empty; leading `---`
    frontmatter block containing `report_sha256: <64-hex>`; hex must equal the
    matching report's sha256 — team->report-team.md, client->report-client.md)
  - `analysis/validation-pass-1-team.json`, `analysis/validation-pass-1-client.json`,
    `analysis/source-citation-team.json`, `analysis/source-citation-client.json`
    (non-empty JSON object; `report` equals the report filename for its side;
    `status` exactly `"pass"`; `findings` an empty array; `report_sha256`
    equals the matching report's sha256)
  sha256 = `createHash("sha256").update(readFileSync(abs)).digest("hex")`.
  Exit 0 prints one line like `analysis completion ok: <run_root>`; exit 1
  prints `FAIL <kind>: <relative path>` per failure to stderr.
- EDIT `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`:
  - in `createRun`, after the pass-2-note writes, write
    `analysis/validation-pass-1-team.json` and the other three result files
    with `{report, status: "pass", findings: [], report_sha256}` computed
    against the just-written reports (mirrors the real post-leaf run layout).
  - in `promote`, extend the `unknown` filter so `entry !== "analysis"` joins
    `entry !== "raw"` (excluded subtree, same status as raw).

## 5. Do-not, reasons and exceptions

- Do NOT write or edit any test, fixture or verification script:
  `verify-analysis-completion.ts` is A's locked planned test; if it is wrong
  or stays red for a reason your contract cannot satisfy, return a mismatch
  with evidence.
- Do NOT touch `promote-deliverable.md`, package.json, subroutines/, or
  kit/fixtures — sibling units own them.
- Do NOT add flags, formats, or checks beyond section 4 (YAGNI).
- Do NOT weaken bindings (e.g., accepting missing frontmatter, trimming
  findings checks). The exception to every exclusion: a revised brief from A
  authorizing the change; otherwise return a mismatch naming the conflict.

## 6. Ordered steps

1. Read `verify-analysis-completion.ts` fully; the contract is its assertions.
2. Write `check-analysis-completion.ts` (criterion 1-5).
3. Build one tmp run folder by hand (copy reports from
   `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`, author
   notes + result JSONs against real sha256), run the script, expect exit 0.
4. Flip one recorded sha and one status; run twice, expect exit 1 naming the
   file each time (criterion 7 evidence).
5. Edit `smoke-promotion.ts` per section 4; run
   `bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`,
   expect `promotion smoke passed` (criterion 6).
6. `bun install --frozen-lockfile --backend=copyfile` in your worktree, then
   the section-7 command.
7. Commit your chunk; report per section 8.

Size: 2 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun run test:changed`

`test:backlink-analysis-completion` will still be red on your return — its
recording seeds land in a later wave and its banned-token scan targets files
siblings own. That red is expected; do not repair it. Every other selected
script must pass; `test:backlink-promotion-smoke` must be green.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted outputs: the exit-0 line, both
deliberate-break exit-1 lines, smoke `promotion smoke passed`, and the
test:changed tail. Commit message `feat(pass-two-review-notes): analysis completion checker`.
Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
