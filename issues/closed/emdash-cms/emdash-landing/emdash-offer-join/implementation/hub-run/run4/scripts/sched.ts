import { cf } from "./cf";
const r = await cf("GET", "/workers/scripts/emdash-offer-join-u7/schedules");
console.log(r.status, JSON.stringify(r.json?.result ?? r.json?.errors));
