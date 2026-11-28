You are consultant slot B for the chart-issues door (A). Full autopilot: A took every pick. Work read-only except your return file.

Read:
- Forks, final shape with A's picks and the probe records: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/seed-fits-emdash.md, forks/static-head-and-urls.md, forks/production-compare.md
- Leaf drafts (brief.md, design.md, readiness.yaml each): /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/slots/leaves/{seed-fits-emdash,static-head-and-urls,production-compare}/
- Probe record: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fba5657d-014e-40f0-b686-21f978ccab50/scratchpad/ab441a7c86b6ed40a/RESULTS.md

Corrections since the rebuttals (check these first):
- K1 Menus get no slash option: every seeded menu item is a custom URL and EmDash returns it unchanged (P10). The "routes pass the policy to getMenu" part is gone.
- K2 #893 is not charted: the only Vite 8 option that merges CSS also links the site CSS, Tailwind preflight included, on /_emdash/admin (P3). The stylesheet count in the CSS check is dropped with it.
- K3 Production compare serve: astro build with EMDASH_LOCAL_WRANGLER_CONFIG set to the config startLocalEmDash writes, then wrangler dev -c dist/server/wrangler.json --local --persist-to <site>/.wrangler/state (P11). No merged config.
- K4 #905 q=80 is proven by the rendered URL; local workerd ignores quality (P7).
- K5 #894 Astro.rewrite("/404") gives 404 text/html with the site 404 page (P5).
- K6 Tailwind always in the EmDash config: the plugin with no tailwind import changes nothing (P4).
- K7 One exchange covers the final-shape check and the leaf review.

Task, as the implementer who must build each leaf from its brief and design alone:
1. Final shape: for each fork, name only a mechanism or contract error the corrections or probes introduce, with evidence (path:line or probe id). Do not reopen picks; a held dissent is already recorded.
2. Leaf review: for each leaf, name only what would make you build the wrong thing or be unable to prove a done-criterion: a wrong path or line, a criterion that cannot fail on main or cannot pass, a missing owned file, an exclusion that hides a real dependency between leaves, a claim the code contradicts. Give the fix as replacement text.
Say "no correction" for a fork or leaf you accept. Under 80 lines.

Reading rule: read process text by named section for the step you answer; locate the section before reading it; batch independent reads with output bounded to those sections; read content you already hold at most once per session. Unread sections, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges. Never open .env files.

Return: write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/slots/check-B.md, then run:
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/slots/check-B.md"
