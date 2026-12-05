# Q3 how a step gets only what it needs, slot B

2026-12-05, framework `49106eb475`. Paths without a folder are under `.claude/skills/dev-build-astro/`. Route sizes come from calling the loader per route (`buildContext`, recorded in `slots/semi-reply-B.md` F6).

## 1. The most elegant way
Today each step lists the reference files ("libraries") it wants, and the loader pastes every listed file whole. A step gets too much for two reasons: it lists a file it never uses, or it uses one part of a big file.

Pick: three text edits in this order. No loader change, no new rule in code.
- E1 · Fix the list first. A step keeps a library on its list only if its text sends the worker to it. Zero new files.
- E2 · Split a library only where steps use different parts of it (option a).
- E3 · Shorten the step text itself (option d). It is the biggest part: 103 of 208 KB on `page-assembly-prep`.
- Not (c). A section picker is new machinery plus a second list kept by hand. A split file gives the same result with the list that exists (`SKILL.md:163-200`).
- Not (b) as a new cap. See section 4.
- "Exactly" is reachable down to the file, not the sentence. That is enough when each file holds one topic.

## 2. The rule for authors
- A step lists a library only if its own text names it and says what to take from it.
- Split a library when a step points at one heading of it, or when one part is used by fewer steps than the rest. Each piece holds one topic and its file name says the topic. A library that every listing step uses in full stays whole at any size.

## 3. Worked example: `libraries/content-separation-patterns.md`
- F1 · The file is 27,550 bytes. One section, "Overflow Rendering Pattern" (line 394 to the end), is 13,715 bytes, half the file (heading scan of the file).
- F2 · 18 steps list the file (parsed from `SKILL.md` `context_loading.targets.subroutines`). Only 4 mention overflow at all: `phases/component-build`, `phases/page-assembly`, `phases/post-build-gate`, `phases/whole-skill-default` (`grep -ci overflow` on each of the 18).
- F3 · The authors already treat that section as its own document: "Read `libraries/content-separation-patterns.md#overflow-rendering-pattern`" (`subroutines/phases/page-assembly.md:202`, `subroutines/phases/component-build.md:145`).
- F4 · E1 case. 13 of the 18 never name the file in their text (`grep -ci separation` on each: 0). For each, the author either adds one sentence saying what to take from it or drops the line. Clearest one: `phases/layouts` is 3,979 bytes and brings this 27,550-byte file into `page-assembly-prep` by itself. Its text names two libraries, `typed-nav-rendering.md` (line 85) and `motion-mount-guide.md` (line 90). The second is not on its list, so the worker has to open it later.

Pieces after the split:
- `libraries/content-separation-patterns.md`, 13.8 KB: content lives in data files, file layout, component and page pattern, field rules.
- `libraries/overflow-rendering.md`, 13.7 KB: what to do when a section's content does not fit.

New map lines. The other steps keep their line and now get the smaller file. The two "Read ...#overflow-rendering-pattern" lines change to the new file name.
```yaml
phases/component-build: { libraries: [libraries/content-separation-patterns.md, libraries/overflow-rendering.md, ...] }
phases/page-assembly:   { libraries: [libraries/content-separation-patterns.md, libraries/overflow-rendering.md, ...] }
phases/post-build-gate: { libraries: [libraries/content-separation-patterns.md, libraries/overflow-rendering.md, ...] }
phases/layouts:         { libraries: [libraries/typed-nav-rendering.md, libraries/motion-mount-guide.md] }
```
Start text per route, bytes:

| Route | Today | After split (E2) | Plus the `layouts` line (E1) |
|---|---|---|---|
| `page-assembly-prep` | 207,637 | 193,922 | 180,087 |
| `data-extraction-finalize` | 154,932 | 141,217 | 141,217 |
| `apply-change` | 102,335 | 88,620 | 88,620 |
| `site-annotations` | 99,023 | 85,308 | 85,308 |
| `component-build`, `page-assembly-finalize`, `build-verify`, `default`, the page batch writer | same | same | same |

One file gives 7% to 14% on four routes. The other libraries and E3 are the rest of the work.

## 4. A numeric cap
No new cap.
- F5 · A cap measures length. The waste is text a step never uses. F4 passes any sane cap: a 4 KB step loading 27 KB it does not cite.
- F6 · The operator already removed fixed caps: "the 4 fixed caps nothing reads are deleted" (`lean-check-classes/forks/classes.md:26`). A new one undoes that. A cap per file also makes authors cut where the number says, not where the topic ends.
- F7 · The one cap that exists has a physical reason: ten page lines of 28,000 characters (`_shared/scripts/context-pages.ts:7-8,120-136`). It refuses at dispatch, in the middle of a client walk. Do not lower it. A batch start text also holds the unit briefs, whose size depends on the job (`_shared/scripts/context-build.ts:314-324`), so a tighter number can refuse real work.
- What keeps text from growing back: the two sentences of section 2 in the place authors read (`.claude/workflow/skill-shape-contract.md:74`, Step 0 Library Discovery), and review. A leaf that edits a skill's start text records the route's size before and after with a command that exists: `bun .claude/skills/_shared/scripts/inject-context.ts <skill> <handoff> <route> | wc -c`. A record, not a gate.

## 5. How a leaf proves it worked
- Free, seconds: the per-route size before and after (the command above).
- One paid run under the standing grant: the same fixture job on one common route (`page-assembly-prep` plus one page batch) and one rare route (`apply-change`), before and after. Same gate results, fewer total tokens and turns in the transcript.
- The cheapest sign that a cut was wrong: the worker opens the removed library by itself. Workers may read `.claude/` (`.claude/hooks/infrastructure/worker-scope.ts:163`), so nothing is lost. It costs one turn and shows as a Read of `libraries/` in the transcript. Then the line goes back.

## 6. N3 check
- P1 to P11 approved: agree.
- Session lock goes: agree, under the classes 1a condition that the deletion names what still catches the failure (`lean-check-classes/forks/classes.md:26`). Here that is two sessions advancing one walk, which the advance command reading saved state must catch.
- Browser path rule: correct this one. It is not P9. P9 is `pretool-personal-browser.ts` on the `mcp__claude-in-chrome__*` tools with `onFailure: block` (`.claude/settings.json`, hook entries). `browser-path-policy` is a tool-choice rule: use blepsis, not raw puppeteer or playwright (`.claude/hooks/infrastructure/browser-policy.ts:1-48`). Its skip of `claude-in-chrome` is on purpose (`browser-policy.ts:41`), and P9's own hook covers that tool. So there is no miss to close. It stays off the protection list and gets a normal verdict in lean-check-classes.
- Client-name word split not added: agree (`lean-check-classes/forks/named-checks.md:35` only says it "waits for N3").
- Missing: record that these three rows were defaulted by A, not answered. Also the weak spot: the Read and Bash hooks have no `onFailure`, so P7 and parts of P6 and P8 pass when the hook crashes. Adding it is one word each, after the checkout-guard leaf removes the crash cause.

## Research
- Sentry, `@sentry/warden` 0.56.0, published 2026-12-03 (npm registry), `skill-writer/references/artifact-layouts/reference-backed-skill-layout.md`, https://cdn.jsdelivr.net/npm/@sentry/warden@0.56.0/src/internal-skills/skill-writer/references/artifact-layouts/reference-backed-skill-layout.md. "Reference filenames predict their contents." and "Large references include navigation or are split further." The file is unchanged since 0.38.1 (2026-06-10). It gives no size number, which matches section 4.
