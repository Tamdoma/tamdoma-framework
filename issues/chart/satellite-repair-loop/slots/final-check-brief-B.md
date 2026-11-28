# Final-shape check brief, slot B: satellite-repair-loop

You are consultant slot B. Round: A's correction to peer-capture-freshness after the leaf review (from B's D1).

Read only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/peer-freshness.md section "Correction 2026-11-28", and the corrected draft /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/slots/leaf-drafts-final/peer-capture-freshness/ (brief.md, design.md).

The correction: a peer prep recaptures, for any reason (missing variety state, build record, dist or package drift), joins the round as a site unit so its review is rebound to its new capture.

Check this one correction: can it be built on main without changing verify (does verify and the batch lane accept a site unit for a site outside affectedSites, and does the variety unit still list that peer), and does it reopen any cost 1c was rejected for? Return disagreements only, with evidence (path:line or command, tier), under 25 lines. Work read-only except your return file. Never open .env files.

Return: write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/slots/final-check-B.md, then run:
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/slots/final-check-B.md"
