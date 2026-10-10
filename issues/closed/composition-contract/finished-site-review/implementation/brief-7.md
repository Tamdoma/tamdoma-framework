# Brief 7 — check.fix wave C: template-family live proof

## 1. Goal

Close B's final `Handed to A` item: a real `claude` recording in which a `design-compose-batch` finding binds to a `unit_type: template` producer unit, plus refreshed `unacceptable`/`acceptable` recordings under the corrected prompt (`573bfde28` changed the template-binding instruction after the last captures). Extend the replay to prove the template branch stages a valid compose repair handoff.

## 2. Acceptance criteria

1. Fixture gains one template-family route `/services/water-main-repair` in BOTH `kit/fixtures/finished-site-review/{acceptable,unacceptable}/dist/`: a flat `services/water-main-repair.html` page consistent with each fixture's quality (acceptable renders its needed booking action; unacceptable omits it). `routes[]` in each `.build-origin.json` gains `"/services/water-main-repair"` (sorted); recompute `build_id` exactly how U1 derived it (sha256 of the sorted route list — verify against the existing value before trusting, else reuse the existing constant verbatim and record why in the report) and keep `project/.build-published.json` identical to it in each fixture.
2. `capture.ts` driver updated: assembly manifest/page-map/project sources/writer manifest/content gain the new page as normal rows (it is assembled, not finalize-owned); the compose manifest gains `{unit_id: service, unit_type: template, path: templates/service.json}` covering BOTH service routes, with the compose `reads.repair` fields; `design/compositions/templates/service.json` fabricated — unacceptable case omits the needed action (e.g. the booking/emergency action the page purpose needs), acceptable case declares it. Keep all existing seeds (assembly-lost action, composition-omitted action on drain-clearing, writer-flattened list, status-page defect on `/404.html`) intact.
3. Two fresh real sessions via `launchSkillSession` (existing knobs): `recordings/review-unacceptable/` regenerated with `SITE_REVIEW_CASE=unacceptable`, `recordings/review-acceptable/` regenerated with `SITE_REVIEW_CASE=acceptable`. Committed verbatim, `meta.json` pins source/revision/date/command.
4. `review-unacceptable` `findings.json` must include a `design-compose-batch` finding on `/services/water-main-repair` whose emitted repair entry carries `unit_id: service` (the template family), `path: templates/service.json`, `producer_output_dir` = the compose manifest's output dir, plus the compose `reads.repair` fields. Prior seeds must still appear (dev-assemble, custom compose on drain-clearing, write-batch, operator on /404.html). If the run misses the template finding, re-record once; still missing → mismatch with the recorded findings verbatim.
5. `recordings/review-acceptable/` — empty findings, `result: pass`, filled `unproven`, all 5 routes × 2 widths in `capture-manifest.json` with real distinct PNGs.
6. `.claude/hooks/tests/finished-site-review.test.ts` extended: replay asserts the template-producer entry's `unit_id`/`path`/`spec_path`/`producer_output_dir` and that `batch-lane repair` on the compose-filtered envelope stages a `design-compose-batch` handoff whose unit carries `path`/`output_path` resolving under the compose output root (not the astro project). Route census assertions updated to 5 routes. `Test-Change:` trailer on the commit if existing expectations change.
7. Green: `bun test ./.claude/hooks/tests/finished-site-review.test.ts`, `site-capture.test.ts`, `file-format-capture.test.ts`, `operator-dispositions.test.ts`, `gate-repairs-adapter.test.ts`; `hooks:parity`; `contracts:verify`. README documents the 5-route shape.
8. Do not touch `issues/`, `.env`, `checksums.json` (A regens), or production code — a defect found mid-run is a mismatch with evidence.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/composition-contract/finished-site-review/review-B.md` — tail section "check.repair — template binding" + Handed to A
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — the corrected template binding text
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — driver (SITE_REVIEW_CASE already parameterized; compose/writer manifests already fabricated by U5)
- `.claude/hooks/tests/finished-site-review.test.ts` — replay structure
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (~line 138–170) — real template unit shape `{unit_id: <family>, unit_type: template, path: templates/<family>.json}`
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/` — reshaped 4-route fixtures
- `.claude/skills/test-verify/test/site-capture.test.ts` — route-count assertions to keep green

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,unacceptable}/dist/**` (new page + build record)
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,unacceptable}/project/.build-published.json`
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts`
- `.claude/hooks/tests/fixtures/finished-site-review/recordings/{review-unacceptable,review-acceptable}/` (regenerated)
- `.claude/hooks/tests/fixtures/finished-site-review/README.md`
- `.claude/hooks/tests/finished-site-review.test.ts`
- `.claude/skills/test-verify/test/site-capture.test.ts` (only if route-count assertions need updating)

Consumed interfaces: `SITE_REVIEW_CASE`, `unit_type: template` binding rule in the subroutine, `producer_output_dir` passthrough, `batch-lane repair` per-producer filtered envelopes, `resolveStaticFile` (already serves `services/water-main-repair.html`).

Shared resource: `.temp/proof-34b/consumer-site-review` — yours alone.

## 5. Do-not, reasons and exceptions

- Never hand-edit recordings; re-record.
- No live `claude`/browser/network inside `.test.ts` — replay only.
- Do not weaken seeds or delete assertions; a failing prior seed after your changes is a defect to fix, not delete.
- If `claude` fails auth/quota → mismatch with verbatim error.
- The driver may need small edits (parameterized inputs for the new route); driver edits stay inside owned paths.

Reasons: proof integrity; the template branch is the one path B's re-check could not cover with committed artifacts.

## 6. Ordered steps

1. Read read-first; add the new route's HTML to both fixture dists, update `routes[]` + `build_id`/`published` consistency.
2. Update `capture.ts`: assembly row + page-map + writer unit + content file + compose template unit + `templates/service.json` per case.
3. Run unacceptable capture; verify the `design-compose-batch` template finding binds `unit_id: service` / `templates/service.json` / compose output dir. Re-record once if missed, else mismatch.
4. Run acceptable capture; verify pass/empty/unproven.
5. Extend the replay test (template entry shape + staged compose handoff under compose output root; census → 5); iterate to green.
6. README update; run §7; commit `check.fix: template-family live recording + replay` on your worktree.

Advisory size: ~6 source edits + 2 regenerated recordings; two live sessions; ~35 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus: `bun test ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts ./.claude/skills/test-verify/test/operator-dispositions.test.ts ./.claude/hooks/tests/gate-repairs-adapter.test.ts`. `bun install` first if needed.

## 8. Done-when, evidence and report

Criteria green with pasted outputs; recordings committed verbatim; template branch proven on real replay. `Test-Change:` trailer when an existing expectation changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
