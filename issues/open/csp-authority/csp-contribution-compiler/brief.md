# Brief: csp-contribution-compiler

## What
Producers declare typed CSP contributions (source, request kind, production or review applicability): analytics config, forms and anti-bot (forms.yaml), and fonts and embeds from the build. One pure compiler keeps the approved inline posture and turns contributions into the policy. The build owner calls it and writes the policy before the build, then publishes the completed-build identity. Deploy ships the built headers without recompiling.

Changes that follow:
- Analytics stops rendering the final header and drops the unconditional Lens and preview origins.
- An analytics-free site still gets its other integrations' policy.
- Worker-generated responses get an explicit header path.
- EmDash headers are included or explicitly excluded.
- L11 is revised.

It consumes from dist-root-binding the completed-build identity publication. The compiled policy belongs to that identity, and a later contribution change invalidates its build evidence.

## Why
#175: the production CSP is assembled by analytics with hardcoded review and staging origins. A site without analytics loses its policy, and new integrations go missing from it.

## Done-criteria
1. A Formspark plus Botpoison fixture site gets a compiled policy that allows every request its forms declare in forms.yaml.
2. With analytics on, the policy allows the resolved analytics requests. With analytics off, the policy still holds the forms, fonts and embeds contributions, and deploy no longer skips the policy.
3. The compiled production policy contains no Lens, preview or staging origin. A review-only contribution never reaches it.
4. The policy is written before the build and is the one in the built output of the published build identity. The emitted deploy config ships those built headers byte-equal and does not recompile.
5. Changing a contribution after a build marks that build's evidence stale and sends the site back to the build owner.
6. A Worker-generated response gets its headers through an explicit path. EmDash headers are either compiled in or listed as excluded.
7. security-hints.md and csp-security-guide.md no longer emit a final header or Lens and preview origins.
8. One real security-hints run on the fixture site, through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), outputs typed contributions the compiler accepts. It is recorded and replayed as CSP spine stage 1. (B)
9. CSP spine stages 1-6 run in `bun run hooks:selftest`: recorded security hints, forms, fonts and embeds contributions, compilation, a real fixture build, real deploy-config emission (emit-deploy-config, dry run) and the Worker-generated response path. A contribution missing from the emitted deploy headers turns the spine red. Pure compiler tests alone do not meet this criterion. (B)
