// Web security labs, lessons 5-8 (CSRF, CSP, cookies and tokens, OWASP and dependencies).
const R = String.raw;

const ESC = R`function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}`;

const PARSE_CSP = R`function parseCsp(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    const name = tokens[0].toLowerCase();
    if (!(name in out)) out[name] = tokens.slice(1);
  }
  return out;
}`;

const B64 = R`function b64urlDecode(s) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of s.replace(/=+$/, '')) {
    const i = abc.indexOf(ch);
    if (i < 0) throw new Error('base64url emas');
    value = ((value << 6) | i) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((value >> bits) & 255);
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}`;

const T1 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIiwiZXhwIjoxNzAwMDAwMDAwfQ.c2lnbmF0dXJl';
const T2 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoiQWxpIiwicSI6Ij8-Pj9-fiJ9.c2ln';

const SEMVER = R`function parse(v) {
  return v.replace(/^v/, '').split('.').map(Number);
}
function cmp(a, b) {
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}`;

module.exports = ({ S }) => ({
  5: [
    S('Xavfsiz metodlar', "`isSafeMethod(method)` GET, HEAD, OPTIONS va TRACE uchun true qaytarsin (katta-kichik harfsiz).",
      R`function isSafeMethod(method) {
  return method === 'GET';
}`,
      R`function isSafeMethod(method) {
  return ['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(String(method).toUpperCase());
}`,
      [["isSafeMethod('head')", 'true'], ["isSafeMethod('POST')", 'false'], ["isSafeMethod('OPTIONS')", 'true'], ["isSafeMethod('delete')", 'false']],
      "Metodni katta harfga keltiring."),
    S('Cookie yuboriladimi?', "`cookieSent(cookie, req)`: `cookie = { sameSite, secure }`, `req = { crossSite, method, topLevel }`. SameSite yozilmagan bo'lsa Lax. `None` + Secure siz — cookie umuman yo'q. Bir xil sayt — doim yuboriladi. Boshqa saytdan: Strict — yo'q; Lax — faqat topLevel va GET/HEAD; None — ha.",
      R`function cookieSent(cookie, req) {
  return cookie.sameSite !== 'Strict' || !req.crossSite;
}`,
      R`function cookieSent(cookie, req) {
  const mode = cookie.sameSite || 'Lax';
  if (mode === 'None' && !cookie.secure) return false;
  if (!req.crossSite) return true;
  if (mode === 'Strict') return false;
  if (mode === 'Lax') return !!req.topLevel && ['GET', 'HEAD'].includes(req.method.toUpperCase());
  return true;
}`,
      [["cookieSent({ sameSite: 'Lax' }, { crossSite: true, method: 'POST', topLevel: true })", 'false'], ["cookieSent({ sameSite: 'Lax' }, { crossSite: true, method: 'GET', topLevel: true })", 'true'], ["cookieSent({ sameSite: 'Lax' }, { crossSite: true, method: 'GET', topLevel: false })", 'false'], ["cookieSent({ sameSite: 'None' }, { crossSite: true, method: 'GET', topLevel: true })", 'false'], ["cookieSent({}, { crossSite: true, method: 'POST', topLevel: true })", 'false'], ["cookieSent({ sameSite: 'Strict' }, { crossSite: false, method: 'POST', topLevel: false })", 'true']],
      "Avval None+Secure, keyin same-site, keyin rejimlar."),
    S('Tokenlarni solishtirish', "`tokensMatch(a, b)`: ikkala qiymat ham bo'sh bo'lmagan satr va teng bo'lsa true. Solishtirish birinchi farqda to'xtamasin (constant-time — vaqt bo'yicha bir xil): barcha belgilarni XOR qilib yig'ing.",
      R`function tokensMatch(a, b) {
  return a == b;
}`,
      R`function tokensMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}`,
      [["tokensMatch('abc', 'abc')", 'true'], ['tokensMatch(undefined, undefined)', 'false'], ["tokensMatch('', '')", 'false'], ["tokensMatch('abc', 'abd')", 'false'], ["tokensMatch('abc', 'abcd')", 'false']],
      "undefined == undefined — true, bu xavfli."),
    S('Origin tekshiruvi', "`originOk(headers, allowed)`: `headers` kichik harfli. Origin bo'lsa u `allowed` ga teng bo'lishi kerak (`'null'` — yo'q). Origin bo'lmasa, Referer ning origin i tekshiriladi. Ikkalasi ham bo'lmasa — false.",
      R`function originOk(headers, allowed) {
  return !headers.origin || headers.origin === allowed;
}`,
      R`function originOk(headers, allowed) {
  if (headers.origin) return headers.origin !== 'null' && headers.origin === allowed;
  if (headers.referer) {
    try { return new URL(headers.referer).origin === allowed; } catch (e) { return false; }
  }
  return false;
}`,
      [["originOk({ origin: 'https://bank.uz' }, 'https://bank.uz')", 'true'], ["originOk({}, 'https://bank.uz')", 'false'], ["originOk({ referer: 'https://bank.uz/transfer?x=1' }, 'https://bank.uz')", 'true'], ["originOk({ referer: 'https://bank.uz.evil.io/' }, 'https://bank.uz')", 'false'], ["originOk({ origin: 'null' }, 'null')", 'false']],
      "Referer dan faqat origin qismini oling."),
    S('Double submit', "`doubleSubmitOk(cookieHeader, headerToken)`: Cookie sarlavhasidan aynan `csrf` nomli cookie ni toping va uni sarlavhadagi token bilan solishtiring. Bo'sh token — false.",
      R`function doubleSubmitOk(cookieHeader, headerToken) {
  return cookieHeader.includes(headerToken);
}`,
      R`function doubleSubmitOk(cookieHeader, headerToken) {
  let value = '';
  for (const part of cookieHeader.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === 'csrf') { value = part.slice(i + 1).trim(); break; }
  }
  return !!value && value === headerToken;
}`,
      [["doubleSubmitOk('sid=1; csrf=abc123', 'abc123')", 'true'], ["doubleSubmitOk('sid=1; csrf=abc123', 'abc')", 'false'], ["doubleSubmitOk('sid=1', '')", 'false'], ["doubleSubmitOk('xcsrf=evil; csrf=good', 'evil')", 'false']],
      "Cookie nomini aniq solishtiring."),
    S('Cookie sarlavhasini tahlil qilish', "`parseCookies(header)` `'a=1; token=x=y==; name=Ali%20V'` dan obyekt yasasin. Qiymat birinchi `=` dan keyin boshlanadi va dekodlanadi; nom va qiymat atrofidagi bo'sh joy olib tashlanadi; bir nom takrorlansa birinchisi qoladi.",
      R`function parseCookies(header) {
  const out = {};
  header.split('; ').forEach((p) => {
    const [k, v] = p.split('=');
    out[k] = v;
  });
  return out;
}`,
      R`function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const name = part.slice(0, i).trim();
    if (!name || name in out) continue;
    let value = part.slice(i + 1).trim();
    try { value = decodeURIComponent(value); } catch (e) { /* qiymat o'zicha qoladi */ }
    out[name] = value;
  }
  return out;
}`,
      [["parseCookies('a=1; token=x=y==; name=Ali%20V')", "({ a: '1', token: 'x=y==', name: 'Ali V' })"], ["parseCookies('')", '({})'], ["parseCookies('a=1;b=2; a=3')", "({ a: '1', b: '2' })"]],
      "indexOf('=') birinchi tenglikni topadi."),
    S('CSRF guard', "`csrfGuard(req, session)` status kod qaytaradi: xavfsiz metod — 200; boshqalarida `x-csrf-token` sarlavhasi sessiyadagi bo'sh bo'lmagan token ga teng bo'lsa 200, aks holda 403.",
      R`function csrfGuard(req, session) {
  return req.method === 'POST' && req.headers['x-csrf-token'] !== session.csrf ? 403 : 200;
}`,
      R`function csrfGuard(req, session) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) return 200;
  const token = req.headers['x-csrf-token'];
  return session.csrf && token === session.csrf ? 200 : 403;
}`,
      [["csrfGuard({ method: 'GET', headers: {} }, { csrf: 't1' })", '200'], ["csrfGuard({ method: 'POST', headers: { 'x-csrf-token': 't1' } }, { csrf: 't1' })", '200'], ["csrfGuard({ method: 'DELETE', headers: {} }, { csrf: 't1' })", '403'], ["csrfGuard({ method: 'POST', headers: {} }, {})", '403']],
      "Barcha o'zgartiruvchi metodlar tekshirilsin."),
    S('Yashirin token maydoni', "`hiddenTokenField(token)` `<input type=\"hidden\" name=\"_csrf\" value=\"TOKEN\">` qaytarsin, token atribut uchun kodlangan holda.",
      R`function hiddenTokenField(token) {
  return '<input type="hidden" name="_csrf" value="' + token + '">';
}`,
      ESC + R`
function hiddenTokenField(token) {
  return '<input type="hidden" name="_csrf" value="' + escapeHtml(token) + '">';
}`,
      [[R`hiddenTokenField('a"b')`, R`'<input type="hidden" name="_csrf" value="a&quot;b">'`], ["hiddenTokenField('xyz')", R`'<input type="hidden" name="_csrf" value="xyz">'`]],
      "Atribut kontekstida qo'shtirnoq kodlanadi."),
    S('Faqat JSON', "`jsonOnly(req)`: o'zgartiruvchi so'rovlarda Content-Type aynan `application/json` bo'lsin (`;` dan keyingi parametr va harf katta-kichikligi hisobga olinmaydi). Forma bunday so'rovni preflight siz yubora olmaydi. Xavfsiz metodlar — true.",
      R`function jsonOnly(req) {
  return (req.headers['content-type'] || '').includes('json');
}`,
      R`function jsonOnly(req) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) return true;
  const type = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  return type === 'application/json';
}`,
      [["jsonOnly({ method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' } })", 'true'], ["jsonOnly({ method: 'POST', headers: { 'content-type': 'text/plain' } })", 'false'], ["jsonOnly({ method: 'POST', headers: { 'content-type': 'text/plain; x=json' } })", 'false'], ["jsonOnly({ method: 'GET', headers: {} })", 'true'], ["jsonOnly({ method: 'PUT', headers: { 'content-type': 'Application/JSON' } })", 'true']],
      "includes emas, aniq tenglik."),
    S('Sec-Fetch-Site', "`fetchSiteAllowed(headers, method)`: `sec-fetch-site` bo'lmasa (eski brauzer) — true. `same-origin`, `same-site`, `none` — true. `cross-site` — faqat xavfsiz metod (GET/HEAD) va `sec-fetch-mode: navigate` bo'lsa true.",
      R`function fetchSiteAllowed(headers, method) {
  return headers['sec-fetch-site'] !== 'cross-site';
}`,
      R`function fetchSiteAllowed(headers, method) {
  const site = headers['sec-fetch-site'];
  if (!site || ['same-origin', 'same-site', 'none'].includes(site)) return true;
  return ['GET', 'HEAD'].includes(method.toUpperCase()) && headers['sec-fetch-mode'] === 'navigate';
}`,
      [["fetchSiteAllowed({ 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'cors' }, 'POST')", 'false'], ["fetchSiteAllowed({ 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate' }, 'GET')", 'true'], ["fetchSiteAllowed({ 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'no-cors' }, 'GET')", 'false'], ["fetchSiteAllowed({ 'sec-fetch-site': 'none' }, 'POST')", 'true'], ["fetchSiteAllowed({}, 'POST')", 'true']],
      "Link bosish — navigate, rasm — no-cors."),
  ],

  6: [
    S('CSP yig\'ish', "`buildCsp(policy)` obyektdan CSP sarlavhasini yasasin: direktivalar `; ` bilan, qiymatlar bo'sh joy bilan; qiymati bo'sh massiv bo'lsa faqat nom.",
      R`function buildCsp(policy) {
  return Object.entries(policy).map(([k, v]) => k + ' ' + v.join(' ')).join(', ');
}`,
      R`function buildCsp(policy) {
  return Object.entries(policy).map(([k, v]) => (v.length ? k + ' ' + v.join(' ') : k)).join('; ');
}`,
      [[R`buildCsp({ 'default-src': ["'self'"], 'img-src': ["'self'", 'https://cdn.uz'] })`, R`"default-src 'self'; img-src 'self' https://cdn.uz"`], [R`buildCsp({ 'upgrade-insecure-requests': [], 'object-src': ["'none'"] })`, R`"upgrade-insecure-requests; object-src 'none'"`]],
      "Direktivalar orasida nuqtali vergul."),
    S('CSP ni tahlil qilish', "`parseCsp(header)` direktivalarni obyektga aylantirsin: nomlar kichik harfda, qiymatlar massiv, takrorlangan direktivada birinchisi qoladi (brauzer ham shunday qiladi), bo'sh qismlar tashlanadi.",
      R`function parseCsp(header) {
  const out = {};
  header.split(';').forEach((part) => {
    const [name, ...rest] = part.trim().split(' ');
    out[name] = rest;
  });
  return out;
}`,
      PARSE_CSP,
      [[R`parseCsp("Script-Src 'self' https://a.uz; script-src *; img-src data:")`, R`({ 'script-src': ["'self'", 'https://a.uz'], 'img-src': ['data:'] })`], [R`parseCsp("default-src 'none';;")`, R`({ 'default-src': ["'none'"] })`]],
      "name in out bilan birinchisini saqlang."),
    S('Iframe ga ruxsat', "`frameAllowed(csp, xfo, parentOrigin, selfOrigin)`: CSP da frame-ancestors bo'lsa, faqat unga qarang (`'none'` — yo'q, `'self'` — parent selfOrigin ga teng bo'lsa, `*` yoki aniq origin). Bo'lmasa X-Frame-Options: DENY — yo'q, SAMEORIGIN — faqat o'z origin. Hech biri bo'lmasa — ruxsat.",
      PARSE_CSP + R`
function frameAllowed(csp, xfo, parentOrigin, selfOrigin) {
  const x = String(xfo || '').toUpperCase();
  if (x === 'DENY') return false;
  if (x === 'SAMEORIGIN') return parentOrigin === selfOrigin;
  return true;
}`,
      PARSE_CSP + R`
function frameAllowed(csp, xfo, parentOrigin, selfOrigin) {
  const fa = parseCsp(csp)['frame-ancestors'];
  if (fa) {
    if (fa.includes("'none'")) return false;
    return fa.some((s) => (s === "'self'" ? parentOrigin === selfOrigin : s === '*' || s === parentOrigin));
  }
  const x = String(xfo || '').toUpperCase();
  if (x === 'DENY') return false;
  if (x === 'SAMEORIGIN') return parentOrigin === selfOrigin;
  return true;
}`,
      [[R`frameAllowed("frame-ancestors 'none'", '', 'https://evil.uz', 'https://app.uz')`, 'false'], ["frameAllowed('frame-ancestors https://partner.uz', 'DENY', 'https://partner.uz', 'https://app.uz')", 'true'], ["frameAllowed('', 'SAMEORIGIN', 'https://app.uz', 'https://app.uz')", 'true'], [R`frameAllowed("frame-ancestors 'self'", '', 'https://evil.uz', 'https://app.uz')`, 'false'], ["frameAllowed('', '', 'https://evil.uz', 'https://app.uz')", 'true']],
      "frame-ancestors X-Frame-Options dan ustun."),
    S('Skriptga ruxsat', "`scriptAllowed(csp, scriptUrl, pageOrigin)`: ro'yxat — script-src, u bo'lmasa default-src, ikkalasi ham bo'lmasa — ruxsat. Manba mos keladi: `*`, `'self'` (bir xil origin), aniq origin (`https://cdn.uz`) yoki scheme (`https:`). Nisbiy URL sahifa origin iga nisbatan.",
      PARSE_CSP + R`
function scriptAllowed(csp, scriptUrl, pageOrigin) {
  const list = parseCsp(csp)['script-src'];
  if (!list) return true;
  return list.some((s) => s.includes(new URL(scriptUrl, pageOrigin).hostname));
}`,
      PARSE_CSP + R`
function scriptAllowed(csp, scriptUrl, pageOrigin) {
  const p = parseCsp(csp);
  const list = p['script-src'] || p['default-src'];
  if (!list) return true;
  const u = new URL(scriptUrl, pageOrigin);
  return list.some((s) => {
    if (s === '*') return u.protocol === 'http:' || u.protocol === 'https:';
    if (s === "'self'") return u.origin === pageOrigin;
    if (/^[a-z]+:$/.test(s)) return u.protocol === s;
    return u.origin === s.replace(/\/$/, '');
  });
}`,
      [[R`scriptAllowed("default-src 'self'", '/app.js', 'https://app.uz')`, 'true'], [R`scriptAllowed("default-src 'self'", 'https://cdn.uz/a.js', 'https://app.uz')`, 'false'], [R`scriptAllowed("default-src 'none'; script-src https://cdn.uz", 'https://cdn.uz/lib.js', 'https://app.uz')`, 'true'], ["scriptAllowed('script-src https:', 'https://evil.uz/x.js', 'https://app.uz')", 'true'], ["scriptAllowed('img-src *', 'https://evil.uz/x.js', 'https://app.uz')", 'true'], [R`scriptAllowed("script-src 'self'", 'https://app.uz.evil.io/x.js', 'https://app.uz')`, 'false']],
      "default-src — zaxira qiymat."),
    S('Inline skript', "`inlineAllowed(csp, nonce)`: ro'yxat — script-src yoki default-src (yo'q bo'lsa ruxsat). Skript nonce i ro'yxatdagi `'nonce-...'` ga mos kelsa — ruxsat. Ro'yxatda biror nonce yoki hash (`'sha256-...'`) bo'lsa, `'unsafe-inline'` e'tiborsiz. Aks holda `'unsafe-inline'` bo'lsa ruxsat.",
      PARSE_CSP + R`
function inlineAllowed(csp, nonce) {
  const p = parseCsp(csp);
  const list = p['script-src'] || p['default-src'];
  if (!list) return true;
  return list.includes("'unsafe-inline'") || list.includes("'nonce-" + nonce + "'");
}`,
      PARSE_CSP + R`
function inlineAllowed(csp, nonce) {
  const p = parseCsp(csp);
  const list = p['script-src'] || p['default-src'];
  if (!list) return true;
  if (nonce && list.includes("'nonce-" + nonce + "'")) return true;
  if (list.some((s) => /^'(nonce|sha256|sha384|sha512)-/.test(s))) return false;
  return list.includes("'unsafe-inline'");
}`,
      [[R`inlineAllowed("script-src 'self' 'unsafe-inline' 'nonce-abc'")`, 'false'], [R`inlineAllowed("script-src 'self' 'unsafe-inline' 'nonce-abc'", 'abc')`, 'true'], [R`inlineAllowed("script-src 'self'", 'abc')`, 'false'], [R`inlineAllowed("default-src 'self' 'unsafe-inline'")`, 'true'], ["inlineAllowed('img-src *')", 'true']],
      "Nonce yoki hash bo'lsa unsafe-inline ishlamaydi."),
    S('Nonce qo\'shish', "`addNonce(html, nonce)` har bir nonce siz `<script` ochuvchi tegiga ` nonce=\"N\"` qo'shsin (darhol `<script` dan keyin). Nonce i bor teglar o'zgarmasin.",
      R`function addNonce(html, nonce) {
  return html.replace('<script', '<script nonce="' + nonce + '"');
}`,
      R`function addNonce(html, nonce) {
  return html.replace(/<script\b(?![^>]*\bnonce=)/gi, (m) => m + ' nonce="' + nonce + '"');
}`,
      [[R`addNonce('<script src="/a.js"></script><script>go()</script>', 'n1')`, R`'<script nonce="n1" src="/a.js"></script><script nonce="n1">go()</script>'`], [R`addNonce('<script nonce="old">x()</script>', 'n1')`, R`'<script nonce="old">x()</script>'`], ["addNonce('<p>Hi</p>', 'n1')", "'<p>Hi</p>'"]],
      "Regex g bayrog'i va negative lookahead."),
    S('Xavfsizlik sarlavhalari', "`securityHeaders()` tavsiya etilgan sarlavhalar obyektini qaytarsin: X-Content-Type-Options `nosniff`, Referrer-Policy `strict-origin-when-cross-origin`, CSP da `frame-ancestors 'none'` va `object-src 'none'`, Strict-Transport-Security da max-age kamida bir yil (31536000). X-Powered-By bo'lmasin.",
      R`function securityHeaders() {
  return { 'X-Powered-By': 'Express', 'Strict-Transport-Security': 'max-age=3600' };
}`,
      R`function securityHeaders() {
  return {
    'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
}`,
      [["securityHeaders()['X-Content-Type-Options']", "'nosniff'"], [R`/frame-ancestors 'none'/.test(securityHeaders()['Content-Security-Policy']) && /object-src 'none'/.test(securityHeaders()['Content-Security-Policy'])`, 'true'], [R`Number(securityHeaders()['Strict-Transport-Security'].match(/max-age=(\d+)/)[1]) >= 31536000`, 'true'], ["securityHeaders()['Referrer-Policy']", "'strict-origin-when-cross-origin'"], ["'X-Powered-By' in securityHeaders()", 'false']],
      "X-Powered-By server texnologiyasini oshkor qiladi."),
    S('HSTS ni o\'qish', "`parseHsts(value)` `{ maxAge, includeSubDomains, preload }` qaytarsin. Direktivalar `;` bilan, nomlari katta-kichik harfsiz, max-age qo'shtirnoqda bo'lishi mumkin.",
      R`function parseHsts(value) {
  return {
    maxAge: parseInt(value.split('=')[1]),
    includeSubDomains: value.includes('includeSubDomains'),
    preload: value.includes('preload'),
  };
}`,
      R`function parseHsts(value) {
  const out = { maxAge: 0, includeSubDomains: false, preload: false };
  for (const part of value.split(';')) {
    const [rawName, rawVal = ''] = part.split('=');
    const name = rawName.trim().toLowerCase();
    if (name === 'max-age') out.maxAge = Number(rawVal.trim().replace(/"/g, ''));
    if (name === 'includesubdomains') out.includeSubDomains = true;
    if (name === 'preload') out.preload = true;
  }
  return out;
}`,
      [["parseHsts('max-age=31536000; includeSubDomains; preload')", '({ maxAge: 31536000, includeSubDomains: true, preload: true })'], [R`parseHsts('Max-Age="600"')`, '({ maxAge: 600, includeSubDomains: false, preload: false })'], ["parseHsts('includesubdomains; max-age=0')", '({ maxAge: 0, includeSubDomains: true, preload: false })']],
      "Har bir direktivani alohida tahlil qiling."),
    S('CSP zaif joylari', "`cspWeaknesses(csp)` shu tartibda kodlar qaytarsin: `unsafe-inline` (skript ro'yxatida bor va nonce/hash yo'q), `unsafe-eval`, `wildcard` (skript ro'yxatida `*`, `https:`, `http:` yoki `data:`; ro'yxat umuman yo'q bo'lsa ham), `no-object-src` (object-src yoki default-src aynan `'none'` emas), `no-base-uri` (base-uri yo'q). Skript ro'yxati — script-src, yo'q bo'lsa default-src.",
      PARSE_CSP + R`
function cspWeaknesses(csp) {
  const list = parseCsp(csp)['script-src'] || [];
  return list.includes("'unsafe-inline'") ? ['unsafe-inline'] : [];
}`,
      PARSE_CSP + R`
function cspWeaknesses(csp) {
  const p = parseCsp(csp);
  const script = p['script-src'] || p['default-src'];
  const out = [];
  const hasNonce = !!script && script.some((s) => /^'(nonce|sha256|sha384|sha512)-/.test(s));
  if (script && script.includes("'unsafe-inline'") && !hasNonce) out.push('unsafe-inline');
  if (script && script.includes("'unsafe-eval'")) out.push('unsafe-eval');
  if (!script || script.some((s) => ['*', 'https:', 'http:', 'data:'].includes(s))) out.push('wildcard');
  const obj = p['object-src'] || p['default-src'];
  if (!obj || obj.join(' ') !== "'none'") out.push('no-object-src');
  if (!p['base-uri']) out.push('no-base-uri');
  return out;
}`,
      [[R`cspWeaknesses("default-src 'self'; script-src 'self' https:; object-src 'none'; base-uri 'none'")`, "['wildcard']"], [R`cspWeaknesses("script-src 'self' 'unsafe-inline' 'unsafe-eval'")`, "['unsafe-inline', 'unsafe-eval', 'no-object-src', 'no-base-uri']"], [R`cspWeaknesses("default-src 'none'; script-src 'nonce-a' 'unsafe-inline'; base-uri 'self'")`, '[]'], ["cspWeaknesses('img-src *')", "['wildcard', 'no-object-src', 'no-base-uri']"]],
      "Har bir tekshiruv alohida if."),
    S('Meta teg cheklovi', "`metaSupported(directive)`: `<meta http-equiv=\"Content-Security-Policy\">` da ishlamaydigan direktivalar — frame-ancestors, report-uri, sandbox — uchun false, qolganlari uchun true. Bo'sh joy va harf kattaligi hisobga olinmasin.",
      R`function metaSupported(directive) {
  return true;
}`,
      R`function metaSupported(directive) {
  return !['frame-ancestors', 'report-uri', 'sandbox'].includes(directive.trim().toLowerCase());
}`,
      [["metaSupported('frame-ancestors')", 'false'], ["metaSupported('Report-URI')", 'false'], ["metaSupported('script-src')", 'true'], ["metaSupported(' sandbox ')", 'false']],
      "Bu direktivalar faqat HTTP sarlavhada ishlaydi."),
  ],

  7: [
    S('Set-Cookie yasash', "`buildSetCookie(name, value, opts)`: `name=QIYMAT` (qiymat encodeURIComponent bilan), keyin shu tartibda: `Path` (standart `/`), `Max-Age`, `Domain`, `HttpOnly`, `Secure`, `SameSite`. Faqat berilgan atributlar yozilsin, ajratuvchi `; `.",
      R`function buildSetCookie(name, value, opts) {
  return name + '=' + value + '; Path=/';
}`,
      R`function buildSetCookie(name, value, opts) {
  const parts = [name + '=' + encodeURIComponent(value), 'Path=' + (opts.path || '/')];
  if (opts.maxAge !== undefined) parts.push('Max-Age=' + opts.maxAge);
  if (opts.domain) parts.push('Domain=' + opts.domain);
  if (opts.httpOnly) parts.push('HttpOnly');
  if (opts.secure) parts.push('Secure');
  if (opts.sameSite) parts.push('SameSite=' + opts.sameSite);
  return parts.join('; ');
}`,
      [["buildSetCookie('sid', 'a b;c', { maxAge: 3600, httpOnly: true, secure: true, sameSite: 'Lax' })", "'sid=a%20b%3Bc; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax'"], ["buildSetCookie('theme', 'dark', {})", "'theme=dark; Path=/'"], ["buildSetCookie('x', '1', { maxAge: 0 })", "'x=1; Path=/; Max-Age=0'"]],
      "Max-Age=0 ham yozilishi kerak (cookie ni o'chirish)."),
    S('Set-Cookie ni o\'qish', "`parseSetCookie(str)` `{ name, value, httpOnly, secure, sameSite, path, maxAge, domain }` qaytarsin. Atribut nomlari katta-kichik harfsiz, value dekodlanadi, sameSite `Strict`/`Lax`/`None` ko'rinishida, maxAge son. Yo'q atributlar: false yoki null.",
      R`function parseSetCookie(str) {
  const [first] = str.split(';');
  const [name, value] = first.split('=');
  return { name, value, httpOnly: str.includes('HttpOnly'), secure: str.includes('Secure') };
}`,
      R`function parseSetCookie(str) {
  const [first, ...attrs] = str.split(';');
  const i = first.indexOf('=');
  const out = { name: first.slice(0, i).trim(), value: decodeURIComponent(first.slice(i + 1).trim()), httpOnly: false, secure: false, sameSite: null, path: null, maxAge: null, domain: null };
  for (const a of attrs) {
    const j = a.indexOf('=');
    const key = (j < 0 ? a : a.slice(0, j)).trim().toLowerCase();
    const val = j < 0 ? '' : a.slice(j + 1).trim();
    if (key === 'httponly') out.httpOnly = true;
    else if (key === 'secure') out.secure = true;
    else if (key === 'samesite') out.sameSite = val.charAt(0).toUpperCase() + val.slice(1).toLowerCase();
    else if (key === 'path') out.path = val;
    else if (key === 'max-age') out.maxAge = Number(val);
    else if (key === 'domain') out.domain = val;
  }
  return out;
}`,
      [["parseSetCookie('sid=x%3D1; path=/; max-age=60; HTTPONLY; secure; SameSite=strict')", "({ name: 'sid', value: 'x=1', httpOnly: true, secure: true, sameSite: 'Strict', path: '/', maxAge: 60, domain: null })"], ["parseSetCookie('a=b')", "({ name: 'a', value: 'b', httpOnly: false, secure: false, sameSite: null, path: null, maxAge: null, domain: null })"]],
      "Har bir atributni nomi bo'yicha ajrating."),
    S('Cookie auditi', "`auditCookie(c)` (parseSetCookie natijasi) muammolarni shu tartibda qaytarsin: `no-secure`; `no-httponly` (nomi sid, session yoki token so'zini o'z ichiga olsa); `none-without-secure`; `no-samesite`; `__Host-rules` (nom `__Host-` bilan boshlanadi, lekin Secure yo'q, Path `/` emas yoki Domain bor).",
      R`function auditCookie(c) {
  return c.secure ? [] : ['no-secure'];
}`,
      R`function auditCookie(c) {
  const out = [];
  if (!c.secure) out.push('no-secure');
  if (!c.httpOnly && /sid|session|token/i.test(c.name)) out.push('no-httponly');
  if (c.sameSite === 'None' && !c.secure) out.push('none-without-secure');
  if (!c.sameSite) out.push('no-samesite');
  if (c.name.startsWith('__Host-') && (!c.secure || c.path !== '/' || c.domain)) out.push('__Host-rules');
  return out;
}`,
      [["auditCookie({ name: '__Host-sid', value: '1', httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: 3600, domain: null })", '[]'], ["auditCookie({ name: 'sid', value: '1', httpOnly: false, secure: false, sameSite: 'None', path: '/', maxAge: null, domain: null })", "['no-secure', 'no-httponly', 'none-without-secure']"], ["auditCookie({ name: '__Host-sid', value: '1', httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: null, domain: 'shop.uz' })", "['__Host-rules']"], ["auditCookie({ name: 'theme', value: 'dark', httpOnly: false, secure: true, sameSite: null, path: '/', maxAge: null, domain: null })", "['no-samesite']"]],
      "Har bir qoida — alohida tekshiruv."),
    S('JWT payload', "`jwtPayload(token)` JWT ning ikkinchi qismini (payload) dekodlab, obyekt qaytarsin. Token uch qismdan iborat bo'lmasa yoki JSON buzuq bo'lsa — null. `b64urlDecode` tayyor.",
      B64 + R`
function jwtPayload(token) {
  return JSON.parse(b64urlDecode(token.split('.')[0]));
}`,
      B64 + R`
function jwtPayload(token) {
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(b64urlDecode(parts[1]));
  } catch (e) {
    return null;
  }
}`,
      [["jwtPayload('" + T1 + "').sub", "'42'"], ["jwtPayload('" + T2 + "').name", "'Ali'"], ["jwtPayload('abc')", 'null']],
      "header.payload.signature — payload ikkinchi."),
    S('Muddat tugadimi?', "`isExpired(payload, nowSec, skew = 0)`: exp son bo'lmasa — tugagan deb hisoblang. `nowSec >= exp + skew` bo'lsa tugagan.",
      R`function isExpired(payload, nowSec, skew = 0) {
  return payload.exp < nowSec;
}`,
      R`function isExpired(payload, nowSec, skew = 0) {
  if (typeof payload.exp !== 'number') return true;
  return nowSec >= payload.exp + skew;
}`,
      [['isExpired({ exp: 100 }, 100)', 'true'], ['isExpired({ exp: 100 }, 90)', 'false'], ['isExpired({}, 50)', 'true'], ['isExpired({ exp: 100 }, 120, 30)', 'false'], ["isExpired({ exp: '200' }, 100)", 'true']],
      "exp yo'q token — yaroqsiz token."),
    S('Algoritmni tekshirish', "`acceptAlg(header, allowed)`: header dagi alg ruxsat ro'yxatida bo'lsagina true. `none` (har qanday yozuvda) va alg yo'q bo'lsa — false.",
      R`function acceptAlg(header, allowed) {
  return header.alg !== 'none';
}`,
      R`function acceptAlg(header, allowed) {
  const alg = header && header.alg;
  if (typeof alg !== 'string' || alg.toLowerCase() === 'none') return false;
  return allowed.includes(alg);
}`,
      [["acceptAlg({ alg: 'RS256' }, ['RS256'])", 'true'], ["acceptAlg({ alg: 'NONE' }, ['RS256'])", 'false'], ["acceptAlg({ alg: 'HS256' }, ['RS256'])", 'false'], ["acceptAlg({}, ['RS256'])", 'false']],
      "Algoritmni server belgilaydi, token emas."),
    S('Token xotirada', "`createTokenStore()` `{ set, get, clear }` qaytarsin. Token yopilma (closure) ichida saqlansin — global o'zgaruvchi yoki localStorage da emas. Bo'sh holatda get null qaytaradi.",
      R`function createTokenStore() {
  return {
    set(t) { globalThis.token = t; },
    get() { return globalThis.token ?? null; },
    clear() { globalThis.token = null; },
  };
}`,
      R`function createTokenStore() {
  let token = null;
  return {
    set(t) { token = t; },
    get() { return token; },
    clear() { token = null; },
  };
}`,
      [["(() => { const s = createTokenStore(); s.set('abc'); return s.get(); })()", "'abc'"], ["(() => { const s = createTokenStore(); s.set('abc'); return 'token' in globalThis; })()", 'false'], ["(() => { const s = createTokenStore(); s.set('a'); s.clear(); return s.get(); })()", 'null'], ["(() => { const a = createTokenStore(); const b = createTokenStore(); a.set('x'); return b.get(); })()", 'null']],
      "let o'zgaruvchi funksiya ichida."),
    S('Qachon yangilash kerak?', "`refreshDelayMs(expSec, nowSec, marginSec = 60)` token tugashidan `marginSec` oldin yangilash uchun necha millisekund kutishni qaytarsin; manfiy bo'lsa 0.",
      R`function refreshDelayMs(expSec, nowSec, marginSec = 60) {
  return (expSec - nowSec) * 1000;
}`,
      R`function refreshDelayMs(expSec, nowSec, marginSec = 60) {
  return Math.max(0, (expSec - marginSec - nowSec) * 1000);
}`,
      [['refreshDelayMs(1000, 400)', '540000'], ['refreshDelayMs(1000, 990)', '0'], ['refreshDelayMs(1000, 400, 100)', '500000']],
      "Zaxira vaqtini ayiring va 0 dan kichik bo'lmasin."),
    S('Bitta refresh so\'rovi', "`createRefresher(refreshFn)` funksiya qaytaradi. Bir vaqtda bir necha marta chaqirilsa, refreshFn faqat bir marta ishlasin va hamma bir xil natija olsin. Tugagach, keyingi chaqiruv yangi refresh boshlaydi.",
      R`function createRefresher(refreshFn) {
  return () => refreshFn();
}`,
      R`function createRefresher(refreshFn) {
  let inflight = null;
  return () => {
    if (!inflight) inflight = Promise.resolve(refreshFn()).finally(() => { inflight = null; });
    return inflight;
  };
}`,
      [["(async () => { let n = 0; const get = createRefresher(async () => { n++; await new Promise((r) => setTimeout(r, 10)); return 't' + n; }); const r = await Promise.all([get(), get(), get()]); return [n, r]; })()", "[1, ['t1', 't1', 't1']]"], ["(async () => { let n = 0; const get = createRefresher(async () => ++n); await get(); await get(); return n; })()", '2']],
      "Jarayondagi promise ni saqlab qo'ying."),
    S('Bundle ga tushgan sirlar', "`leakedSecrets(env)` brauzerga tushadigan (`VITE_`, `NEXT_PUBLIC_`, `REACT_APP_` bilan boshlanadigan) va nomida SECRET, PRIVATE, PASSWORD yoki TOKEN bo'lgan kalitlarni alifbo tartibida qaytarsin.",
      R`function leakedSecrets(env) {
  return Object.keys(env).filter((k) => k.startsWith('VITE_') && k.includes('SECRET'));
}`,
      R`function leakedSecrets(env) {
  return Object.keys(env)
    .filter((k) => /^(VITE_|NEXT_PUBLIC_|REACT_APP_)/.test(k) && /SECRET|PRIVATE|PASSWORD|TOKEN/.test(k))
    .sort();
}`,
      [["leakedSecrets({ VITE_API_URL: 'x', VITE_STRIPE_SECRET: 'sk', DB_PASSWORD: 'p', NEXT_PUBLIC_GITHUB_TOKEN: 't', REACT_APP_PRIVATE_KEY: 'k' })", "['NEXT_PUBLIC_GITHUB_TOKEN', 'REACT_APP_PRIVATE_KEY', 'VITE_STRIPE_SECRET']"], ["leakedSecrets({ VITE_TITLE: 'Qadam' })", '[]']],
      "DB_PASSWORD serverda qoladi, u bundle ga tushmaydi."),
  ],

  8: [
    S('Versiya diapazoni', "`satisfies(version, range)`: range bo'sh joy bilan ajratilgan shartlar (`<1.2.3`, `>=1.0.0`, `<=`, `>`, `=` yoki shunchaki `1.0.0`). Hammasi bajarilsa true. Versiyalarni son sifatida solishtiring.",
      R`function satisfies(version, range) {
  return version < range.slice(1);
}`,
      SEMVER + R`
function satisfies(version, range) {
  return range.trim().split(/\s+/).every((cond) => {
    const m = cond.match(/^(<=|>=|<|>|=)?(.+)$/);
    const c = cmp(version, m[2]);
    switch (m[1]) {
      case '<': return c < 0;
      case '<=': return c <= 0;
      case '>': return c > 0;
      case '>=': return c >= 0;
      default: return c === 0;
    }
  });
}`,
      [["satisfies('1.10.0', '<1.9.0')", 'false'], ["satisfies('1.4.1', '>=1.0.0 <1.4.2')", 'true'], ["satisfies('1.4.2', '>=1.0.0 <1.4.2')", 'false'], ["satisfies('2.0.0', '2.0.0')", 'true'], ["satisfies('0.9.9', '>=1.0.0 <1.4.2')", 'false']],
      "'1.10.0' < '1.9.0' satr sifatida true — shuning uchun son kerak."),
    S('Audit xulosasi', "`auditSummary(list)` `[{ severity }]` dan `{ critical, high, moderate, low, total }` sanog'ini qaytarsin. Boshqa darajalar (info) total ga kirmaydi.",
      R`function auditSummary(list) {
  return { critical: list.filter((a) => a.severity === 'critical').length, high: list.filter((a) => a.severity === 'high').length };
}`,
      R`function auditSummary(list) {
  const out = { critical: 0, high: 0, moderate: 0, low: 0, total: 0 };
  for (const a of list) {
    if (a.severity in out && a.severity !== 'total') {
      out[a.severity] += 1;
      out.total += 1;
    }
  }
  return out;
}`,
      [["auditSummary([{ severity: 'high' }, { severity: 'low' }, { severity: 'high' }, { severity: 'critical' }, { severity: 'info' }])", '({ critical: 1, high: 2, moderate: 0, low: 1, total: 4 })'], ['auditSummary([])', '({ critical: 0, high: 0, moderate: 0, low: 0, total: 0 })']],
      "Barcha kalitlar 0 dan boshlansin."),
    S('Tuzatish versiyasi', "`pickFix(current, patched)` — tuzatilgan versiyalar ichidan joriy versiyadan katta yoki teng, major qismi bir xil bo'lgan eng kichigini qaytarsin. Bunday versiya bo'lmasa null (major yangilash kerak).",
      R`function pickFix(current, patched) {
  return patched[0] || null;
}`,
      SEMVER + R`
function pickFix(current, patched) {
  const major = parse(current)[0];
  const ok = patched.filter((v) => parse(v)[0] === major && cmp(v, current) >= 0).sort(cmp);
  return ok[0] || null;
}`,
      [["pickFix('4.17.15', ['5.0.0', '4.17.21', '4.17.19'])", "'4.17.19'"], ["pickFix('1.2.0', ['2.0.1'])", 'null'], ["pickFix('1.2.0', ['1.1.9', '1.10.0', '1.3.0'])", "'1.3.0'"]],
      "Versiyalarni sonli solishtirish bilan tartiblang."),
    S('Typosquatting', "`typosquat(name, popular)`: name mashhur paketlardan biriga juda o'xshash bo'lsa (bitta harf qo'shilgan, o'chirilgan, almashgan yoki yonma-yon ikki harf o'rin almashgan), lekin aynan o'zi bo'lmasa, o'sha mashhur nomni qaytarsin; aks holda null.",
      R`function typosquat(name, popular) {
  return popular.find((p) => p !== name && p.startsWith(name.slice(0, 3))) || null;
}`,
      R`function dist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
function typosquat(name, popular) {
  if (popular.includes(name)) return null;
  return popular.find((p) => dist(name, p) === 1) || null;
}`,
      [["typosquat('reactt', ['react', 'lodash'])", "'react'"], ["typosquat('lodahs', ['react', 'lodash'])", "'lodash'"], ["typosquat('react', ['react'])", 'null'], ["typosquat('redux', ['react', 'lodash'])", 'null'], ["typosquat('expres', ['express'])", "'express'"], ["typosquat('raect', ['react'])", "'react'"], ["typosquat('reaktor', ['react'])", 'null']],
      "Damerau-Levenshtein masofasi 1."),
    S('integrity qiymati', "`validIntegrity(value)`: bo'sh joy bilan ajratilgan har bir qism `sha256-`, `sha384-` yoki `sha512-` + base64 bo'lsin va base64 uzunligi algoritmga mos kelsin (44, 64, 88 belgi).",
      R`function validIntegrity(value) {
  return value.startsWith('sha');
}`,
      R`const LEN = { sha256: 44, sha384: 64, sha512: 88 };
function validIntegrity(value) {
  const parts = String(value).trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 && parts.every((p) => {
    const m = p.match(/^(sha256|sha384|sha512)-([A-Za-z0-9+/]+={0,2})$/);
    return !!m && m[2].length === LEN[m[1]];
  });
}`,
      [["validIntegrity('sha384-11LCxR+6DimqGQVwqdQlPkQHegWNMpf6OlYw1b0BJiL5fCisrtMTtcg7uZDKp9qF')", 'true'], ["validIntegrity('sha1-abc')", 'false'], ["validIntegrity('sha256-short')", 'false'], ["validIntegrity('sha256-LXEWQrcmsEQBYnyp+6wy9chTD7GQPMTbAiWHF5IaSIE= sha512-pKvURIxJVi2CgRXROh/M6pJ/UrTVRZKX+LQ+QtqJI4vBNibkPcs43bCCSIkn7JBPtCBXRDmD6IWFF51QVRr+Yg==')", 'true'], ["validIntegrity('')", 'false']],
      "Hash uzunligi algoritmga bog'liq."),
    S('Kim tahrirlay oladi?', "`canEdit(user, doc)`: foydalanuvchi bo'lmasa — false; admin — true; hujjat egasi (`doc.ownerId === user.id`) — true; boshqalar — false (hujjat ochiq bo'lsa ham).",
      R`function canEdit(user, doc) {
  return user.role === 'admin' || doc.public;
}`,
      R`function canEdit(user, doc) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return doc.ownerId === user.id;
}`,
      [["canEdit({ id: 1, role: 'user' }, { ownerId: 1, public: false })", 'true'], ["canEdit({ id: 2, role: 'user' }, { ownerId: 1, public: true })", 'false'], ["canEdit({ id: 3, role: 'admin' }, { ownerId: 1 })", 'true'], ['canEdit(null, { ownerId: 1 })', 'false']],
      "Ochiq — ko'rish uchun, tahrirlash uchun emas."),
    S('IDOR ni yopish', "`visibleOrders(user, orders)`: admin hammasini ko'radi, boshqalar faqat o'zinikini (`ownerId === user.id`).",
      R`function visibleOrders(user, orders) {
  return orders;
}`,
      R`function visibleOrders(user, orders) {
  if (user.role === 'admin') return orders;
  return orders.filter((o) => o.ownerId === user.id);
}`,
      [["visibleOrders({ id: 2, role: 'user' }, [{ id: 10, ownerId: 1 }, { id: 11, ownerId: 2 }]).map((o) => o.id)", '[11]'], ["visibleOrders({ id: 9, role: 'admin' }, [{ id: 10, ownerId: 1 }, { id: 11, ownerId: 2 }]).length", '2']],
      "Har bir obyekt egasi tekshirilsin."),
    S('Aniq bo\'lmagan versiyalar', "`looseVersions(deps)` dependencies obyektidan aniq versiya (`1.2.3`) bo'lmagan paket nomlarini alifbo tartibida qaytarsin: `^`, `~`, `*`, `latest`, `>=` va boshqalar.",
      R`function looseVersions(deps) {
  return Object.keys(deps).filter((k) => deps[k].startsWith('^'));
}`,
      R`function looseVersions(deps) {
  return Object.keys(deps).filter((k) => !/^\d+\.\d+\.\d+$/.test(deps[k])).sort();
}`,
      [["looseVersions({ react: '18.3.1', lodash: '^4.17.21', axios: '~1.6.0', left: '*', x: 'latest', y: '>=1.0.0' })", "['axios', 'left', 'lodash', 'x', 'y']"], ["looseVersions({ vite: '5.4.0' })", '[]']],
      "Aniq versiyani regex bilan tekshiring."),
    S('Lifecycle skriptlar', "`riskyScripts(pkg)` paketdagi o'rnatishda avtomatik ishlaydigan skriptlarni shu tartibda qaytarsin: preinstall, install, postinstall, prepare. scripts bo'lmasa — bo'sh massiv.",
      R`function riskyScripts(pkg) {
  return Object.keys(pkg.scripts);
}`,
      R`function riskyScripts(pkg) {
  const s = pkg.scripts || {};
  return ['preinstall', 'install', 'postinstall', 'prepare'].filter((k) => k in s);
}`,
      [["riskyScripts({ scripts: { build: 'vite build', postinstall: 'node x.js', preinstall: 'curl evil.uz' } })", "['preinstall', 'postinstall']"], ["riskyScripts({ name: 'a' })", '[]']],
      "Tartibni ro'yxat belgilaydi, obyekt emas."),
    S('Xatoni mijozga berish', "`toClientError(err, isProd)`: status — `err.status` butun son bo'lsa o'sha, aks holda 500. Production da `{ status, message }`, 500 va undan yuqorida message `'Server xatosi'`, stack yo'q. Dev da `{ status, message: err.message, stack: err.stack }`.",
      R`function toClientError(err, isProd) {
  return { status: err.status || 500, message: err.message, stack: err.stack };
}`,
      R`function toClientError(err, isProd) {
  const status = Number.isInteger(err.status) ? err.status : 500;
  if (!isProd) return { status, message: err.message, stack: err.stack };
  return { status, message: status >= 500 ? 'Server xatosi' : err.message };
}`,
      [["toClientError({ message: 'SELECT * FROM users failed', stack: 'at db' }, true)", "({ status: 500, message: 'Server xatosi' })"], ["toClientError({ status: 404, message: 'Topilmadi', stack: 's' }, true)", "({ status: 404, message: 'Topilmadi' })"], ["toClientError({ message: 'x', stack: 's' }, false)", "({ status: 500, message: 'x', stack: 's' })"]],
      "Production da ichki tafsilotlar ko'rinmasin."),
  ],
});
