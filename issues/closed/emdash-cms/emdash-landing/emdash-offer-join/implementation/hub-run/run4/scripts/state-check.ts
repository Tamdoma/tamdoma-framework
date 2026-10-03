import { cf, gh } from './cf';
const repo = await gh('GET', '/repos/Tamdoma/emdash-offer-join-u7');
const main = await gh('GET', '/repos/Tamdoma/emdash-offer-join-u7/branches/main');
const commits = await gh('GET', '/repos/Tamdoma/emdash-offer-join-u7/commits?sha=main&per_page=8');
const worker = await cf('GET', '/workers/scripts/emdash-offer-join-u7/settings');
console.log(JSON.stringify({
  repoStatus: repo.status,
  mainSha: main.json?.commit?.sha,
  mainMessage: main.json?.commit?.commit?.message,
  recentCommits: (commits.json ?? []).map((c: any) => c.sha.slice(0, 9) + ' ' + c.commit.message.split('\n')[0]),
  workerSettingsStatus: worker.status,
}, null, 2));
