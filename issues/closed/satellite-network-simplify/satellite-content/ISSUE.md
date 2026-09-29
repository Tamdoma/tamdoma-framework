# Issue: satellite-content

- [content-batch](content-batch/brief.md): satellite page prose through the batch lane, one site per batch of at most 8 pages, written and repaired by subscription sessions, with no API generation code left in the writer (#41, #47)
- [brief-dilutor-shape](brief-dilutor-shape/brief.md): content-prep writes dilutors as {url, title} and validates every brief against the page-brief schema, unblocking live-replay
- [brief-plan-projection](brief-plan-projection/brief.md): content-prep projects client_link and every other plan-derived brief field to the schema shape, proven on real plan-script output, unblocking live-replay
- [body-link-host](body-link-host/brief.md): batch workers place [[BODY_LINK_HOST]] and the audit payload check honours recorded refusals, unblocking live-replay network-build on site-2
- [about-sentence-urls](about-sentence-urls/brief.md): cross-site sentence repeat check splits prose only, so shared URLs stop producing false repeats, unblocking live-replay content-verify
- [subject-allowlist](subject-allowlist/brief.md): brief allowlist includes the page's own subject entities, so place-named pages assemble, unblocking live-replay
- [verify-subject-allowlist](verify-subject-allowlist/brief.md): content-verify uses prep's subject-aware per-page allowlist, so prep and verify agree, unblocking live-replay
