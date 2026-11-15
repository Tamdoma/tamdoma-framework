// Page scripts the reader runs through javascript_tool on a Google results page. Each is a one-line IIFE
// returning compact JSON: {"b":1} on a CAPTCHA, else {"r":[host/path, ...]} and, for city reads, "f" (the footer location line).
// ponytail: the Chrome extension cuts tool output near 1,000-1,300 characters, so results stop at 10 links
// with paths cut at 80 characters. Raise both only if the extension's output ceiling grows.
const LINKS = String.raw`const d=document;if(location.pathname.startsWith('/sorry')||d.querySelector('#captcha-form,iframe[src*="recaptcha"]'))return JSON.stringify({b:1});const r=[];for(const h of d.querySelectorAll('#rso a h3')){const a=h.closest('a'),x=a.hostname.replace(/^www\./,'')+a.pathname.slice(0,80);if(!/(^|\.)google\.com$/.test(a.hostname)&&!r.includes(x)&&r.length<10)r.push(x)}`;

export const CITY_JS = `(()=>{${LINKS}const f=(d.querySelector('#footcnt')?.innerText??'').split('\\n').find(l=>/\\s-\\s/.test(l))??'';return JSON.stringify({r,f})})()`;

export const AREA_JS = `(()=>{${LINKS}return JSON.stringify({r})})()`;
