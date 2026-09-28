# Wrangler Deploy

Upload immutable `07-build/dist/` with `wrangler deploy --config <09-deploy/wrangler.jsonc>`. The generated config names the Worker, points static assets at the immutable dist folder, sets `workers_dev:false`, and declares the custom-domain route selected by the live Workers smoke.

Satellite and pitch custom-domain targets set `workers_dev:false` with a route; pitch workers.dev targets set `workers_dev:true` with no routes.
