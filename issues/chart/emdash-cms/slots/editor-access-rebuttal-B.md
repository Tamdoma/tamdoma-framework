1. **F1 — Removing Access before import exposes incomplete content.** This is not merely protection “against surprises.” EmDash explicitly says to keep the target unreachable until the import receipt verifies because partially imported sites remain visible. Keep the gate through import verification. Evidence: EmDash `docs/src/content/docs/guides/site-transfer.mdx:540–552`.

2. **F2 — 2a misattributes ownership and provider choice.** B recommended a client-owned app administered by the agency, choosing the provider actual editors already use, not an agency-owned GitHub app. Per-site creation also adds app-registration work beyond adding callbacks to an existing shared app. Evidence: `editor-access-B.md:21–23`.

3. **F3 — 4a is not B's recommendation, and 4b's objection assumes unnecessary passkeys.** B requires the actual client to accept before launch through OAuth, then register production passkeys after cutover. OAuth-enabled invitations support this. Evidence: `editor-access-B.md:21,31`; EmDash `docs/src/content/docs/guides/authentication.mdx:245`. Do not defer the first real-client editing test until production.

4. **F4 — No email does not mean losing a passkey requires agency recovery.** The configured OAuth provider remains a login method. The dependency is a working linked provider account, which acceptance must test. Evidence: EmDash `docs/src/content/docs/guides/authentication.mdx:18,99`.

5. **F5 — Test settings writes, not blanket Settings invisibility.** Editors have `settings:read`; Admin is required for `settings:manage`. A readable settings surface is not an authorization failure. Evidence: EmDash `packages/auth/src/rbac.ts:75–76`, `packages/core/src/astro/routes/api/settings.ts:32,56`.
