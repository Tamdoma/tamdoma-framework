# Issue: pinned-toolchain

- [updater-install](updater-install/brief.md): the updater's install gives the consumer a `node_modules` that equals the release lock with every trusted package finished
- [drop-bun-pin](drop-bun-pin/brief.md): the repo stops pinning bun, so `bun run` uses the system bun and a consumer left broken by an earlier update is repaired by the next one
- [project-wrangler](project-wrangler/brief.md): the pages deploy runs the wrangler the repo's own lockfile installs, so a shell node change cannot halt it

Consumers are repaired from the first release that carries `updater-install` together with a `bun.lock` change; `drop-bun-pin` lands after `updater-install` and carries one.
