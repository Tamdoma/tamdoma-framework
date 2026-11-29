# Brief: photo-gate-scoped-run

## What

`photo-gate.ts` stops writing `<networkRoot>/photo-request.md` (the request stays printed on stdout) and loses its package-site prepare branch, so no gate run writes `06-images/preview/`, `06-images/favicon.png` or the package favicon record for a designed site. Pooled sites (no site package) keep their prepare. `photo-gate.md` and `dev-render-satellite/kit/quickref.md` drop the request file and the package preview, and the placement instructions send designed sites to page markdown and the target catalog only.

## Why

A scoped repair (`--sites <subset>`) rewrote the network-wide request file with only the scoped sites (#916) and wrote preview and favicon files into only those sites (#915). Nothing reads the request file, and the package prepare runs only on repairs because the first gate runs before any package exists; the build writes tokens and commits the package favicon itself.

## Done-criteria

1. A photo-gate run, scoped or not, ask or reply, writes no `photo-request.md` (an existing one is left alone) and prints (C) the same request message on stdout as today. Proof: photo-gate.test.ts, red on today's file write and green after.
2. A photo-gate run after a rewind on a network whose sites hold a site package writes no `06-images/preview/`, no `06-images/favicon.png` and no package favicon record in any site, and placement still completes from page markdown and the target catalog. Proof: photo-gate.test.ts over the existing package fixture, red on today's prepare and green after; tests that asserted gate-written package preview or favicon are deleted as false expectations with that reason.
3. A pooled site's prepare output (preview and favicon) is unchanged. Proof: the existing pooled photo-gate tests stay green.
4. `photo-gate.md`, `quickref.md` and the placement agent instructions name no `photo-request.md` and no package preview. Proof: `bun run framework:verify:cheap` (skills and sections scans) plus the reviewing seat's read.
