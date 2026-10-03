import { cf } from "./cf";
const d = await cf("GET", "/workers/scripts/emdash-offer-join-u7/deployments");
console.log(JSON.stringify((d.json.result?.deployments ?? []).map((x: any) => ({ id: x.id, at: x.created_on, v: x.versions, src: x.source })), null, 1));
const t = JSON.parse(await Bun.file("/dev/stdin").text().catch(() => "{}"));
