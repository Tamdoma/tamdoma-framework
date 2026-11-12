# check.review — slot A

- base: `origin/main` (90c634004ca5a566df3af2cce4735128f874cff7)
- head reviewed: `e8cad1a170b90cc644aeea6dd643ff5638b7fec9`
- diff reviewed: 20 files, +2407/−2 (`scripts/` 10 files, `SKILL.md`, `kit/deploy-guide.md`, `.claude/hooks/tests/client-handover.test.ts`, registrations)
- evidence: `check criteria-1to7: 0` and `check c8-package-build: 0` cited in `implementation/report.md`; design, plan.md, briefs, and the full diff read in the worktree; real run artifacts at `/tmp/handover-c8-hrea/` inspected (meta.json, package, extracted build)

## Fixes

- **Fix 1 — `footerCredit: 'remove'` is a silent no-op when `src/data/footer.json` is absent.** Source: real run on Stopsol `c9e1e3417` (criterion 8 project). Its kept tree has no `src/data/footer.json` — footer data lives in `src/data/shared/site-chrome.json` — so `footerCreditLiteral()` returns null, `buildScanTerms` adds no term, and the change list prints `footer credit removed` while the agency credit ships in `source.zip`. Consequence today: the operator answers "remove" at the documented gate, sees "footer credit removed" in the review, and the package still contains the credit; `write` records nothing because there was never a scan term. The existing `extraTerms` answers key would cover this but is undocumented (Fix 2). Repair: document the literal's source file in SKILL.md and make the no-hit case visible (report the credit literal as unresolved in the review/change list instead of claiming removal), or make the scan term independent of that one file. Hits criterion 4 (`residue: none` cannot be reached for a term the scan never names) and the design gate "agency footer credit keep or remove".
- **Fix 2 — the `--answers` file schema is undocumented, and gate answers have no documented home.** Source: real invocation path — SKILL.md tells the agent to ask six gate questions and write "the `--answers` JSON file", but names no keys. `parseAnswers` enforces a closed schema (`site`, `includeDist`, `footerCredit`, `rows`, `media.{copy,include,prefixes}`, `extraTerms`) and fails on any unknown key, so an agent answering "media: yes" naturally writes `{"media": true}` or `{"media": {"copy": true}}` and gets a run-stopping `fail`, or omits `rows` and every inventory row defaults to "not answered". `media.prefixes` and `extraTerms` exist only in test code. Consequence today: first real use outside the test file stalls or silently exports remote media and unanswered rows. Repair: document the answers file shape and key meanings in SKILL.md (or a kit answers template). Hits criterion 1/4/5 gate behavior and the design line "answers … as a file".
- **Fix 3 — inventory rows carry no owner; criterion 6 requires "owner and action".** Source: design line "with an owner (agency, client, unknown) and an action … answered per row at the gate" and criterion 6 "INVENTORY.md shows owner and action". `parseAnswers` accepts only action strings for `rows` (closed `ROW_ACTIONS`), `Row` has no owner field, and `renderInventory`/`printReview` emit `key | subject | record | action` only. Even an agent who knows the owner cannot record it; the handover inventory a client uses to execute transfers lacks who owns each service. Consequence today: criterion 6 as written is unmet and the criterion-6 test passes without asserting owner. Repair: add `owners` (or `rows.<key>.owner`/`action`) to the answers schema, carry it into `INVENTORY.md` and the review `row` lines, and extend the criterion-6 assertion. This is a design-decision surface, so it hands to A.

## Nits

- **Nit 1 — `--commit` is not normalized.** The package folder, DEPLOY.md and report name whatever was passed (`c9e1e3417` on the real run); a full or differently-shortened sha of the same commit names a different folder. Deferred: `git archive` accepts both and the value is recorded; promoted if two exports of one commit must collate.
- **Nit 2 — `remoteSize` GET fallback buffers the whole body** (`await res.arrayBuffer()`) only to read `content-length`, inside a 6 s timeout; an oversized file without HEAD/length support reads many MB to return `-1`. Deferred: bounded by timeout and only affects reported sizes; promote if a real run stalls.
- **Nit 3 — `write` trusts the last apply's `review.json`.** Edits to `work/` between apply and write are zipped silently while `unlisted`/`agentEdits` reflect the stale base; recompute or refuse on drift. Deferred: the documented flow applies until clean, and residue is recomputed in `write`.
- **Nit 4 — `uploadsSkipped` is computed in `planMedia` but printed nowhere.** An `include` entry under the uploads base is dropped without review evidence (only the generic `media … uploads` preview line remains). Deferred: previews name uploads media and the storage row covers transfer.
- **Nit 5 — scan/diff read every kept file as utf8 text**, so binary `public/` assets can yield false-positive hits or garbage diff lines. Deferred: `isProbablyText` gates diff output and terms rarely collide with binary bytes.
- **Nit 6 — `runtimeVersions` records the exporter's Bun version**, not the consumer's toolchain. Deferred: consumers run their own installed bun; cosmetic.

## Operator actions

none.

## Verdict

`fix` — three Fixes above; each names its realistic source, today's consequence, and the criterion or design contract it hits. All five planned checks were green at head; no check rerun needed (no code change since, evidence on file).
