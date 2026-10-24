# Final-shape check B

- **F4: POST loses the Cloudflare-provider check.** The old GET required `selectedProviderId === "cloudflare-email"`. POST only checks availability and sends through whichever provider is selected. A working alternate provider therefore passes POST but failed the old gate. Evidence: `node_modules/emdash/dist/astro/routes/api/settings/email.mjs`, GET and POST; `node_modules/emdash/src/plugins/email.ts`, `isAvailable` checks only that a selection exists; `node_modules/emdash/src/plugins/hooks.ts`, `invokeExclusiveHook` dispatches to that selected plugin. Accept this explicitly as a narrower transport gate if that is the intended simplification. No GET is needed for that narrower outcome.

- **F5: Replace the superseded binding decision.** Revised `go-live-email-gate/design.md`, Binding decisions, verbatim, still requires GET, the Cloudflare provider ID and no POST after failed GET. Its Simplification section drops GET but discusses only missing-provider detection, leaving the provider-ID requirement unresolved. Update the fork's Taken text and the copied binding decision together so the implementer receives one current contract.

- **F6: Require HTTP success as well as the success envelope.** Revised `go-live-email-gate/brief.md`, What, and `design.md`, Leaf architecture, define success only by the JSON fields. That permits a non-2xx response containing those fields, whereas the prior criterion explicitly rejected non-2xx. State `res.ok` plus `success === true` and `data.success === true`. This needs no new error code or evidence file.

Further code removal: none justified in either draft. The sender fix already replaces the existing expression and replacement call. The proposed email gate removes the GET and evidence writer and reuses existing lookup and env parsing.

Evidence inspected 2026-10-21. Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/drafts/emdash-admin-login`.
