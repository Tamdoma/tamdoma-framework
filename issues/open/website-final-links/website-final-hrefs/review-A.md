# Review A: website-final-hrefs

Base `origin/main` b0af6392815, reviewed head `4cf62749cc` (6 commits: test pin, citation, gate rewrite, producer text, gate docs, citation). Verification evidence: `check href-gate-final: 0` (`check-href-gate-final-1794524038865-2544632.log`), `akrogon verify` green on `31619ef32e`, `check c5-route-search: 0` (`check-c5-route-search-1794524040698-2545138.log`), three deliberate-break reds in implementation (`check-u1-break-order/decode/group-*.log`).

## Findings

### Fixes

None.

### Nits

- N1. `resolveHref` duplicates `fileServed`'s decode+stripBase+file check inline instead of calling it, because `fileServed` swallows `URIError` as `false` while `resolveHref` needs the `invalid-pathname` detail. Two near-identical bodies could drift (e.g. the `.html` exclusion). Deferred: both paths are covered by the locked fixtures (`invalid-pathname` and `files/naïve.pdf` cases), and unifying them means reworking `fileServed`'s return shape for marginal gain.
- N2. `HREF_TARGET_GROUPED` prints `-` for `redirect-loop` only; `invalid-pathname`/`invalid-url` occurrences are ungrouped. Grouped-by-(href,resolved) is consistent (a loop has a resolved `-`), but the asymmetry is a judgment call a reader could misread. Deferred: locked expectations pin it and no consumer parses `-` today.
- N3. `bare()` twin-host compare drops only a literal `www.` prefix; `wwww.` or subdomain variants are foreign hosts (skip), never findings. Deferred: matches the design's www/apex wording exactly; a broader twin rule would flag unrelated subdomains.
- N4. A `200` rule source that is also a built page emits `redirect-map-shadows-built-page:<target>`; criterion text names the shadow phrase only for the non-200 case, so this is plan-decision D5's extension. Deferred: the semantics are coherent (a shadowing rewrite is still a shadow) and no fixture pins the alternative.
- N5. U2's original search regex (`+/"`) was vacuous under GNU grep; the recorded criterion-5 search uses the corrected `/[][a-zA-Z0-9_-]+/"` pattern. Deferred: the corrected command's output is kept and complete; a broader rg sweep produced only non-route survivors.

## Docs check

- `post-build-gate.md` bullets and the Failure Recovery row state the new rule and repair origin (Astro source data/components, EmDash CMS); both `verification-gates.json` descriptions match the emitted lines (`HREF_TARGET_MISSING:<page>:<href>:<reason>:<resolved>`, `HREF_TARGET_GROUPED:<href>:<final>:<count>`).
- Producer text: changed lines cover `write-content/kit/contracts.md` (`route: "/[path]"` + policy comment), `arch-create-ia` contract surfaces (`.build-published.json` named in `kit/contracts.md` and `subroutines/structure/url-design.md`), nav/unit-spec/examples across the scoped folders. The recorded search over the criterion-5 scope returns only filesystem-path survivors.
- `learnings/LESSONS.md` untouched; no AREA.md in the diff. `verify-href-gate.js` header comment states the resolution order and splat/placeholder limit.

## Verdict

`nits`
