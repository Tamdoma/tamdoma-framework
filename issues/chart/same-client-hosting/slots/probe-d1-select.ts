import { createHostingLedger } from '/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/hosting-ledger/index.ts';
const prefix = 'MDConsultingNY/metro-pain-centers/';
const ledger = await createHostingLedger();
const rows = await ledger.query(
  'SELECT network_key, site_id, account_id, legacy, released_at FROM assignments WHERE substr(network_key, 1, length(?)) = ? ORDER BY network_key, site_id',
  [prefix, prefix]
);
console.log(JSON.stringify(rows, null, 1));
const cand = await ledger.query(
  'SELECT a.account_id, a.other_sites FROM accounts a WHERE a.enabled = 1 AND a.account_id NOT IN (SELECT account_id FROM assignments WHERE substr(network_key, 1, length(?)) = ? AND released_at IS NULL) ORDER BY a.other_sites + (SELECT COUNT(*) FROM assignments x WHERE x.account_id = a.account_id AND x.released_at IS NULL), a.account_id',
  [prefix, prefix]
);
const viaJson = await ledger.query(
  'SELECT a.account_id FROM accounts a WHERE a.enabled = 1 AND a.account_id NOT IN (SELECT value FROM json_each(?)) ORDER BY a.account_id LIMIT 3',
  [JSON.stringify(['none-such-account'])]
);
console.log('json_each candidates', viaJson.length);
const enabled = await ledger.query('SELECT COUNT(*) AS n FROM accounts WHERE enabled = 1', []);
console.log('candidates', cand.length, 'enabled', JSON.stringify(enabled));
