# Stub recordings: proposed final shape, 2026-10-10

Operator answer, verbatim: "1a | 2a - Keep in mind we're gonna move to CFCLI very soon. Look it up online. It's just been released reently. So this is just temporary until we fix everything, but make sure it works. | 3a | 4a | 5a"

Outside research (A, 2026-10-10, better-than-training / practitioner):
- Cloudflare announced `cf` as an open beta on 2026-09-28 as Wrangler's successor (https://blog.cloudflare.com/cloudflare-cf-cli-launch/, via https://flaviocopes.com/cloudflare-cf/ and https://blog.bokvi.com/blog/cloudflare-cf-cli/). npm package `cf`, Node 22.18+, can be pinned as a project dependency. JSON output by default. Config in `cloudflare.config.ts` instead of wrangler.jsonc.
- Mapping: `wrangler deploy` -> `cf deploy`, `whoami` -> `cf auth whoami`, d1/r2/kv under `cf d1|r2|kv`. Beta gaps: no single-secret management (`wrangler secret put` stays), no tail, no Durable Objects migrations. Pages is not mentioned. Reported: delete exits 0 even when aborted.
- When the beta ends, Cloudflare ships a final major Wrangler release and maintains it 18 more months.

Proposed Taken:
1. 1a: recordings sit beside each pin, `<skill>/data/recordings/<tool>-<pin>/<argv-slug>/` holding argv, exit, stdout, stderr, files written and meta (capture date, capture command, identity label, normalization). The directory is keyed by tool name, not hard-coded to Wrangler, so a `cf` pin uses the same layout, the same replay helper and the same pin check with no new mechanism. One shared replay helper in `_shared` plays back for both deploy skills. The Workers Bun.spawn `{}` fake is replaced by it. Production code importing a recordings path is a blocking finding.
2. 2a: admin-emdash-fleet asserts the Workers pin before its first Wrangler call at each entry point and reads the Workers recordings. Treated as temporary until the move to `cf`, but it must work now: the Wrangler recordings are captured live before handoff.
3. 3a: Pages stays on 4.54.0. A version switch, and the move to `cf`, are separate decisions with their own live tests.
4. 4a: done means every command the fakes answer today has a recording, including `delete` and the fleet import once emdash-fleet-snapshot picks its sequence. Unrecorded argv fails.
5. 5a: a failed owning live test opens a finding at that chart. Re-capture is one repair, run by the operator, replacing a recording only when the new real answer differs.
Binding from research: replay preserves exit codes exactly, so a tool that exits 0 on an aborted delete is replayed as such and the caller's own read-back decides success, not the exit code.
