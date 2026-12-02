// Web security labs, lessons 1-4. Plain JavaScript labs checked by lab-check.cjs (solution passes, starter fails).
// S(title, task, starter, solution, [[call, expect]], hint). Code is written with String.raw so backslashes stay as typed.
const R = String.raw;

const ESC = R`function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}`;

module.exports = ({ S }) => ({
  1: [
    S('Origin ni ajratish', "`getOrigin(url)` manzilning origin ini qaytarsin: scheme, host va port (standart port yozilmaydi, host kichik harfda).",
      R`function getOrigin(url) {
  return new URL(url).hostname;
}`,
      R`function getOrigin(url) {
  return new URL(url).origin;
}`,
      [["getOrigin('https://Shop.UZ:443/cart?id=1')", "'https://shop.uz'"], ["getOrigin('http://localhost:5173/x')", "'http://localhost:5173'"]],
      "URL obyektida origin xususiyati bor."),
    S('Bir xil origin', "`sameOrigin(a, b)` ikki manzil bir xil origin bo'lsa true qaytarsin. Hozirgi kod faqat host ni solishtiryapti.",
      R`function sameOrigin(a, b) {
  return new URL(a).hostname === new URL(b).hostname;
}`,
      R`function sameOrigin(a, b) {
  return new URL(a).origin === new URL(b).origin;
}`,
      [["sameOrigin('https://shop.uz/a', 'https://shop.uz:443/b')", 'true'], ["sameOrigin('https://shop.uz', 'http://shop.uz')", 'false'], ["sameOrigin('https://shop.uz', 'https://api.shop.uz')", 'false'], ["sameOrigin('http://a.uz:80/', 'http://a.uz')", 'true']],
      "Scheme va port ham hisobga olinsin."),
    S('Bir xil sayt', "`sameSite(a, b)`: scheme bir xil va registrable domain (ro'yxatdan o'tadigan domen) bir xil bo'lsa true. Registrable domain — host ning oxirgi 2 qismi, lekin oxirgi 2 qism `MULTI` ro'yxatida bo'lsa, oxirgi 3 qism.",
      R`const MULTI = ['com.uz', 'co.uk', 'github.io'];
function sameSite(a, b) {
  return new URL(a).origin === new URL(b).origin;
}`,
      R`const MULTI = ['com.uz', 'co.uk', 'github.io'];
function site(url) {
  const u = new URL(url);
  const parts = u.hostname.split('.');
  const n = MULTI.includes(parts.slice(-2).join('.')) ? 3 : 2;
  return u.protocol + '//' + parts.slice(-n).join('.');
}
function sameSite(a, b) {
  return site(a) === site(b);
}`,
      [["sameSite('https://a.shop.uz', 'https://b.shop.uz')", 'true'], ["sameSite('https://shop.uz', 'http://shop.uz')", 'false'], ["sameSite('https://ali.github.io', 'https://vali.github.io')", 'false'], ["sameSite('https://x.shop.com.uz', 'https://shop.com.uz')", 'true']],
      "Subdomenlar bir xil sayt, lekin github.io dagi har bir foydalanuvchi alohida sayt."),
    S("Xabarni faqat ishonchli oynadan qabul qilish", "`makeListener(allowed, onData)` message hodisasi uchun funksiya qaytaradi. Faqat `event.origin` aynan `allowed` ga teng bo'lsa `onData(event.data)` chaqirilsin va true qaytsin, aks holda false.",
      R`function makeListener(allowed, onData) {
  return (event) => {
    onData(event.data);
    return true;
  };
}`,
      R`function makeListener(allowed, onData) {
  return (event) => {
    if (event.origin !== allowed) return false;
    onData(event.data);
    return true;
  };
}`,
      [["(() => { let got = null; const h = makeListener('https://pay.uz', (d) => { got = d; }); h({ origin: 'https://evil.uz', data: 1 }); return got; })()", 'null'],
        ["(() => { let got = null; const h = makeListener('https://pay.uz', (d) => { got = d; }); h({ origin: 'https://pay.uz', data: 5 }); return got; })()", '5'],
        ["makeListener('https://pay.uz', () => {})({ origin: 'https://pay.uz.evil.io', data: 1 })", 'false']],
      "Qat'iy tenglik ishlating, startsWith yoki includes emas."),
    S("postMessage ni aniq manzilga yuborish", "`sendSecure(win, data, url)` xabarni `'*'` ga emas, `url` ning origin iga yuborsin.",
      R`function sendSecure(win, data, url) {
  win.postMessage(data, '*');
}`,
      R`function sendSecure(win, data, url) {
  win.postMessage(data, new URL(url).origin);
}`,
      [["(() => { const calls = []; sendSecure({ postMessage: (d, o) => calls.push([d, o]) }, { a: 1 }, 'https://pay.uz/checkout?x=1'); return calls; })()", "[[{ a: 1 }, 'https://pay.uz']]"],
        ["(() => { let o; sendSecure({ postMessage: (d, t) => { o = t; } }, 1, 'http://localhost:3000/frame'); return o; })()", "'http://localhost:3000'"]],
      "targetOrigin — origin, to'liq URL emas."),
    S("Javobni o'qish mumkinmi?", "`canReadResponse(pageUrl, resUrl, acao)`: sahifa javobni o'qiy oladimi? Bir xil origin — ha. Aks holda `acao` (Access-Control-Allow-Origin qiymati) `'*'` yoki sahifa origin iga teng bo'lsa — ha.",
      R`function canReadResponse(pageUrl, resUrl, acao) {
  return new URL(pageUrl).origin === new URL(resUrl).origin;
}`,
      R`function canReadResponse(pageUrl, resUrl, acao) {
  const page = new URL(pageUrl).origin;
  if (page === new URL(resUrl).origin) return true;
  return acao === '*' || acao === page;
}`,
      [["canReadResponse('https://app.uz/a', 'https://app.uz/api')", 'true'], ["canReadResponse('https://app.uz', 'https://api.uz/x', 'https://app.uz')", 'true'], ["canReadResponse('https://app.uz', 'https://api.uz/x', 'https://other.uz')", 'false'], ["canReadResponse('https://app.uz', 'https://api.uz/x')", 'false'], ["canReadResponse('https://app.uz', 'https://api.uz/x', '*')", 'true']],
      "Avval origin, keyin CORS sarlavhasi."),
    S('Xavfsiz kontekst', "`isSecureUrl(url)`: brauzer sahifani secure context (xavfsiz muhit) deb hisoblaydimi? HTTPS — ha. HTTP faqat `localhost`, `127.0.0.1` yoki `.localhost` bilan tugaydigan host da — ha.",
      R`function isSecureUrl(url) {
  return url.startsWith('https');
}`,
      R`function isSecureUrl(url) {
  const u = new URL(url);
  if (u.protocol === 'https:') return true;
  if (u.protocol !== 'http:') return false;
  return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname.endsWith('.localhost');
}`,
      [["isSecureUrl('http://localhost:3000')", 'true'], ["isSecureUrl('http://shop.uz')", 'false'], ["isSecureUrl('https://shop.uz')", 'true'], ["isSecureUrl('http://127.0.0.1:8080')", 'true'], ["isSecureUrl('http://app.localhost')", 'true']],
      "localhost istisno, chunki trafik kompyuterdan chiqmaydi."),
    S('Mixed content', "`mixedContent(pageUrl, resources)` HTTPS sahifada xavfsiz bo'lmagan (http: yoki ws:) resurslar ro'yxatini qaytarsin. HTTP sahifa uchun bo'sh massiv. `//cdn.uz/a.png` kabi manzillar sahifa protokolini oladi.",
      R`function mixedContent(pageUrl, resources) {
  return resources.filter((r) => r.startsWith('http:'));
}`,
      R`function mixedContent(pageUrl, resources) {
  if (new URL(pageUrl).protocol !== 'https:') return [];
  return resources.filter((r) => ['http:', 'ws:'].includes(new URL(r, pageUrl).protocol));
}`,
      [["mixedContent('https://shop.uz', ['http://cdn.uz/a.js', 'https://cdn.uz/b.css', '//cdn.uz/c.png'])", "['http://cdn.uz/a.js']"], ["mixedContent('http://shop.uz', ['http://cdn.uz/a.js'])", '[]'], ["mixedContent('https://shop.uz', ['ws://chat.uz', 'wss://chat.uz'])", "['ws://chat.uz']"]],
      "Nisbiy manzilni new URL(r, pageUrl) bilan to'liq qiling."),
    S("Tashqi link uchun rel", "`linkRel(href, pageUrl)`: link boshqa origin ga olib borsa `'noopener noreferrer'`, o'z origin ingizga (nisbiy yo'l ham) olib borsa bo'sh satr qaytarsin.",
      R`function linkRel(href, pageUrl) {
  return href.startsWith('http') ? 'noopener noreferrer' : '';
}`,
      R`function linkRel(href, pageUrl) {
  return new URL(href, pageUrl).origin === new URL(pageUrl).origin ? '' : 'noopener noreferrer';
}`,
      [["linkRel('https://github.com', 'https://shop.uz/a')", "'noopener noreferrer'"], ["linkRel('https://shop.uz/about', 'https://shop.uz/a')", "''"], ["linkRel('/about', 'https://shop.uz/a')", "''"], ["linkRel('//evil.uz/x', 'https://shop.uz/a')", "'noopener noreferrer'"]],
      "Origin ni solishtiring, satr boshini emas."),
    S("Nechta origin?", "`countOrigins(urls)` ro'yxatdagi turli origin lar sonini qaytarsin.",
      R`function countOrigins(urls) {
  return new Set(urls.map((u) => new URL(u).hostname)).size;
}`,
      R`function countOrigins(urls) {
  return new Set(urls.map((u) => new URL(u).origin)).size;
}`,
      [["countOrigins(['https://a.uz/1', 'https://a.uz:443/2', 'http://a.uz/3', 'https://a.uz:8443/'])", '3'], ["countOrigins(['https://a.uz', 'https://b.uz'])", '2']],
      "443 — standart port."),
  ],

  2: [
    S("Oddiy so'rovmi?", "`isSimpleRequest(method, headers)`: preflight siz yuboriladigan so'rov bo'lsa true. Metod GET, HEAD yoki POST; sarlavhalar faqat accept, accept-language, content-language va content-type (qiymati `text/plain`, `multipart/form-data` yoki `application/x-www-form-urlencoded`, `;` dan keyingi parametrlar hisobga olinmaydi). Sarlavha nomlari katta-kichik harfga bog'liq emas.",
      R`function isSimpleRequest(method, headers) {
  return ['GET', 'HEAD', 'POST'].includes(method.toUpperCase());
}`,
      R`const SAFE_TYPES = ['text/plain', 'multipart/form-data', 'application/x-www-form-urlencoded'];
function isSimpleRequest(method, headers) {
  if (!['GET', 'HEAD', 'POST'].includes(method.toUpperCase())) return false;
  return Object.entries(headers).every(([k, v]) => {
    const name = k.toLowerCase();
    if (['accept', 'accept-language', 'content-language'].includes(name)) return true;
    if (name === 'content-type') return SAFE_TYPES.includes(String(v).split(';')[0].trim().toLowerCase());
    return false;
  });
}`,
      [["isSimpleRequest('GET', {})", 'true'], ["isSimpleRequest('post', { 'Content-Type': 'application/json' })", 'false'], ["isSimpleRequest('POST', { 'Content-Type': 'text/plain; charset=utf-8' })", 'true'], ["isSimpleRequest('PUT', {})", 'false'], ["isSimpleRequest('GET', { Authorization: 'Bearer x' })", 'false']],
      "Har bir sarlavhani tekshiring."),
    S('Allowlist bilan CORS', "`corsHeaders(origin, allowlist)`: origin ro'yxatda bo'lsa `{ 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }`, aks holda faqat `{ Vary: 'Origin' }` qaytarsin.",
      R`function corsHeaders(origin, allowlist) {
  return { 'Access-Control-Allow-Origin': '*' };
}`,
      R`function corsHeaders(origin, allowlist) {
  if (allowlist.includes(origin)) return { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  return { Vary: 'Origin' };
}`,
      [["corsHeaders('https://app.uz', ['https://app.uz'])", "({ 'Access-Control-Allow-Origin': 'https://app.uz', Vary: 'Origin' })"], ["corsHeaders('https://evil.uz', ['https://app.uz'])", "({ Vary: 'Origin' })"]],
      "Vary: Origin har doim qo'shiladi, shunda kesh origin bo'yicha ajraladi."),
    S('Credentials bilan CORS', "`credCors(origin, allowlist)`: cookie bilan ishlaydigan API uchun. Ruxsat etilgan origin ga aniq origin, `'Access-Control-Allow-Credentials': 'true'` va `Vary: 'Origin'`; boshqasiga faqat `Vary: 'Origin'`.",
      R`function credCors(origin, allowlist) {
  return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Credentials': 'true' };
}`,
      R`function credCors(origin, allowlist) {
  if (!allowlist.includes(origin)) return { Vary: 'Origin' };
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' };
}`,
      [["credCors('https://app.uz', ['https://app.uz'])", "({ 'Access-Control-Allow-Origin': 'https://app.uz', 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' })"], ["credCors('https://evil.uz', ['https://app.uz'])", "({ Vary: 'Origin' })"]],
      "* va credentials birga ishlamaydi."),
    S('Preflight javobi', "`preflight(req, cfg)`: `req = { origin, method, headers: [...] }`, `cfg = { origins, methods, headers, maxAge }`. Origin, metod va har bir so'ralgan sarlavha (katta-kichik harfsiz) ruxsat etilgan bo'lsa javob sarlavhalarini qaytaring: Allow-Origin, Allow-Methods (`, ` bilan), Allow-Headers (`, ` bilan), Max-Age (satr), Vary. Aks holda null.",
      R`function preflight(req, cfg) {
  return {
    'Access-Control-Allow-Origin': req.origin,
    'Access-Control-Allow-Methods': cfg.methods.join(', '),
    'Access-Control-Allow-Headers': cfg.headers.join(', '),
    'Access-Control-Max-Age': String(cfg.maxAge),
    Vary: 'Origin',
  };
}`,
      R`function preflight(req, cfg) {
  const allowedHeaders = cfg.headers.map((h) => h.toLowerCase());
  if (!cfg.origins.includes(req.origin)) return null;
  if (!cfg.methods.includes(req.method.toUpperCase())) return null;
  if (!req.headers.every((h) => allowedHeaders.includes(h.toLowerCase()))) return null;
  return {
    'Access-Control-Allow-Origin': req.origin,
    'Access-Control-Allow-Methods': cfg.methods.join(', '),
    'Access-Control-Allow-Headers': cfg.headers.join(', '),
    'Access-Control-Max-Age': String(cfg.maxAge),
    Vary: 'Origin',
  };
}`,
      [["preflight({ origin: 'https://app.uz', method: 'DELETE', headers: ['Authorization'] }, { origins: ['https://app.uz'], methods: ['GET', 'DELETE'], headers: ['authorization'], maxAge: 600 })", "({ 'Access-Control-Allow-Origin': 'https://app.uz', 'Access-Control-Allow-Methods': 'GET, DELETE', 'Access-Control-Allow-Headers': 'authorization', 'Access-Control-Max-Age': '600', Vary: 'Origin' })"],
        ["preflight({ origin: 'https://app.uz', method: 'PUT', headers: [] }, { origins: ['https://app.uz'], methods: ['GET'], headers: [], maxAge: 60 })", 'null'],
        ["preflight({ origin: 'https://app.uz', method: 'GET', headers: ['X-Debug'] }, { origins: ['https://app.uz'], methods: ['GET'], headers: ['content-type'], maxAge: 60 })", 'null'],
        ["preflight({ origin: 'https://evil.uz', method: 'GET', headers: [] }, { origins: ['https://app.uz'], methods: ['GET'], headers: [], maxAge: 60 })", 'null']],
      "Uchta tekshiruv: origin, metod, sarlavhalar."),
    S('Brauzer kabi tekshirish', "`browserAllows(res, pageOrigin, withCredentials)`: `res` — kichik harfli javob sarlavhalari. Credentials siz: Allow-Origin `'*'` yoki sahifa origin i bo'lsa true. Credentials bilan: Allow-Origin aynan sahifa origin i va `access-control-allow-credentials` `'true'` bo'lishi shart.",
      R`function browserAllows(res, pageOrigin, withCredentials) {
  return !!res['access-control-allow-origin'];
}`,
      R`function browserAllows(res, pageOrigin, withCredentials) {
  const acao = res['access-control-allow-origin'];
  if (!acao) return false;
  if (withCredentials) return acao === pageOrigin && res['access-control-allow-credentials'] === 'true';
  return acao === '*' || acao === pageOrigin;
}`,
      [["browserAllows({ 'access-control-allow-origin': '*' }, 'https://app.uz', false)", 'true'], ["browserAllows({ 'access-control-allow-origin': '*', 'access-control-allow-credentials': 'true' }, 'https://app.uz', true)", 'false'], ["browserAllows({ 'access-control-allow-origin': 'https://app.uz', 'access-control-allow-credentials': 'true' }, 'https://app.uz', true)", 'true'], ["browserAllows({ 'access-control-allow-origin': 'https://other.uz' }, 'https://app.uz', false)", 'false'], ["browserAllows({ 'access-control-allow-origin': 'https://app.uz' }, 'https://app.uz', true)", 'false']],
      "Credentials bo'lsa qoidalar qattiqroq."),
    S('Wildcard subdomen', "`originMatches(origin, pattern)`: pattern aniq origin yoki `https://*.shop.uz` ko'rinishida. Wildcard da scheme bir xil va host `.shop.uz` bilan tugashi kerak. `evilshop.uz` va `shop.uz.evil.io` o'tmasin.",
      R`function originMatches(origin, pattern) {
  return origin.includes(pattern.replace('*.', ''));
}`,
      R`function originMatches(origin, pattern) {
  if (!pattern.includes('*.')) return origin === pattern;
  const u = new URL(origin);
  const [scheme, base] = pattern.split('//*.');
  return u.protocol === scheme && u.hostname.endsWith('.' + base);
}`,
      [["originMatches('https://api.shop.uz', 'https://*.shop.uz')", 'true'], ["originMatches('https://evilshop.uz', 'https://*.shop.uz')", 'false'], ["originMatches('https://shop.uz.evil.io', 'https://*.shop.uz')", 'false'], ["originMatches('http://api.shop.uz', 'https://*.shop.uz')", 'false'], ["originMatches('https://shop.uz', 'https://shop.uz')", 'true']],
      "Host ni URL bilan ajrating va nuqta bilan birga tekshiring."),
    S('Regex dagi teshik', "`isTrustedOrigin(origin)` faqat `https://shop.uz` va uning subdomenlariga ruxsat berishi kerak edi, lekin regex begona manzillarni ham o'tkazyapti.",
      R`function isTrustedOrigin(origin) {
  return /https:\/\/(.+\.)?shop\.uz/.test(origin);
}`,
      R`function isTrustedOrigin(origin) {
  return /^https:\/\/([a-z0-9-]+\.)*shop\.uz$/.test(origin);
}`,
      [["isTrustedOrigin('https://shop.uz')", 'true'], ["isTrustedOrigin('https://m.shop.uz')", 'true'], ["isTrustedOrigin('https://shop.uz.evil.io')", 'false'], ["isTrustedOrigin('https://evil.io/?https://shop.uz')", 'false'], ["isTrustedOrigin('https://evil.io.shop.uz.x')", 'false']],
      "Regex ning boshi va oxirini mahkamlang (^ va $)."),
    S("So'ralgan sarlavhalar", "`headersAllowed(requested, allowed)`: `requested` — `Access-Control-Request-Headers` qiymati (masalan `'content-type, authorization'`), bo'sh bo'lishi mumkin. Har bir sarlavha (bo'sh joysiz, katta-kichik harfsiz) `allowed` ichida bo'lsa true.",
      R`function headersAllowed(requested, allowed) {
  return requested.split(',').every((h) => allowed.includes(h));
}`,
      R`function headersAllowed(requested, allowed) {
  const ok = allowed.map((h) => h.toLowerCase());
  return requested.split(',').map((h) => h.trim().toLowerCase()).filter(Boolean).every((h) => ok.includes(h));
}`,
      [["headersAllowed('content-type, authorization', ['Content-Type', 'Authorization'])", 'true'], ["headersAllowed('X-Debug', ['content-type'])", 'false'], ["headersAllowed('', ['content-type'])", 'true']],
      "trim, toLowerCase va bo'sh qismlarni tashlash."),
    S('null va yozuv farqlari', "`isAllowedOrigin(origin, list)`: ro'yxatdagi qiymatlar `https://App.uz/` kabi yozilgan bo'lishi mumkin — ikkala tomonni origin ga keltirib solishtiring. `'null'`, bo'sh yoki noto'g'ri qiymat doim false.",
      R`function isAllowedOrigin(origin, list) {
  return list.includes(origin);
}`,
      R`function norm(v) {
  try { return new URL(v).origin; } catch (e) { return null; }
}
function isAllowedOrigin(origin, list) {
  if (!origin || origin === 'null') return false;
  const o = norm(origin);
  return o !== null && o !== 'null' && list.map(norm).includes(o);
}`,
      [["isAllowedOrigin('https://app.uz', ['https://App.uz/'])", 'true'], ["isAllowedOrigin('null', ['null'])", 'false'], ["isAllowedOrigin('https://evil.uz', ['https://app.uz'])", 'false'], ["isAllowedOrigin(undefined, ['https://app.uz'])", 'false']],
      "new URL(x).origin normallashtiradi."),
    S("O'qiladigan sarlavhalar", "`readableHeaders(res, expose)`: boshqa origin javobida JS qaysi sarlavhalarni o'qiy oladi? Safelisted: cache-control, content-language, content-length, content-type, expires, last-modified, pragma. Qo'shimcha — `expose` (Access-Control-Expose-Headers, vergul bilan). `'*'` — hammasi, lekin set-cookie hech qachon. Natija: kichik harfli nomlar, alifbo tartibida.",
      R`function readableHeaders(res, expose) {
  return Object.keys(res).map((k) => k.toLowerCase()).sort();
}`,
      R`const SAFE = ['cache-control', 'content-language', 'content-length', 'content-type', 'expires', 'last-modified', 'pragma'];
function readableHeaders(res, expose) {
  const extra = expose.split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  return Object.keys(res).map((k) => k.toLowerCase())
    .filter((k) => k !== 'set-cookie' && (SAFE.includes(k) || extra.includes('*') || extra.includes(k)))
    .sort();
}`,
      [["readableHeaders({ 'Content-Type': 'a', 'X-Total-Count': '5', 'Set-Cookie': 'x' }, '')", "['content-type']"], ["readableHeaders({ 'Content-Type': 'a', 'X-Total-Count': '5' }, 'X-Total-Count')", "['content-type', 'x-total-count']"], ["readableHeaders({ 'X-A': '1', 'Set-Cookie': 'x', 'ETag': 'e' }, '*')", "['etag', 'x-a']"]],
      "set-cookie ni alohida chiqarib tashlang."),
  ],

  3: [
    S('escapeHtml', "`escapeHtml(s)` HTML uchun xavfli beshta belgini kodlasin: & < > \" '. Qiymat satr bo'lmasa ham ishlasin.",
      R`function escapeHtml(s) {
  return s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}`,
      ESC,
      [[R`escapeHtml('<img src=x onerror="alert(1)">')`, R`'&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'`], [R`escapeHtml("Tom & Jerry's")`, R`'Tom &amp; Jerry&#39;s'`], [R`escapeHtml('&lt;')`, R`'&amp;lt;'`], ['escapeHtml(5)', "'5'"]],
      "& birinchi almashtiriladi."),
    S('Sink larni topish', "`findSinks(code)` kod matnida ishlatilgan xavfli sink larni shu tartibda qaytarsin: innerHTML, outerHTML, insertAdjacentHTML, document.write, eval, new Function. `eval` faqat alohida so'z bo'lib, ortidan `(` kelsa hisoblanadi.",
      R`function findSinks(code) {
  return code.includes('innerHTML') ? ['innerHTML'] : [];
}`,
      R`const SINKS = [
  ['innerHTML', /\.innerHTML\b/],
  ['outerHTML', /\.outerHTML\b/],
  ['insertAdjacentHTML', /\.insertAdjacentHTML\s*\(/],
  ['document.write', /\bdocument\.write(ln)?\s*\(/],
  ['eval', /(^|[^\w.])eval\s*\(/],
  ['new Function', /\bnew\s+Function\s*\(/],
];
function findSinks(code) {
  return SINKS.filter(([, re]) => re.test(code)).map(([name]) => name);
}`,
      [["findSinks('el.innerHTML = x; eval(code)')", "['innerHTML', 'eval']"], ["findSinks('el.textContent = x')", '[]'], [R`findSinks("document.write(a); new Function('return 1')")`, "['document.write', 'new Function']"], ["findSinks('const evaluation = retrieval(x)')", '[]']],
      "Har bir sink uchun regex yozing."),
    S('Izohni xavfsiz chizish', "`renderComment(c)` `<li><b>ISM</b>: MATN</li>` qaytaradi. Ism va matn foydalanuvchidan keladi — ikkalasini ham kodlang (escapeHtml tayyor).",
      ESC + R`
function renderComment(c) {
  return '<li><b>' + c.name + '</b>: ' + c.text + '</li>';
}`,
      ESC + R`
function renderComment(c) {
  return '<li><b>' + escapeHtml(c.name) + '</b>: ' + escapeHtml(c.text) + '</li>';
}`,
      [["renderComment({ name: 'Ali', text: '<img src=x onerror=alert(1)>' })", "'<li><b>Ali</b>: &lt;img src=x onerror=alert(1)&gt;</li>'"], ["renderComment({ name: '<i>V</i>', text: 'ok' })", "'<li><b>&lt;i&gt;V&lt;/i&gt;</b>: ok</li>'"]],
      "Har bir foydalanuvchi qiymati kodlansin."),
    S('Reflected XSS', "`messageFromUrl(url)` qidiruv sahifasi uchun `Natija: <i>SO'Z</i>` qaytaradi. So'z `?q=` parametrida (URL kodlangan holda) keladi. Uni to'g'ri o'qing va kodlang; q bo'lmasa bo'sh satr.",
      ESC + R`
function messageFromUrl(url) {
  const q = url.split('q=')[1] || '';
  return 'Natija: <i>' + q + '</i>';
}`,
      ESC + R`
function messageFromUrl(url) {
  const q = new URL(url).searchParams.get('q') || '';
  return 'Natija: <i>' + escapeHtml(q) + '</i>';
}`,
      [["messageFromUrl('https://s.uz/search?q=%3Cscript%3E')", "'Natija: <i>&lt;script&gt;</i>'"], ["messageFromUrl('https://s.uz/search?q=kitob&page=2')", "'Natija: <i>kitob</i>'"], ["messageFromUrl('https://s.uz/search')", "'Natija: <i></i>'"]],
      "URLSearchParams qiymatni dekodlab beradi."),
    S('DOM XSS: hash dan salom', "`greetingFromHash(hash)` `#Ali%20Valiyev` dan `Salom, Ali Valiyev` HTML satrini yasaydi. Ismni dekodlang va kodlang. Hash bo'sh yoki dekodlab bo'lmasa — `Salom, mehmon`.",
      R`function greetingFromHash(hash) {
  return 'Salom, ' + decodeURIComponent(hash.slice(1));
}`,
      ESC + R`
function greetingFromHash(hash) {
  let name = '';
  try { name = decodeURIComponent(hash.replace(/^#/, '')); } catch (e) { name = ''; }
  return 'Salom, ' + (name ? escapeHtml(name) : 'mehmon');
}`,
      [["greetingFromHash('#%3Cimg%20src%3Dx%3E')", "'Salom, &lt;img src=x&gt;'"], ["greetingFromHash('#Ali%20Valiyev')", "'Salom, Ali Valiyev'"], ["greetingFromHash('#%E0%A4%A')", "'Salom, mehmon'"], ["greetingFromHash('')", "'Salom, mehmon'"]],
      "decodeURIComponent noto'g'ri % da xato tashlaydi."),
    S('Xavfsiz URL', "`isSafeUrl(href)` faqat http:, https:, mailto: va nisbiy manzillarga true qaytarsin. Bosh dagi bo'sh joy, katta harf, tab bilan yashirilgan `javascript:` ham ushlansin.",
      R`function isSafeUrl(href) {
  return !href.startsWith('javascript:');
}`,
      R`function isSafeUrl(href) {
  try {
    return ['http:', 'https:', 'mailto:'].includes(new URL(href, 'https://site.uz').protocol);
  } catch (e) {
    return false;
  }
}`,
      [["isSafeUrl(' javascript:alert(1)')", 'false'], ["isSafeUrl('JaVaScRiPt:alert(1)')", 'false'], ["isSafeUrl('java\\tscript:alert(1)')", 'false'], ["isSafeUrl('data:text/html,<script>alert(1)</script>')", 'false'], ["isSafeUrl('/profile')", 'true'], ["isSafeUrl('https://site.uz')", 'true'], ["isSafeUrl('mailto:a@b.uz')", 'true']],
      "new URL(href, base).protocol brauzer kabi tahlil qiladi."),
    S('Atribut konteksti', "`imgTag(src, alt)` `<img src=\"SRC\" alt=\"ALT\">` qaytaradi. Ikkala qiymat atribut uchun kodlansin; src xavfsiz bo'lmasa (http/https/nisbiy emas) bo'sh qolsin.",
      R`function imgTag(src, alt) {
  return '<img src="' + src + '" alt="' + alt + '">';
}`,
      ESC + R`
function imgTag(src, alt) {
  let ok = false;
  try { ok = ['http:', 'https:'].includes(new URL(src, 'https://site.uz').protocol); } catch (e) { ok = false; }
  return '<img src="' + (ok ? escapeHtml(src) : '') + '" alt="' + escapeHtml(alt) + '">';
}`,
      [[R`imgTag('/a.png', 'Ali "Vali"')`, R`'<img src="/a.png" alt="Ali &quot;Vali&quot;">'`], [R`imgTag('javascript:alert(1)', 'x')`, R`'<img src="" alt="x">'`], [R`imgTag('/a.png', '" onerror="alert(1)')`, R`'<img src="/a.png" alt="&quot; onerror=&quot;alert(1)">'`]],
      "Qo'shtirnoq kodlanmasa, atribut yopilib qoladi."),
    S("Script ichidagi JSON", "`jsonForScript(obj)` obyektni `<script>` ichiga qo'yish uchun JSON qiladi. `</script>` sahifani buzmasligi uchun `<` ni `\\u003c` ga, U+2028 va U+2029 ni ham escape qiling. Natija baribir to'g'ri JSON bo'lsin.",
      R`function jsonForScript(obj) {
  return JSON.stringify(obj);
}`,
      R`function jsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}`,
      [["jsonForScript({ t: '</script><script>alert(1)' }).includes('<')", 'false'], ["JSON.parse(jsonForScript({ t: '<b>' })).t", "'<b>'"], ["jsonForScript({ a: 1 })", R`'{"a":1}'`]],
      "JSON ichida \\u003c ham < degani."),
    S('html shablon tegi', "`html` — tagged template (tegli shablon): html`<p>${name}</p>` dagi har bir `${...}` qiymat avtomatik kodlansin, shablonning o'z matni o'zgarmasin.",
      R`function html(strings, ...values) {
  return strings.reduce((out, s, i) => out + s + (i < values.length ? values[i] : ''), '');
}`,
      ESC + R`
function html(strings, ...values) {
  return strings.reduce((out, s, i) => out + s + (i < values.length ? escapeHtml(values[i]) : ''), '');
}`,
      [["html`<p>${'<b>'}</p>`", "'<p>&lt;b&gt;</p>'"], [R`html` + '`<a title="${\'"x"\'}">${5}</a>`', R`'<a title="&quot;x&quot;">5</a>'`]],
      "strings — shablon matni, values — qo'yilgan qiymatlar."),
    S("eval o'rniga JSON.parse", "`parseConfig(text)` sozlama matnini obyektga aylantiradi, lekin hozir eval ishlatadi va har qanday kodni bajaradi. Faqat JSON qabul qilsin, noto'g'ri matnda null qaytarsin.",
      R`function parseConfig(text) {
  return eval('(' + text + ')');
}`,
      R`function parseConfig(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}`,
      [[R`parseConfig('{"theme":"dark"}')`, "({ theme: 'dark' })"], ["(() => { parseConfig('(globalThis.pwned = 1, {})'); return typeof globalThis.pwned; })()", "'undefined'"], ["parseConfig('not json')", 'null']],
      "JSON.parse kod bajarmaydi."),
  ],

  4: [
    S('Minimal sanitizer', "`sanitizeBasic(html)` faqat atributsiz `<b>`, `<i>`, `<em>`, `<strong>` (ochuvchi va yopuvchi) teglarni qoldirsin, qolgan hamma narsa kodlangan matn bo'lsin.",
      R`function sanitizeBasic(html) {
  return html;
}`,
      ESC + R`
function sanitizeBasic(html) {
  return escapeHtml(html).replace(/&lt;(\/?)(b|i|em|strong)&gt;/g, '<$1$2>');
}`,
      [["sanitizeBasic('<b>ok</b><img src=x onerror=alert(1)>')", "'<b>ok</b>&lt;img src=x onerror=alert(1)&gt;'"], [R`sanitizeBasic('<b onclick="x()">a</b>')`, R`'&lt;b onclick=&quot;x()&quot;&gt;a</b>'`], ["sanitizeBasic('<i>x</i> & y')", "'<i>x</i> &amp; y'"]],
      "Avval hammasini kodlang, keyin ruxsat etilganlarini qaytaring (allowlist)."),
    S('Linkify', "`linkify(text)` matnni kodlaydi va undagi `http(s)://...` manzillarni `<a href=\"URL\" rel=\"noopener noreferrer\" target=\"_blank\">URL</a>` ga aylantiradi. Boshqa scheme lar link bo'lmaydi.",
      R`function linkify(text) {
  return text.replace(/https?:\/\/[^\s<]+/g, (u) => '<a href="' + u + '" rel="noopener noreferrer" target="_blank">' + u + '</a>');
}`,
      ESC + R`
function linkify(text) {
  return escapeHtml(text).replace(/https?:\/\/[^\s<]+/g, (u) => '<a href="' + u + '" rel="noopener noreferrer" target="_blank">' + u + '</a>');
}`,
      [["linkify('Sayt: https://shop.uz/a')", R`'Sayt: <a href="https://shop.uz/a" rel="noopener noreferrer" target="_blank">https://shop.uz/a</a>'`], ["linkify('<b>x</b>')", "'&lt;b&gt;x&lt;/b&gt;'"], ["linkify('javascript:alert(1)')", "'javascript:alert(1)'"]],
      "Kodlash link yasashdan oldin."),
    S('URL parametri', "`searchLink(q)` `/search?q=...` linkini yasaydi. So'z URL parametri sifatida kodlansin.",
      R`function searchLink(q) {
  return '/search?q=' + q;
}`,
      R`function searchLink(q) {
  return '/search?q=' + encodeURIComponent(q);
}`,
      [["searchLink('a&b=c')", "'/search?q=a%26b%3Dc'"], ["searchLink('olma nok')", "'/search?q=olma%20nok'"]],
      "URL kontekstida encodeURIComponent."),
    S('Kontekstga mos kodlash', "`encodeFor(value, context)`: `'html'` va `'attr'` — HTML kodlash; `'url'` — encodeURIComponent; `'js'` — JSON satr (`<` → `\\u003c`). Noma'lum kontekstda xato tashlansin.",
      ESC + R`
function encodeFor(value, context) {
  return escapeHtml(value);
}`,
      ESC + R`
function encodeFor(value, context) {
  if (context === 'html' || context === 'attr') return escapeHtml(value);
  if (context === 'url') return encodeURIComponent(value);
  if (context === 'js') return JSON.stringify(String(value)).replace(/</g, '\\u003c');
  throw new Error('Noma\'lum kontekst: ' + context);
}`,
      [["encodeFor('<b>', 'html')", "'&lt;b&gt;'"], ["encodeFor('a b&c', 'url')", "'a%20b%26c'"], ["encodeFor('</script>', 'js').includes('<')", 'false'], [R`JSON.parse(encodeFor('a"b', 'js'))`, R`'a"b'`], ["(() => { try { encodeFor('x', 'css'); return 'ok'; } catch (e) { return 'xato'; } })()", "'xato'"]],
      "Har bir kontekst uchun alohida usul."),
    S('Markdown-lite', "`mdFormat(text)`: `**x**` → `<b>x</b>`, `_x_` → `<i>x</i>`. Qolgan matn kodlansin, foydalanuvchi o'z HTML ini qo'sha olmasin.",
      R`function mdFormat(text) {
  return text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/_(.+?)_/g, '<i>$1</i>');
}`,
      ESC + R`
function mdFormat(text) {
  return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/_(.+?)_/g, '<i>$1</i>');
}`,
      [["mdFormat('**salom** <img src=x>')", "'<b>salom</b> &lt;img src=x&gt;'"], ["mdFormat('_a_ & **b**')", "'<i>a</i> &amp; <b>b</b>'"]],
      "Avval kodlang, keyin markdown ni teg qiling."),
    S('Atributlarni tozalash', "`cleanAttrs(attrs)` yangi obyekt qaytarsin: `on` bilan boshlanadigan (katta-kichik harfsiz) atributlar va xavfsiz bo'lmagan URL li `href`, `src`, `action` olib tashlansin.",
      R`function cleanAttrs(attrs) {
  const out = { ...attrs };
  delete out.onclick;
  return out;
}`,
      R`function safeUrl(v) {
  try { return ['http:', 'https:', 'mailto:'].includes(new URL(v, 'https://site.uz').protocol); } catch (e) { return false; }
}
function cleanAttrs(attrs) {
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (/^on/i.test(k)) continue;
    if (['href', 'src', 'action'].includes(k.toLowerCase()) && !safeUrl(v)) continue;
    out[k] = v;
  }
  return out;
}`,
      [["cleanAttrs({ href: 'javascript:alert(1)', title: 'x' })", "({ title: 'x' })"], ["cleanAttrs({ onMouseOver: 'x()', class: 'btn' })", "({ class: 'btn' })"], ["cleanAttrs({ src: '/a.png', onerror: 'x' })", "({ src: '/a.png' })"], ["cleanAttrs({ HREF: ' javascript:x', id: 'a' })", "({ id: 'a' })"]],
      "Allowlist protokollar va on* qora ro'yxati."),
    S("Ro'yxatni chizish", "`renderList(items)` `<ul><li>..</li></ul>` qaytaradi, har bir element kodlangan. Bo'sh massivda bo'sh satr.",
      R`function renderList(items) {
  return '<ul>' + items.map((t) => '<li>' + t + '</li>').join('') + '</ul>';
}`,
      ESC + R`
function renderList(items) {
  if (!items.length) return '';
  return '<ul>' + items.map((t) => '<li>' + escapeHtml(t) + '</li>').join('') + '</ul>';
}`,
      [["renderList(['olma', '<b>nok</b>'])", "'<ul><li>olma</li><li>&lt;b&gt;nok&lt;/b&gt;</li></ul>'"], ['renderList([])', "''"]],
      "Har bir li ichi kodlansin."),
    S('Qidiruvni belgilash', "`highlight(text, query)` matnni kodlaydi va undagi `query` mosliklarini (katta-kichik harfsiz, hammasini) `<mark>` ga o'raydi. Query maxsus regex belgilari bo'lishi mumkin. Bo'sh query — faqat kodlangan matn.",
      ESC + R`
function highlight(text, query) {
  return escapeHtml(text).replace(query, '<mark>' + query + '</mark>');
}`,
      ESC + R`
function highlight(text, query) {
  if (!query) return escapeHtml(text);
  const re = new RegExp('(' + query.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&') + ')', 'gi');
  return text.split(re).map((part, i) => (i % 2 ? '<mark>' + escapeHtml(part) + '</mark>' : escapeHtml(part))).join('');
}`,
      [["highlight('Olma va olcha', 'ol')", "'<mark>Ol</mark>ma va <mark>ol</mark>cha'"], ["highlight('<b>ol</b>', 'ol')", "'&lt;b&gt;<mark>ol</mark>&lt;/b&gt;'"], ["highlight('a+b', '+')", "'a<mark>+</mark>b'"], ["highlight('x<y', '<')", "'x<mark>&lt;</mark>y'"], ["highlight('salom', '')", "'salom'"]],
      "Asl matnda moslikni topib, har bir bo'lakni alohida kodlang."),
    S('Ochiq yo\'naltirishni yopish', "`safeRedirect(next)` login dan keyin qayerga qaytishni beradi. Faqat o'z saytingizdagi `/` bilan boshlanadigan yo'llar; `//evil.uz`, `/\\evil.uz`, to'liq tashqi URL — `/` qaytsin.",
      R`function safeRedirect(next) {
  return next.startsWith('/') ? next : '/';
}`,
      R`function safeRedirect(next) {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  try {
    return new URL(next, 'https://site.uz').origin === 'https://site.uz' ? next : '/';
  } catch (e) {
    return '/';
  }
}`,
      [["safeRedirect('/orders?id=5')", "'/orders?id=5'"], ["safeRedirect('//evil.uz')", "'/'"], ["safeRedirect('/\\\\evil.uz')", "'/'"], ["safeRedirect('https://evil.uz')", "'/'"], ['safeRedirect(undefined)', "'/'"]],
      "Brauzer /\\ ni ham // deb tushunadi."),
    S('Rasm manbasi', "`isAllowedImageSrc(src)`: https: rasm, nisbiy yo'l va `data:image/png`, `jpeg`, `gif`, `webp` — ruxsat. `http:`, `data:image/svg+xml` (ichida skript bo'lishi mumkin) va boshqa scheme lar — yo'q.",
      R`function isAllowedImageSrc(src) {
  return src.startsWith('data:image') || src.startsWith('http');
}`,
      R`function isAllowedImageSrc(src) {
  if (/^data:/i.test(src.trim())) return /^data:image\/(png|jpeg|gif|webp)[;,]/i.test(src.trim());
  try {
    return new URL(src, 'https://site.uz').protocol === 'https:';
  } catch (e) {
    return false;
  }
}`,
      [["isAllowedImageSrc('data:image/svg+xml;base64,PHN2Zz4=')", 'false'], ["isAllowedImageSrc('http://cdn.uz/a.png')", 'false'], ["isAllowedImageSrc('https://cdn.uz/a.png')", 'true'], ["isAllowedImageSrc('data:image/png;base64,iVBOR')", 'true'], ["isAllowedImageSrc('/img/a.png')", 'true'], ["isAllowedImageSrc('javascript:alert(1)')", 'false']],
      "Nisbiy yo'l sahifa protokolini (https) oladi."),
  ],
});
