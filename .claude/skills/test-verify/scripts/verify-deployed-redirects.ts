import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import type { RedirectEntry, RedirectMap } from "../../dev-build-redirects/scripts/redirect-contract";

export interface DeployedRedirectHop {
  status: number;
  location?: string;
}

export interface DeployedRedirectObservation {
  url: string;
  hops: DeployedRedirectHop[];
  error?: string;
}

export interface DeployedRedirectRequest {
  url: string;
  row_source: string;
  disposition: string;
  kind: "row" | "host-form";
}

export interface DeployedRedirectUrlResult {
  url: string;
  row_source: string;
  disposition: string;
  hops: DeployedRedirectHop[];
  result: "pass" | "fail" | "recorded" | "not observed";
  reason?: string;
}

export interface DeployedRedirectVerdict {
  verdict: "PASS" | "FAIL";
  urls: DeployedRedirectUrlResult[];
}

// --- emitted-forms copy (third copy per plan D2; never imported) ------------

const normalizePath = (input: string): string => {
  const trimmed = input.trim();
  assertValidPathSyntax(trimmed, input);
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return normalizeAbsolutePath(trimmed, input);
  return normalizeRelativePath(trimmed);
};

const assertValidPathSyntax = (trimmed: string, input: string): void => {
  const controlChars = new RegExp("[\\u0000-\\u001f\\u007f]");
  const invalid = [controlChars.test(trimmed), trimmed.includes("#"), trimmed.includes("\\")];
  if (invalid.some(Boolean)) throw new Error(`Invalid redirect path: ${JSON.stringify({ input })}`);
};

const normalizeAbsolutePath = (trimmed: string, input: string): string => {
  const url = new URL(trimmed);
  const invalidScheme = !new Set(["http:", "https:"]).has(url.protocol);
  if ([invalidScheme, url.username.length > 0, url.password.length > 0].some(Boolean)) {
    throw new Error(`Invalid redirect URL: ${JSON.stringify({ input })}`);
  }
  return `${url.pathname.replace(/\/{2,}/g, "/")}${url.search}`;
};

const normalizeRelativePath = (trimmed: string): string => {
  const queryIndex = trimmed.indexOf("?");
  const pathname = queryIndex === -1 ? trimmed : trimmed.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : trimmed.slice(queryIndex);
  return `${(pathname.startsWith("/") ? pathname : `/${pathname}`).replace(/\/{2,}/g, "/")}${query}`;
};

const isPathLike = (source: string): boolean => {
  const segment = source.split("/").filter(Boolean).at(-1) ?? "";
  return source !== "/" && !segment.includes(".");
};

export const emittedSourceForms = (source: string, entry: RedirectEntry, liveRouteSources: Set<string>): string[] => {
  if (!isPathLike(source)) return [source];
  const base = source.replace(/\/$/, "");
  const targetPath = entry.disposition === "external" ? undefined : normalizePath(entry.target as string).split("?", 1)[0];
  return [base, `${base}/`].filter((variant) => entry.disposition === "external" || (variant !== targetPath && (variant === source || !liveRouteSources.has(variant))));
};

// --- request building --------------------------------------------------------

const liveRouteSources = (map: RedirectMap): Set<string> =>
  new Set(map.entries.filter((entry) => entry.disposition === "live-route").map((entry) => normalizePath(entry.source)));

const entryForms = (source: string, entry: RedirectEntry, liveRoutes: Set<string>): string[] => {
  if (entry.disposition === "redirect" || entry.disposition === "merged" || entry.disposition === "external") {
    return emittedSourceForms(source, entry, liveRoutes);
  }
  if (entry.disposition === "excluded") return isPathLike(source) ? [source.replace(/\/$/, ""), `${source.replace(/\/$/, "")}/`] : [source];
  return [source];
};

const sampleRedirectRow = (map: RedirectMap): RedirectEntry | undefined =>
  map.entries
    .filter((entry) => (entry.disposition === "redirect" || entry.disposition === "merged") && !/^https:/i.test(entry.target as string))
    .sort((left, right) => left.source.localeCompare(right.source))[0];

export const buildDeployedRedirectRequests = (input: {
  map: RedirectMap;
  canonical_host: string;
  declared_hosts: string[];
}): DeployedRedirectRequest[] => {
  const liveRoutes = liveRouteSources(input.map);
  const requests: DeployedRedirectRequest[] = [];
  for (const entry of input.map.entries) {
    const source = normalizePath(entry.source);
    for (const form of entryForms(source, entry, liveRoutes)) {
      requests.push({ url: `https://${input.canonical_host}${form}`, row_source: source, disposition: entry.disposition, kind: "row" });
    }
  }
  const sample = sampleRedirectRow(input.map);
  const samplePath = sample === undefined ? undefined : normalizePath(sample.source);
  const hostForms: Array<{ host: string; path: string; row_source: string }> = [
    { host: input.canonical_host, path: "/", row_source: "/" },
    ...input.declared_hosts.map((host) => ({ host, path: "/", row_source: "/" })),
  ];
  if (sample !== undefined && samplePath !== undefined) {
    hostForms.push({ host: input.canonical_host, path: samplePath, row_source: samplePath });
    for (const host of input.declared_hosts) hostForms.push({ host, path: samplePath, row_source: samplePath });
  }
  for (const form of hostForms) {
    const scheme = form.host === input.canonical_host ? "http" : "https";
    requests.push({ url: `${scheme}://${form.host}${form.path}`, row_source: form.row_source, disposition: "host-form", kind: "host-form" });
  }
  return requests;
};

// --- verdict -----------------------------------------------------------------

interface VerdictTarget {
  row_source: string;
  disposition: string;
  kind: "row" | "host-form";
  entry: RedirectEntry | undefined;
  expected: string;
}

const resolveLocation = (location: string, requestUrl: string): string | undefined => {
  try {
    return new URL(location, requestUrl).toString();
  } catch {
    return undefined;
  }
};

const hopsDescription = (hops: DeployedRedirectHop[]): string =>
  hops.map((hop) => `${hop.status}${hop.location === undefined ? "" : ` -> ${hop.location}`}`).join(", ");

const resultFor = (target: VerdictTarget, url: string, hops: DeployedRedirectHop[], result: DeployedRedirectUrlResult["result"], reason?: string): DeployedRedirectUrlResult => ({
  url,
  row_source: target.row_source,
  disposition: target.disposition,
  hops,
  result,
  ...(reason === undefined ? {} : { reason }),
});

const fail = (target: VerdictTarget, url: string, hops: DeployedRedirectHop[], reason: string): DeployedRedirectUrlResult =>
  resultFor(target, url, hops, "fail", `${url}: ${reason}; hops: ${hopsDescription(hops)}`);

const judgeRow = (target: VerdictTarget, url: string, hops: DeployedRedirectHop[]): DeployedRedirectUrlResult => {
  const entry = target.entry as RedirectEntry;
  if (entry.disposition === "excluded") return resultFor(target, url, hops, "recorded");
  if (entry.disposition === "live-route") {
    return hops.length === 1 && hops[0].status === 200
      ? resultFor(target, url, hops, "pass")
      : fail(target, url, hops, "live-route must answer exactly one 200");
  }
  const mapTarget = entry.target as string;
  if (entry.disposition === "external" || /^https:/i.test(mapTarget)) {
    const hop0 = hops[0];
    return hops.length >= 1 && hop0.status === 301 && hop0.location === mapTarget
      ? resultFor(target, url, hops, "pass")
      : fail(target, url, hops, `external row must start with one 301 whose Location is exactly ${mapTarget}`);
  }
  const expectedLocation = `https://${new URL(url).host}${mapTarget}`;
  const hop0 = hops[0];
  const exact = hops.length === 2
    && hop0.status === 301
    && hop0.location !== undefined
    && resolveLocation(hop0.location, url) === expectedLocation
    && hops[1].status === 200;
  return exact
    ? resultFor(target, url, hops, "pass")
    : fail(target, url, hops, `redirect row must be exactly a 301 to ${expectedLocation} then a 200`);
};

const judgeHostForm = (target: VerdictTarget, url: string, hops: DeployedRedirectHop[]): DeployedRedirectUrlResult => {
  const finalHop = hops[hops.length - 1];
  let currentUrl = url;
  for (const hop of hops.slice(0, -1)) {
    if (![301, 308].includes(hop.status)) {
      return fail(target, url, hops, `non-final hop answered ${hop.status}, only 301 or 308 allowed`);
    }
    if (hop.location === undefined) {
      return fail(target, url, hops, `hop answered ${hop.status} without a Location`);
    }
    const resolved = resolveLocation(hop.location, currentUrl);
    if (resolved === undefined) {
      return fail(target, url, hops, `unresolvable Location ${hop.location}`);
    }
    currentUrl = resolved;
  }
  if (currentUrl !== target.expected) {
    return fail(target, url, hops, `hop chain ended at ${currentUrl}, expected ${target.expected}`);
  }
  return finalHop.status === 200
    ? resultFor(target, url, hops, "pass")
    : fail(target, url, hops, `final URL answered ${finalHop.status}, expected 200`);
};

const notObserved = (target: VerdictTarget, url: string, hops: DeployedRedirectHop[], observation: DeployedRedirectObservation): DeployedRedirectUrlResult =>
  resultFor(target, url, hops, "not observed", observation.error === undefined ? `${url}: no completed response observed` : `${url}: ${observation.error}`);

export const deployedRedirectVerdict = (input: {
  map: RedirectMap;
  canonical_host: string;
  declared_hosts: string[];
  observations: DeployedRedirectObservation[];
}): DeployedRedirectVerdict => {
  const requests = buildDeployedRedirectRequests(input);
  const requestByUrl = new Map(requests.map((request) => [request.url, request]));
  const entryBySource = new Map(input.map.entries.map((entry) => [normalizePath(entry.source), entry]));
  const targets = new Map<string, VerdictTarget>();
  const sample = sampleRedirectRow(input.map);
  for (const request of requests) {
    const expected = request.kind === "host-form"
      ? (request.row_source === "/" ? `https://${input.canonical_host}/` : `https://${input.canonical_host}${(sample as RedirectEntry).target as string}`)
      : request.url;
    targets.set(request.url, {
      row_source: request.row_source,
      disposition: request.disposition,
      kind: request.kind,
      entry: request.kind === "host-form" ? sample : entryBySource.get(request.row_source),
      expected,
    });
  }
  const urls: DeployedRedirectUrlResult[] = [];
  for (const observation of input.observations) {
    let target = targets.get(observation.url);
    if (target === undefined) {
      let pathname: string;
      try {
        pathname = new URL(observation.url).pathname;
      } catch {
        continue;
      }
      const entry = entryBySource.get(pathname);
      if (entry === undefined || (entry.disposition !== "live-route" && entry.disposition !== "excluded")) continue;
      target = { row_source: pathname, disposition: entry.disposition, kind: "row", entry, expected: observation.url };
    }
    const hops = observation.hops;
    if (observation.error !== undefined || hops.length === 0 || hops.some((hop) => hop.status === 0)) {
      urls.push(notObserved(target, observation.url, hops, observation));
      continue;
    }
    urls.push(target.kind === "host-form" ? judgeHostForm(target, observation.url, hops) : judgeRow(target, observation.url, hops));
  }
  return { verdict: urls.some((entry) => entry.result === "fail" || entry.result === "not observed") ? "FAIL" : "PASS", urls };
};

// --- CLI ---------------------------------------------------------------------

interface DeployedPin {
  ip: string;
  https_port?: number;
  http_port?: number;
  ca_file?: string;
}

type DeployedPins = Record<string, DeployedPin>;

const deployedPins = (): DeployedPins => {
  const raw = Bun.env.VERIFY_DEPLOYED_REDIRECTS_PIN;
  return raw === undefined ? {} : JSON.parse(raw) as DeployedPins;
};

const pinForUrl = (url: URL, pins: DeployedPins): { connect: URL; headers: Record<string, string>; tls?: { ca: string; serverName: string } } => {
  const pin = pins[url.hostname];
  if (pin === undefined) return { connect: url, headers: {} };
  const port = url.protocol === "https:" ? pin.https_port : pin.http_port;
  if (port === undefined) throw new Error(`pinned host ${url.hostname} has no ${url.protocol.replace(":", "")}_port`);
  const connect = new URL(url.toString());
  connect.hostname = pin.ip;
  connect.port = String(port);
  const headers = { host: url.host };
  if (url.protocol !== "https:") return { connect, headers };
  if (pin.ca_file === undefined) throw new Error(`pinned host ${url.hostname} has no ca_file for https`);
  return { connect, headers, tls: { ca: fs.readFileSync(pin.ca_file, "utf8"), serverName: url.hostname } };
};

const fetchHop = async (url: URL, pins: DeployedPins): Promise<Response> => {
  const { connect, headers, tls } = pinForUrl(url, pins);
  return fetch(connect, { redirect: "manual", headers: { connection: "close", ...headers }, ...(tls === undefined ? {} : { tls }) });
};

const observeUrl = async (startUrl: string, pins: DeployedPins, maxHops: number): Promise<DeployedRedirectObservation> => {
  const hops: DeployedRedirectHop[] = [];
  let current: URL;
  try {
    current = new URL(startUrl);
  } catch {
    return { url: startUrl, hops, error: `unresolvable URL: ${startUrl}` };
  }
  for (let hopIndex = 0; hopIndex < maxHops; hopIndex += 1) {
    let response: Response;
    try {
      response = await fetchHop(current, pins);
    } catch (error) {
      return { url: startUrl, hops, error: error instanceof Error ? error.message : String(error) };
    }
    const location = response.headers.get("location") ?? undefined;
    hops.push(location === undefined ? { status: response.status } : { status: response.status, location });
    await response.arrayBuffer().catch(() => undefined);
    if (location === undefined) return { url: startUrl, hops };
    try {
      current = new URL(location, current);
    } catch {
      return { url: startUrl, hops };
    }
  }
  return { url: startUrl, hops, error: `redirect chain exceeds ${maxHops} hops` };
};

const observeDeployedRedirects = async (requests: DeployedRedirectRequest[], pins: DeployedPins): Promise<DeployedRedirectObservation[]> =>
  Promise.all(requests.map((request) => observeUrl(request.url, pins, 5)));

const readValidated = <T>(filePath: string, schemaPath: string): T => {
  const value = JSON.parse(fs.readFileSync(filePath, "utf8")) as object;
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8")) as object;
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(value)) throw new Error(`Schema validation failed: ${JSON.stringify({ filePath, schemaPath, errors: validate.errors })}`);
  return value as T;
};

const parseRepeatableArgs = (argv: string[]): { single: Map<string, string>; repeated: Map<string, string[]> } => {
  const single = new Map<string, string>();
  const repeated = new Map<string, string[]>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    const name = key.slice(2);
    if (repeated.has(name)) {
      (repeated.get(name) as string[]).push(value);
    } else if (single.has(name)) {
      repeated.set(name, [single.get(name) as string, value]);
      single.delete(name);
    } else {
      single.set(name, value);
    }
  }
  return { single, repeated };
};

const requiredArg = (args: Map<string, string>, key: string): string => {
  const value = args.get(key);
  if (value === undefined) throw new Error(`Missing required argument: ${JSON.stringify({ key })}`);
  return value;
};

if (import.meta.main) {
  const { single, repeated } = parseRepeatableArgs(Bun.argv.slice(2));
  const approvedMapPath = requiredArg(single, "approved-map");
  const canonicalHost = requiredArg(single, "canonical-host");
  const inventoryPath = single.get("inventory");
  const singleHost: string | undefined = single.get("host");
  const declaredHosts: string[] = repeated.get("host") ?? (singleHost === undefined ? [] : [singleHost]);
  const skillRoot = path.resolve(import.meta.dir, "..");
  const map = readValidated<RedirectMap>(approvedMapPath, path.resolve(skillRoot, "../dev-build-redirects/schemas/approved-redirect-map.schema.json"));
  const requests = buildDeployedRedirectRequests({ map, canonical_host: canonicalHost, declared_hosts: declaredHosts });
  const observations = await observeDeployedRedirects(requests, deployedPins());
  const result = deployedRedirectVerdict({ map, canonical_host: canonicalHost, declared_hosts: declaredHosts, observations });
  const output: { verdict: string; urls: DeployedRedirectUrlResult[]; next_step?: string } = {
    verdict: result.verdict,
    urls: result.urls,
    ...(inventoryPath === undefined ? {} : { next_step: `submit the old URLs from ${inventoryPath} to Search Console as a temporary sitemap` }),
  };
  console.log(JSON.stringify(output));
  process.exit(result.verdict === "FAIL" ? 1 : 0);
}
