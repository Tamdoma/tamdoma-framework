Two points.

1. 1a undercounts the client's cost. Passkeys bind to the setup domain, and every user registers two (forks/editor-access.md:13,16, guides/authentication.mdx:23,303). With one site per offer, a client running four offers registers eight passkeys on four domains and keeps four logins, and each new offer repeats the invite and registration. The merge lists "one dashboard login per offer" as a cost but not the passkey repeat, which is the part the client feels. This is the pitfall that made me pick 1b under the operator's simplicity constraint. Under 1b the client registers once. I accept A's namespacing point as a real 1b cost.

2. Section 3 cites rest-api.mdx:349 for "a stopped offer still holds its cron slot and storage until the Worker is removed." That line describes lifecycle operations (soft delete, restore, permanent deletion) and says nothing about Workers or cron. The cron-slot fact is Cloudflare's per-account cron limit (developers.cloudflare.com/workers/platform/limits), not an EmDash fact. The conclusion stands, the citation does not.

Agreed: `content:edit_any` is Editor (auth/src/rbac.ts:21), so under 1b any client Editor edits every offer.
