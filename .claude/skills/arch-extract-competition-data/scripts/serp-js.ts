// Page scripts the reader runs through javascript_tool on a Google results page, 4 per page load for results 1-3, 4-6, 7-9 and 10.
// Each is a one-line IIFE over the same selection returning compact JSON: {"b":1} on a CAPTCHA, else {"r":[[host/path, title], ...]}
// and, on the city script for results 1-3, "f" (the footer location line, whitespace runs as one space), plus "c", the checksum of the rest,
// so the save step refuses a page the reader retyped (provider-marking PM8).
// ponytail: the Chrome extension cuts tool output near 1,000-1,300 characters, so each script returns at most 3 results,
// with paths cut at 200 and titles at 90 characters. Raise them only if the extension's output ceiling grows.
// 32-bit FNV-1a over UTF-16 code units in base 36. The page scripts embed this same function.
export function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  return (hash >>> 0).toString(36);
}

const LINKS = String.raw`const d=document;if(location.pathname.startsWith('/sorry')||d.querySelector('#captcha-form,iframe[src*="recaptcha"]'))return JSON.stringify({b:1});const k=[],r=[];for(const h of d.querySelectorAll('#rso a h3')){const a=h.closest('a'),o=a.hostname.replace(/^www\./,''),x=o+a.pathname;if(!/(^|\.)google\.com$/.test(a.hostname)&&!k.includes(x)&&k.length<10){k.push(x);r.push([o+a.pathname.slice(0,200),h.innerText.slice(0,90)])}}`;
const FOOTER = String.raw`const f=((d.querySelector('#footcnt')?.innerText??'').split('\n').find(l=>/\s-\s/.test(l))??'').replace(/\s+/g,' ');`;
const RANGES: [number, number][] = [
  [0, 3],
  [3, 6],
  [6, 9],
  [9, 10]
];
// Bun prints the function over several lines with explicit semicolons, so joining them keeps it one valid line.
const CHECKSUM_JS = checksum.toString().replace(/\s*\n\s*/g, ' ');
const script = (line: string, body = ''): string => `(()=>{${LINKS}${body}const line=${line},sum=${CHECKSUM_JS};return JSON.stringify({...line,c:sum(JSON.stringify(line))})})()`;

export const CITY_JS: string[] = RANGES.map(([from, to]: [number, number], index: number) =>
  index === 0 ? script(`{r:r.slice(${from},${to}),f}`, FOOTER) : script(`{r:r.slice(${from},${to})}`)
);

export const AREA_JS: string[] = RANGES.map(([from, to]: [number, number]) => script(`{r:r.slice(${from},${to})}`));
