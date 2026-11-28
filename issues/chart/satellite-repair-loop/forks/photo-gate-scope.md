# Photo gate scoped run (#915 #916)

## Question

1. What does a scoped photo-gate run do with `<networkRoot>/photo-request.md`?
   - 1a (recommended) Stop writing the file. The request stays printed on stdout, which photo-gate.md step 3 already relays to the operator.
   - 1b Merge the scoped sites' folder lines into the existing file.
2. What does the gate do with the package-site prepare (06-images/preview, 06-images/favicon.png, the package favicon record)?
   - 2a Run prepare only on the ask (no `--reply`).
   - 2b Leave it as is.
   - 2c (recommended) Delete the package-site prepare branch from the gate.

### Carries

Signposts 1a (remove the cause, delete what it makes redundant), 4a (no repair of consumer state), 6a (check main first). Operator words: "Always lean towards reducing complexity and reducing the lines of code".

## Findings

Research: better-than-training · photo-gate.ts:411,523-526,537-575,621 and photo-gate.md steps 2-3, `## Placement agent instructions`, `## Output`, read 2026-11-28 · the request file has no program reader (grep: photo-gate.ts, photo-gate.md, quickref.md, three test asserts photo-gate.test.ts:327,407,1710) and package prepare only runs after a rewind, because the first gate runs before network-homepage-design builds any package (photo-gate.ts:575) · removed 1b and made 2c possible.

- 1a (A,B): no reader, stdout is the relay source; a file built from a run-scoped list cannot be network-wide. 1b (C): keeps a network record nobody reads, adds parse-and-merge code.
- 2c (C): package prepare runs only on repairs; placement on package sites already works from page markdown and the target catalog, the documented path for package-era sites without a preview (photo-gate.md placement instructions); the build writes tokens itself (site-dist.ts:1055) and commits the package favicon (render-sites.ts:442,471). Net deletion of the branch photo-gate.ts:537-572.
- 2a (B): keeps writes on a two-step repair's ask, so #915 still happens there (C rebuttal). 2b (A's map): the scoped writes are the report.
- B's cost for 2c: the photo binding-repair route loses its preview (photo-gate.ts:712-719 writes binding-repair completion; the preview was an input for placement only).
- Tests asserting package prepare in the gate (photo-gate.test.ts criterion 2 of renderer-package-cutover D7, ~1762-1805, and one-shot reply tests ~669,1434,1776) are false expectations once the branch goes and are deleted with that reason.
- Baseline: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` 28 pass 0 fail at a1eaa34974, 2026-11-28.

## Taken

A's picks under full autopilot, not operator words: 1a, 2c.

- 1a: signposts 1a and the operator's words. Removes the whole class: no network-wide file exists to truncate. Rejected 1b: merge code for a file with no reader.
- 2c: signposts 1a. The branch runs only on repairs and every output it writes has another home (build tokens, build favicon commit) or another input path (markdown and catalog for placement). Rejected 2a: still writes on a two-step repair's ask. Rejected 2b: is the report.
- Standing dissent: B preferred 2a (map-B.md K1) for keeping a preview on designed-site repairs; A accepts the lost preview as the cost.
- Binding: pooled sites (below the package floor) keep their prepare; existing consumer photo-request.md files and previews stay on disk (signposts 4a), stated in the leaf.
