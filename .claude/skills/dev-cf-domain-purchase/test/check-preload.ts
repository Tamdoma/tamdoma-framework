// Spawned-CLI preload for check-domains tests: mocks the cf-transport module
// before check-domains.ts imports it, so the script's production default
// fetcher replays the replies map named by CHECK_REPLY_FILE. The map keys each
// requested domain to a recorded envelope or {"__status__":N}/{"__error__":""}.

import { mock } from 'bun:test';
import { join } from 'node:path';
import { repliesMapFetcher, loadRepliesMap } from './replies-stub';
import * as realTransport from '../../_shared/libraries/cf-transport/index';

const file = process.env.CHECK_REPLY_FILE;
if (file === undefined) {
  throw new Error('check-preload requires CHECK_REPLY_FILE');
}
const stub = repliesMapFetcher(loadRepliesMap(file));
// Hoist the real binding: the mock replaces cf-transport's namespace, so a
// factory-time lookup of realTransport.cloudflareTransport would resolve to
// the mock itself and recurse.
const realCloudflareTransport = realTransport.cloudflareTransport;

mock.module(join(import.meta.dir, '../../_shared/libraries/cf-transport/index.ts'), () => ({
  ...realTransport,
  cloudflareTransport: () => ({ ...realCloudflareTransport(), fetch: stub.fetcher })
}));
