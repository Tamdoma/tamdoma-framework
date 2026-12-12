# Design: update-keeps-live-anchors

## Binding decisions, verbatim

### forks/anchor-source.md, Taken

A's pick under Full autopilot, 2026-12-12 (signpost 1a decided it):

The update branch of `network-plan.ts` reads each body-placed page of the deployed snapshot (`pages/<slug>.md`) with the existing `bodyLinks` parser and finds the links to the client's host. One link: its words go into that page's `client_link.anchor_text` and `body_link_planning.suggested_anchor`, beside the retargeted URL. No client-host link (refused or absent): the plan words stay. More than one: the run refuses with a named code naming the site and page. Footer links keep the plan words (they render from the plan). `anchor-allocation.md` Anchor Words is rewritten to say an update run carries each page's published words into the plan, not given an exception paragraph.

Reason: the published page is what the client sees (1a), copying exact words has one right answer, and the parser already exists. The deployed manifest holds the same words (C's D2 corrects A's earlier reason) but is a derived copy of the body.

Rejected: the deployed manifest (same value, derived record); evidence `client_anchor_text` (retired field); new judged words (1c not taken); matching only the exact kept URL (C: a trailing slash or www change would silently keep the shared words); B's fallback to the site-root page when no snapshot exists (republish refuses without a snapshot, so the branch would be dead).

Pitfalls removed: silent fallback on a URL variant (host match plus refusal on more than one link, done-criterion); damaged working trees like Good Gene's (the proof starts from a tree restored with the existing `admin-satellite-discard/scripts/discard-update.ts`, done-criterion, C's D3 route 2).

Dissent: none standing.

Correction 2026-12-12 (A, after the final-shape check, C X2): "links to the client's host" uses the existing subdomain-aware rule `isClientDomain` in `verify-network.ts` (`host === clientHost || host.endsWith('.' + clientHost)`), not plain equality, and the URL-variant done-criterion uses a `www.` link.

### forks/retired-evidence-keys.md, Taken

A's pick under Full autopilot, 2026-12-12 (signpost 1a, 3a): the update run's first step removes, from each retained page's evidence file, top-level keys the evidence schema does not list, reading the schema's own property list; pages and body hashes are untouched. finalize then checks the file as today, so a corrupt or unstamped file still halts.

Rejected: writing schema keys only at assembly (only helps on the re-assembly route, which re-injects stale brief words; C withdrew it); stripping one named key (a legacy branch); B's condition to strip only when the result passes (finalize's own check already refuses a file that is still broken, so the condition adds a second copy of that check). The stale-field refusal test for new drafts in `assemble-page.test.ts` stays.

Dissent: B would leave a still-failing file untouched; not taken, reason above.

Correction 2026-12-12 (A, after the final-shape check, B 2): the cleanup is staged in memory with the plan and written only in the non-preview commit phase, after every refusal, so `--preview` and a refused run write nothing (`arch-plan-satellite-network/SKILL.md` preview contract).

### Signposts (A's picks, forks/signposts.md)

1a: what the client sees wins; the next run copies it into the record once, word for word, at its first step, and every later step reads the record. 3a: cut or fix at the source, no exemption lists. 4a: a fix keeps its red-before and green-after run as the record and adds at most one step to an existing kept test, only under the keep rule. 5a: low-confidence live-data warnings get one read-only look at a real client repo before they are dropped.

Excluded here: forks/update-word-fit.md (owned by update-skips-link-word-fit).

### Standing design

/home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md

Reading for this leaf: each criterion is proven by a recorded run of the real scripts (`network-plan.ts`, `finalize-network.ts`, `verify-network.ts`) on a throwaway network built with the repo's existing satellite test helpers, kept outside the worktree and run through `akrogon run-check`, red on base and green after, quoted in the report. At most one step joins the kept network-plan update-run test (the one added with 8095ddc806), only with a keep reason: a later change to the update branch could go back to plan words and a live client link would change with every test green. No new test file. The stale-field refusal case for new drafts in `assemble-page.test.ts` stays. No outside call.

## Leaf architecture

- Owned: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` update branch (where the kept plan is loaded and only `url` changes) and the update run's first step; `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` Anchor Words and the matching SKILL.md line; the evidence key cleanup, placed at the update run's first step.
- Reused: `bodyLinks` in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`; `currentSnapshot` in `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` (the snapshot tree is the whole site root at deploy); `page-evidence.schema.json` properties as the key list.
- Consumers that rely on the changed plan: `prepare-briefs.ts` (brief `client_link`), `finalize-network.ts` `manifestEntry`, `verify-network.ts` `checkPage` and the links repair brief, `assemble-page.ts` `prepareBodyLink`. Each reads the plan's `anchor_text`; none changes.
- Host match: the client host is the host of the kept plan's client URL (and of `client_target_url` when it differs), compared with the subdomain-aware rule of `isClientDomain` (C X2), never plain equality. Owned: `isClientDomain` and its host helper move from `verify-network.ts` into `content-weaver-contract.ts` beside `bodyLinks`, exported, and `verify-network.ts` imports them with no behavior change, so writer and checker share one rule (leaf review C R1).
- Evidence cleanup set: every existing `04-content/evidence/*.json` in the site root of each site in the update run; `network-plan.ts` has no keep-set, and a page rewritten later gets new evidence anyway (leaf review C R2).
- Evidence cleanup is staged in memory with the plan and written only in the non-preview commit phase after every refusal (B 2), so `--preview` and refused runs write nothing; it writes nothing on a fresh plan.
- Excluded: footer links (render from the plan); new judged words (update-skips-link-word-fit); re-assembly from stale briefs (not reached once finalize passes); Good Gene's own repo (client-side discard and rerun).
