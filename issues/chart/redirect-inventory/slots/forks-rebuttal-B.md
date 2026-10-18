# Redirect inventory: rebuttal B

## R1. Item 9: retract the inventory-schema expansion, but correct the coverage claim

No current reader acts on a hashbang exception or an excluded-row count. Proposal reads only inventory entries (`.claude/skills/dev-build-redirects/scripts/propose-map.ts:45`, `:50`). Verification likewise iterates entries (`.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:319`). Today the producer throws on fragments, so no existing hashbang-exception contract is being lost (`.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:124`). My earlier schema/type/reader expansion in merged item 9 is unnecessary for the agreed server-path scope.

The concrete defect if only the producer changes is the verifier's claim. It can return PASS while still describing its surface as “every crawled-200 URL”, although hashbangs and assets were removed before it read the inventory (`.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:358`, `:361`). Its `excluded_200` list means approved-map exclusions among inventory entries, not rows filtered out during collection (`:291`, `:366`). Leaving these meanings unstated makes the report overclaim coverage. It does not prove that the remaining server-path rules are wrong.

**Exact fix:** take A's summary approach, with these bounded changes:

- Put the selected run ID, manifest/provenance reference, derived counts and original hashbang URLs with their exclusion reasons in the prep command's JSON summary. Require the prep subroutine to record that summary in its existing execution log and identify client routes as outside server-path coverage. The current prep text does not yet require recording it (`.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md:23`, `:31`), while the parent already owns an execution log with Summary, Deliverables, Decisions and Handoff Notes (`.claude/skills/test-audit-technical-seo/SKILL.md:341`, `:424`). No new report file or handoff input is needed.
- Narrow the verifier's `coverage_basis.surface` to eligible crawled HTML/PDF server paths present in the inventory, plus emitted rules. State that collection exclusions and client routes are reported in the prep log. Update the matching coverage descriptions in `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md:47`, `:49` and `.claude/extensions/redirect-continuity/extension.md:5`, `:21`. The report schema already accepts a nonempty surface string, so this needs no schema change (`.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json:16`).

With those changes, no required automated decision is lost by keeping exceptions in the recorded prep summary. A machine-enforced client-route migration verdict would be additional scope. I withdraw the claim that exceptions must be added to the inventory merely because downstream readers do not consume them.

## R2. Item 5: retain collision detection for PDFs too

Merged item 5 says only distinct HTML query variants fail (`issues/chart/redirect-inventory/slots/forks-merged.md:9`), although item 3 includes PDFs (`:7`). Two eligible PDFs such as `/download?id=1` and `/download?id=2` can collapse to the same server path just as HTML can. The current duplicate check applies to all projected entries, not HTML alone (`.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:219`).

**Exact fix:** replace “distinct HTML query variants” with “distinct eligible HTML or PDF query variants”. Keep the original URLs and conflicting normalized path in the error. Test a PDF collision as well as HTML, and confirm that asset query variants are filtered before collision detection.

## R3. Items 10–11: a bounded CSV-projection part can transfer before the new crawl

I retract the blanket one-leaf recommendation if it holds all local work for the new outside call. The real-producer rule requires an actual producer-to-reader good case at each repaired boundary, then permits synthetic variations. It does not require a fresh outside call for every boundary (`issues/chart/framework-update-clean/slots/sysmap-merged.md:104`).

An existing Screaming Frog recording can supply the CSV boundary now: `issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/internal_all.csv:1` has a UTF-8 BOM and the required columns. Lines 2–7 contain six status-200 HTML rows with MIME parameters, including a query-bearing URL on line 4. The real CLI command and output are recorded in `issues/chart/seo-crawl-evidence/forks/schema-capture.md:42`, `:43`, `:44`. This is not a hand-written CSV good case.

I checked the recording's identity without changing it. Current LF bytes hash to `6455dc635a772fcb84ebc8be1988b050ff3436d9a57b078ddaf879cc92c044be`. Restoring CRLF reproduces `ed034a992242ba01a77f80da154f71eeb31c2eb14e559c9a76f5b36ec622bfcf`, the recorded digest at `recordings/sd-controlled-2026-10-13/SHA256SUMS:3` under that same chart. Repository line-ending normalization explains the difference (`.gitattributes:1`). Do not claim the checked-out bytes themselves match the recorded digest.

**Exact fix:** allow a narrow CSV-projection leaf to transfer now: shared parser reuse, required columns, MIME filtering, anchor/hashbang classification, collision diagnostics and summary accounting. Its acceptance must replay that recorded CSV through the changed production projection, then the real inventory schema/reader, and add synthetic PDF, asset, fragment, missing-column and collision variations. A fixture manifest may supply local test context, but must be labelled synthetic and must not be claimed as proof of real run binding. Transfer is available now. Completion still requires those checks to pass.

Keep approved-profile selection, fresh-pull result binding, existing-run provenance validation and the shared public-site crawl in the remaining leaf. The old CSV has no PDF/asset or JavaScript-discovery good case, and its controlled target had no script (`issues/chart/seo-crawl-evidence/forks/schema-capture.md:47`). It cannot discharge the shared crawl requirement. Keep that requirement visibly pending on the chart, including the inventory built from the real selected run (`issues/chart/redirect-inventory/INTAKE.md:54`, `:57`). Do not call the whole chart handed off on the strength of the partial transfer.

The 2026-10-13 grant is recorded under seo-crawl-evidence and its plan (`issues/chart/seo-crawl-evidence/CHART.md:27`). I do not rely on it as authorization for this new public-site proof. Holding that outside call until the applicable grant is established does not require holding the independently evidenced CSV repair.
