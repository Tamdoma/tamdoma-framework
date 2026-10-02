// ad hoc: capture the hub routes (each route in its own browser) into a JSON file. Args: <baseUrl> <outFile>
import { writeFileSync } from "node:fs";
import { captureRoutes } from "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-build-emdash/scripts/lib/site-capture";
const [baseUrl, out] = process.argv.slice(2) as [string, string];
const routes = ["/", "/locations/south-ville", "/locations/north-town", "/spring-sale", "/spring-sale/v/alt", "/categories/widgets", "/products/widget-a"];
const capture = await captureRoutes(baseUrl, routes);
writeFileSync(out, JSON.stringify(capture, null, 1));
console.log(JSON.stringify({ routes: Object.keys(capture.routes), sitemaps: Object.keys(capture.sitemaps) }));
