import { cf } from "./cf";
const id = process.argv[2] as string;
const meta = await cf("GET", "/builds/builds/" + id);
console.log(JSON.stringify(meta.json.result?.status ?? meta.json).slice(0, 600));
const logs = await cf("GET", "/builds/builds/" + id + "/logs");
console.log(logs.status);
const lines = logs.json.result?.lines ?? logs.json.result ?? logs.json;
console.log(Array.isArray(lines) ? lines.map((l: any) => (Array.isArray(l) ? l[1] : l.message ?? JSON.stringify(l))).join("\n") : JSON.stringify(lines).slice(0, 3000));
