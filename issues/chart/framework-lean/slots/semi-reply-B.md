# Semi-autopilot reply check, slot B

2026-12-05, framework `49106eb475`. Sections follow the brief's items 1 to 5. Paths without a folder are under `.claude/`.

## 1. Q2
- Agree with the rule (callable stays, unreachable code goes with a restore tag) and that N1 closes.
- F1 · The authoring skills are callable by consumers, so they stay. The release drops only four paths (`skills/admin-factory-update/scripts/release-build.ts:16`), the shipped routing tables name them (`workflow/orchestrator/domain-routing.md:40-41`), and consumers hold their own blueprints (`slots/map-merged.md:10`).
- F2 · Wrong: `fixture-extension-proof` is callable by A's own rule. It is a blueprint in `global` and an extension in the shipped registry (`git ls-files | grep fixture-extension-proof`). `extensions/README.md:30` calls it "an integration fixture". Delete it only as a named exception with that line as the reason.
- F3 · "Nothing can reach it" is checkable by code, but 256 is not that number. A subroutine is reached three ways: a route or batch map, a path the loader names itself (`skills/_shared/scripts/context-build.ts:342-400`), and a path another file tells the agent to read. My pass over `git ls-files .claude`: 585 subroutine files, 429 in a route or batch map, 46 named only by path in another file, 110 with no mention (196 KB). It matches full paths only, so 110 is a ceiling. Change: the deleting leaf recounts with all three. A declared route counts as reachable even when no shipped blueprint names it, because a consumer blueprint can.
- F4 · Hook modules: the import closure from the 16 entry files named in settings decides it (`lean-check-classes/slots/split-B.md`, M1 and M2).

## 2. Q3
- F5 · A's loader description is right. Page limits: `context-pages.ts:7-8`. Order: principles, quickref, contracts (`context-build.ts:251-264`), libraries (`:266-281`), subroutines (`:337-341`). A library is pasted whole (`:242`, `:278`). Each of the 10 page lines is its own `bun` process that builds everything again (`skills/dev-build-astro/SKILL.md:324-333`).
- F6 · My rerun called the loader itself (`buildContext` per route, one-line handoff). dev-build-astro, 12 routes: pasted text is 43,013 bytes (`rebuild`) to 234,171 (`default`), `page-assembly-prep` 207,637. Fixed part 38.8 KB (principles, quickref and contracts 31.1 KB, the always library 7.7 KB). A's 38 KB matches. A's route sizes are the part above the fixed text and run about 7 KB low (mine: 4.2, 169 and 195 KB). SKILL.md is 39,960 bytes, body 21,760.
- F7 · The 226 KB was my ceiling computed from frontmatter (SKILL.md 40, kit 28, required libraries 158), not a measured prompt (`slots/map-rebuttal-B.md:9`). Use F6 instead.
- F8 · Where the weight is, `page-assembly-prep`: subroutines 102.7 KB, libraries 73.9 KB, fixed 31.1 KB. Same pattern elsewhere: write-content `prep` 101 KB with 64 KB subroutines, design-create-compositions `default` 125 KB with 94 KB. Subroutine text is the largest part, not libraries.
- 3a is right, with one change. "Libraries cut to the sections the step reads" needs a new section map kept by hand. The map that exists is per file (`skills/dev-build-astro/SKILL.md:163-200`). Cheaper: split a library into files where steps differ, and move `kit/contracts.md` (20 KB) and `kit/quickref.md` (8 KB) from fixed to mapped. The loader then does not change. By F8, trimming subroutine text comes first.
- Proof for the chart: the per-route byte table before and after, printed by the loader. A record, no test.
- 3b: no (source below). 3c: leaves F8 untouched.

## 3. Q6
- F9 · One place: the `workspace:` line in `/.spec/orchestrator/state.md`, read by `activeWorkspace()` (`hooks/infrastructure/paths.ts:160-186`) and written at activation (`skills/admin-activate-workspace/SKILL.md:78`). Every walk path hangs off it: `specPath()` (`paths.ts:68-70`) and the walk state file (`hook-state-core.ts:758-760`). 12 hook files call it (`grep -rc "activeWorkspace()" .claude/hooks`).
- F10 · Example. A website walk is open in `website`. A second agent activates `seo` for an audit. The line now says `seo`. The first walk's next write under `.spec/workspaces/website/` is refused: "Cross-workspace write targets "website" while "seo" is active" (`hooks/validation/validate-spec-path.ts:500`). Its hooks also read the `seo` state file, so its phase, lease and approvals are the other walk's. Activation has no refusal for a walk in progress (`grep -n -i "in progress\|refuse" skills/admin-activate-workspace/SKILL.md`: no match).
- F11 · The ledger has 0 `spec-path-cross-workspace` rows (`grep -c` on `.git/tamdoma-blocks.jsonl`), so nobody runs two today. Each walk's records already sit in `.spec/workspaces/<name>/`. Only the pointer is single.
- Agree with the new wording and with 6a. Make 6a concrete: the rebuilt decide function takes the workspace as an argument, and no new code calls `activeWorkspace()`.

## 4. N12
- F12 · The fix stops the recorded case, and for Bash only that case. One skill of 91 fork skills declares a `worker_contract` (`grep -l "worker_contract:" .claude/skills/*/SKILL.md`: `arch-discover-providers`). Its Bash is held to the declared commands (`hooks/AREA.md:24`). Every other worker's Bash can still read a sibling repo.
- F13 · File reads are covered for all workers: a forked worker under a running dispatch is refused outside the repo (`hooks/pretool/pretool-read.ts:78-91`, `hooks/infrastructure/worker-scope.ts:148-170`). The orchestrator session is not covered, because the check needs an agent id (`pretool-read.ts:78`). The Read and Bash hooks have no `onFailure`, so they pass when they crash (`settings.json` hook entries).
- F14 · `additionalDirectories` does not protect client walks. The shipped settings allow `Read` and `Bash` outright (`settings.json:4,7`), and Bash reads the parent folder either way. Not tested: whether removing the line makes a door session ask. By that allow rule it should not ask in a repo that ships these settings.
- Agree: drop N12. If cross-client reads matter, the gap is F12. It belongs on N3 row P8, not in user settings.

## 5. The Ns
- A's explanation is right. Missing: N3 was in this round and the reply does not answer it. Ask it again by name.
- I cannot see A's printed list. I assume N9 handoff approvals, N10 Chrome debugging allow, N11 `/learn-issues`.
- N3 · blocks at the lean-check-classes handoff: the 2a member leaf and any cut in a mixed file on a proposal row (`lean-check-classes/slots/split-B.md`, leaves table). Next, lean-walk-control's list of kept stops.
- N6 · only when a deploy, DNS, analytics, forms or DataForSEO leaf asks for a live proof. Fixture proofs never wait (`forks/signposts.md`, Needs).
- N7 · only at a paired run of a competition-read leaf. With the Q2 pick those lanes stay, so it blocks only if a leaf changes how they behave.
- N8 · only the later portal push chart. lean-deliverable-record does not wait (signposts 7a).
- N9 · the first in time. Nothing implements until the operator approves the flip to `implement: inline` (`issues/config.yaml:9` still says `subagents`) and unpauses. After that, one approval per handoff review.
- N10 · only the mobile-reads probe of local-landing-services, which runs after lean-website-blueprint's shape.
- N11 · blocks no lean work. It only keeps #650 open.
- N1 and N5 close with this reply (Q2 pick, 7a). N12 is dropped.

## Research
- Aditya Shukla, Expo blog, 2026-10-08, https://expo.dev/blog/your-skills-need-an-evaluation-mechanism. "One of the first things the authoring traces showed us was that the expected Expo skills were almost never loaded like we would have hoped." It supports pasting at start over reading on demand.
