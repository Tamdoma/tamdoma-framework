# Merged opening map: ownerless-reports

Sources: A (slots/triage-facts-A.md plus A's probes 2026-12-01), B (slots/map-B.md), C (slots/map-C.md). Base origin/main de118ad040.

## Closes (judgment closes at this chart's handoff review)

- #789 close (A,B,C): lab value is the median-LCP sample of up to 5 with spread in `pagespeed-samples.json` and `lcp_spread` in the ranked output (leaf pagespeed-lab-samples). No step on main compares two runs.
- #791 close (A,B,C): triage no longer treats a re-crawl as proof of a Report-Only stage and plans a direct header check (leaf csp-report-only-wording). Crawl capture needs a manual Screaming Frog profile change. B F-791a: a read-only header request in ingest is a smaller fix if `findings.json` still says "missing"; A: the finding is true until the enforcing header ships, so the wording is correct.
- #852 close (B,C; A agrees): approval shows and caps renewal, log records `auto_renew_requested` (leaf renewal-at-approval). Returned value and expiry: no recorded registrar reply carries them; the report's Expected does not ask for them.
- #893 close (B,C; A agrees): `manualChunks` puts site CSS and Tailwind preflight on `/_emdash/admin` under Vite 8 (emdash-static-parity). Decided not to fix.
- #896 close (A,B,C): not a defect by the report's own text; sender derived by design (`run-watch-install.ts:62`).
- #954 close (B, C option A; A agrees): the resolver rejects the retired single-pair shape on purpose with a recovery pointer; the lock is a per-project hand conversion with no framework change. B F-954b: design-create-mockup documents no hand-conversion route (recorded only).
- #677 close (C, A) vs leaf (B). B: build entry writes `.build-published.json`, deleting the per-site integration. A and C: the reported route (`redirect-rebuild`) no longer reaches the gates; a direct build-verify on a pre-September site still fails `PAGE_MAP_MISSING` after B's leaf, because page bindings come only from page assembly (installed-site-recovery Off route), so the leaf does not unblock old sites. Motion parse error never reproduced.
- #856 close (C, A) vs leaf (B). B: freeze only entries backed by a capture written this run. A: captures are written by `topic-facts.ts` fetching each `source_url` fresh (`arch-discover-providers/SKILL.md:149`, `subroutines/finalize/topic-facts.md:34`), so a copied observation with real URLs still gets a fresh, valid capture; the check cannot tell reuse from research. C: file-tool reads are bounded (`pretool-read.ts`, leaf worker-file-read-scope); Bash isolation is the host's `additionalDirectories` setting.
- #723 close (A) vs akrogon leaf (B,C). A's probe 2026-12-01, bun 1.4.5: bare `bun test .claude/hooks/tests/activate-before-scaffold.test.ts` exits 1 with "To treat ... as a path, run bun test ./..."; mixed `./a.test.ts` plus bare `.claude/.../b.test.ts` ran 13 tests across 2 files, exit 0. The silent-green case no longer happens; framework scripts refuse bare dot paths (`verify-aliases.test.ts`). B: refuse any existing path without `./`; C: refuse `^\.[^/]+/` positionals. A: a guard for a case bun now fails loudly with its own fix-it line is extra code.

## Leaves now (framework)

- #953 (A,B,C): one number reader accepting strict 3-digit comma groups at all six scan sites in `content-weaver-contract.ts` (`:860,1047,1063,1083,1143,1177`). "1,800" equals 1800 (B F-953a). "1, 2" stays two numbers (B,C). "three to four" side effect is not comma splitting (C), out of scope.
- #955 (A,B,C): land the operator's uncommitted port (pool of 6 URLs, one URL's mobile then desktop, CrUX alongside lab). Locked `Not in scope:` P2-P9. B F-955b: shared `${samplesPath}.tmp` with six calls in flight. Pitfall (A): akrogon sync rebases the main checkout with `--autostash` (`akrogon/src/sync.ts:204`); identical bytes restore clean, different bytes conflict.
- #682 (A,B; C cut-check): flags `foreign-host` and `placeholder-value` in `extract-schema-values.ts` with rule rows in `schema-value-rules.yaml`, plus the triage row. Park reason N8/N3 (paid recorded triage run) predates the standing grant: SKILL.md `## Take` standing entry `approved: {by: standing, date: 2026-11-23, answer: "3b: every money or usage limit ..."}` covers paid launches. Design recorded in site-output-signal/forks/schema-host-placeholder.md.
- #956 (A,B leaf; C design fork): mechanism is an open fork (below).

## Waits

- #795 on N5 (A,B,C): lock's `Done when:` needs a live apply readback; draft analytics-port/slots/leaves/buffalo-live-readback.
- #809 #810 #811 on N6 (A,B,C): locks say "after the operator verifies the walk's results", an operator act, not a routine. Drafts in truthful-gates/slots/leaves/. B F-809a: walk diff not in this checkout; F-810b: delete `--embed` callers in the same leaf.
- #855 (A,B,C): Cloudflare custom-domain write grant, a live outside change; no needs row yet (late find).
- #848 #858 (B,C wait on a new row; A: open fork below). One SubagentStop refusal covers both (B,C).

## Open forks

1. #956 mechanism: three-way by bytes (B: a local edit on a path the release also changed takes the release, listed as superseded) vs model triage (C: the agent classifies each local edit against the incoming release and accepts only covered paths) vs release-side provenance (C, rejected by C).
2. #848/#858 route: the earlier host probe (nested `claude -p`) was denied by the host permission layer, not by money; the standing grant covers nested runs. Run the probe now under the standing grant, or wait on a row.

## Needs sheet corrections

- N3 and N4 are paid runs: covered by the standing grant, not operator rows (A).
- New late row: #855 Cloudflare write grant.

## Split

One chart (handed list wins over one chart per destination, autopilot.md). Handoff: closes above, leaves #953 #955 #682 #956 (+ #848/#858 if the probe passes). Waiting reports stay open in `## Left open` with Pending steps naming their rows. #723 closes, so no akrogon leaf.
