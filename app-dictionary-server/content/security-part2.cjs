// Web security, lessons 5-8 (CSRF, clickjacking and CSP, cookie and token security, OWASP Top 10 and dependencies).
module.exports = ({ lesson, ch, fill, order }) => {
  /* 5 */
  lesson({
    title: 'CSRF',
    intro: "Cross-site request forgery: cookie nega avtomatik ketadi, SameSite, CSRF token, Origin va Sec-Fetch-Site tekshiruvi.",
    theory: {
      analogy: { icon: '✍️', title: 'Imzolangan bo\'sh blank', text: "Bank sizni yuzingizdan taniydi (cookie). Firibgar sizga \"sovg'a\" deb konvert beradi, ichida esa pul o'tkazish blanki — siz uni bankka olib kirsangiz, xodim tanish yuzni ko'rib bajaradi. CSRF — foydalanuvchining o'zi bilmagan holda uning nomidan so'rov yuborilishi." },
      sections: [
        { heading: 'CSRF qanday ishlaydi?', text: "CSRF (Cross-Site Request Forgery — saytlararo so'rovni soxtalashtirish): foydalanuvchi bank.uz ga kirgan, sessiya cookie si brauzerda. U evil.uz ni ochadi, u yerda yashirin forma `https://bank.uz/transfer` ga POST yuboradi. Brauzer bank.uz cookie sini avtomatik qo'shadi, server esa so'rovni haqiqiy deb biladi. Hujumchiga javobni o'qish kerak emas — pul o'tkazilishining o'zi yetarli." },
        { code: { lang: 'html', text: "<!-- evil.uz sahifasi -->\n<form action=\"https://bank.uz/transfer\" method=\"POST\" id=\"f\">\n  <input type=\"hidden\" name=\"to\" value=\"hacker\" />\n  <input type=\"hidden\" name=\"amount\" value=\"1000000\" />\n</form>\n<script>document.getElementById('f').submit();</script>" } },
        { heading: 'Birinchi qoida: GET xavfsiz bo\'lsin', text: "GET, HEAD, OPTIONS — safe methods (xavfsiz metodlar): ular holatni o'zgartirmasligi kerak. `GET /logout` yoki `GET /delete?id=5` ni `<img src>` bilan ham chaqirib yuborish mumkin. O'zgartiruvchi amallar faqat POST, PUT, PATCH, DELETE orqali." },
        { heading: 'SameSite cookie', text: "`SameSite=Strict` — cookie faqat bir xil sayt (same-site) dan kelgan so'rovlarda ketadi. `SameSite=Lax` (Chrome da standart) — boshqa saytdan faqat yuqori darajadagi navigatsiya (link bosish) da va faqat xavfsiz metodda (GET) ketadi; boshqa saytdagi POST forma, fetch, iframe da ketmaydi. `SameSite=None` — har doim ketadi, lekin `Secure` majburiy. Diqqat: same-site — origin emas: `a.shop.uz` va `b.shop.uz` bir xil sayt." },
        { table: { head: ['SameSite', "evil.uz dagi POST forma", 'evil.uz dagi link (GET)', 'Bir xil sayt'], rows: [['Strict', 'Ketmaydi', 'Ketmaydi', 'Ketadi'], ['Lax', 'Ketmaydi', 'Ketadi', 'Ketadi'], ['None; Secure', 'Ketadi', 'Ketadi', 'Ketadi']] } },
        { heading: 'CSRF token va boshqa himoyalar', text: "Synchronizer token: server sessiyaga tasodifiy token yozadi va formaga yashirin maydon qilib qo'yadi; har bir o'zgartiruvchi so'rovda token solishtiriladi. Hujumchi tokenni bilmaydi (SOP uni o'qishga yo'l qo'ymaydi). Double submit: token cookie da ham, sarlavhada ham yuboriladi va ular teng bo'lishi kerak. Qo'shimcha: `Origin` sarlavhasini tekshirish va `Sec-Fetch-Site: cross-site` bo'lgan o'zgartiruvchi so'rovlarni rad etish." },
        { code: { lang: 'js', text: "function csrfGuard(req, res, next) {\n  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();\n  const site = req.headers['sec-fetch-site'];\n  if (site === 'cross-site') return res.status(403).end();\n  if (!req.session.csrf || req.headers['x-csrf-token'] !== req.session.csrf) return res.status(403).end();\n  next();\n}" } },
        { callout: { kind: 'info', text: "Token `Authorization: Bearer` sarlavhasida yuborilsa, CSRF xavfi yo'q: brauzer uni avtomatik qo'shmaydi. Lekin token localStorage da bo'lsa, u XSS ga ochiq bo'ladi — 7-darsdagi muvozanat." } },
      ],
      recap: ['CSRF cookie ning avtomatik yuborilishidan foydalanadi.', "GET holatni o'zgartirmasin.", "SameSite=Lax boshqa saytdagi POST da cookie yubormaydi.", "Token, Origin va Sec-Fetch-Site — qo'shimcha himoya."],
    },
    defs: [
      ['CSRF (saytlararo so\'rovni soxtalashtirish)', "foydalanuvchi brauzeri orqali uning nomidan bilmagan holda so'rov yuborish hujumi."],
      ['SameSite (bir xil sayt atributi)', "cookie boshqa saytdan kelgan so'rovlarda yuborilish-yuborilmasligini belgilaydigan atribut."],
      ['CSRF token (so\'rov tasdiqlash kaliti)', "server bergan, hujumchi bilmaydigan tasodifiy qiymat; o'zgartiruvchi so'rovlarda tekshiriladi."],
      ['Safe method (xavfsiz metod)', "server holatini o'zgartirmaydigan HTTP metodi: GET, HEAD, OPTIONS."],
    ],
    life: [['🧾', "Kassadagi chek", "Do'kon faqat o'zi bergan chek raqami bilan qaytarishni qabul qiladi. Begona odam sizning nomingizdan kelsa ham, chek raqamini (CSRF token) bilmaydi."]],
    practice: [{ title: 'Cookie atributlari', text: "DevTools → Application → Cookies da o'z saytingiz cookie larining SameSite ustunini ko'ring." }, { title: 'Sec-Fetch-Site', text: "Network tabida bir xil sayt va boshqa saytdan kelgan so'rovlarning `Sec-Fetch-Site` sarlavhasini solishtiring." }],
    items: [
      ch("evil.uz bank.uz ga yashirin POST forma yubordi. Cookie `SameSite=Lax`. Nima bo'ladi?", "Cookie yuborilmaydi", ["Cookie yuboriladi, chunki forma", "Faqat Secure bo'lsa yuboriladi", "Brauzer formani bloklaydi"], "Lax cookie boshqa saytdan faqat xavfsiz metodli yuqori darajadagi navigatsiyada ketadi."),
      ch("Nega `GET /account/delete` xavfli?", "<img src> bilan ham chaqiriladi", ["GET so'rov juda sekin", "GET so'rovda cookie umuman yuborilmaydi", "GET ni CORS bloklaydi"], "Rasm, link, prefetch — hammasi GET yuboradi va Lax cookie bilan birga ketadi."),
      ch("CSRF token nega hujumchiga noma'lum bo'lib qoladi?", "SOP sahifani o'qishga yo'l qo'ymaydi", ["Token HTTPS da shifrlangan", "Token har soniya o'zgaradi", "Token faqat serverda saqlanadi va ko'rinmaydi"], "Token sahifa yoki API javobida, hujumchi boshqa origin dan bu javobni o'qiy olmaydi."),
      ch("`a.shop.uz` dan `b.shop.uz` ga so'rov yuborildi. SameSite nuqtai nazaridan bu qanday so'rov?", "Same-site, lekin cross-origin", ["Cross-site va cross-origin", "Same-origin va same-site", "Cross-site, lekin same-origin"], "Sayt = registrable domain (shop.uz) + scheme. Subdomenlar bir xil sayt, lekin turli origin."),
      ch("Qaysi holatda CSRF xavfi deyarli yo'q?", "Token Authorization sarlavhasida", ["Token SameSite=None cookie da saqlanadi", "Sessiya cookie si HttpOnly", "Sayt HTTPS da ishlaydi"], "Brauzer Authorization sarlavhasini o'zi qo'shmaydi; HttpOnly va HTTPS esa CSRF ni to'xtatmaydi."),
      ch("Quyidagi tekshiruv qaysi holatda noto'g'ri ruxsat beradi?", "Ikkala token ham yo'q bo'lsa", ["Tokenlar teng bo'lsa", "Tokenlar har xil bo'lsa", "Faqat sarlavhadagi token yo'q bo'lsa"], "`undefined == undefined` true: sessiyada token yaratilmagan va hujumchi sarlavha yubormagan holat o'tib ketadi. Bo'sh tokenni doim rad eting.", "if (req.headers['x-csrf-token'] == req.session.csrf) next();\nelse res.status(403).end();"),
      ch("`SameSite=None` cookie uchun nima majburiy?", 'Secure atributi', ['HttpOnly atributi', 'Domain atributi', 'Max-Age atributi'], "Secure bo'lmasa, zamonaviy brauzer SameSite=None cookie ni umuman qabul qilmaydi."),
      ch("`Sec-Fetch-Site: cross-site` va metod DELETE. Server nima qilishi kerak?", 'Rad etishi (403)', ["Bajarishi, cookie bor", "Preflight so'rashi", "GET ga aylantirishi"], "Boshqa saytdan kelgan o'zgartiruvchi so'rov — CSRF belgisi (agar bu ochiq API bo'lmasa)."),
      ch("Double submit cookie usulida server nimani solishtiradi?", "Cookie dagi va sarlavhadagi tokenni", ["Cookie muddatini va sessiya muddatini", "Origin va Referer ni", "Ikki xil cookie nomini"], "Hujumchi boshqa saytdan cookie qiymatini o'qiy olmaydi, shuning uchun sarlavhaga to'g'ri qiymatni qo'ya olmaydi."),
      fill("Chrome da SameSite yozilmagan cookie uchun standart qiymat: ____", 'Lax', "2020 dan beri Chrome atributsiz cookie ni Lax deb hisoblaydi.", ['lax']),
      fill("So'rov qayerdan kelganini ko'rsatadigan brauzer sarlavhasi: `Sec-Fetch-____`", 'Site', "Qiymatlari: same-origin, same-site, cross-site, none.", ['site']),
      order("CSRF token bilan himoya tartibi", ["server tasodifiy token yaratadi", "token formaga yashirin maydon bo'ladi", "forma token bilan yuboriladi", "server tokenni sessiya bilan solishtiradi"], "Token mos kelmasa, so'rov 403 bilan rad etiladi."),
    ],
  });

  /* 6 */
  lesson({
    title: 'Clickjacking va CSP',
    intro: "Clickjacking hujumi, X-Frame-Options va frame-ancestors, Content Security Policy direktivalari, nonce va hisobot rejimi.",
    theory: {
      analogy: { icon: '🪟', title: 'Shisha ostidagi tugma', text: "Hujumchi sizning saytingizni ko'rinmas shisha qilib o'z sahifasi ustiga qo'yadi va ostiga \"Sovg'ani olish\" tugmasini chizadi. Foydalanuvchi sovg'ani bosaman deb, aslida sizning \"Hisobni o'chirish\" tugmangizni bosadi." },
      sections: [
        { heading: 'Clickjacking', text: "Clickjacking (bosishni o'g'irlash) — sayt shaffof `<iframe>` ichida begona sahifa ustiga joylanadi (`opacity: 0`), foydalanuvchi bosishlari iframe ichidagi tugmalarga tushadi. Himoya: sahifangizni boshqa saytlar iframe ga solishini taqiqlash. Eski usul — `X-Frame-Options: DENY` yoki `SAMEORIGIN`. Zamonaviy usul — `Content-Security-Policy: frame-ancestors 'none'` (yoki `'self'`, aniq origin lar). Ikkalasi bo'lsa, brauzer frame-ancestors ga amal qiladi." },
        { heading: 'CSP nima?', text: "Content Security Policy (kontent xavfsizlik siyosati) — server sarlavhasi bo'lib, sahifa qaysi manbalardan skript, uslub, rasm, ulanish yuklashi mumkinligini belgilaydi. XSS payload sahifaga tushsa ham, CSP inline skriptni yoki begona domendagi skriptni bajartirmaydi. Bu — defense in depth, escaping ning o'rnini bosmaydi." },
        { code: { lang: 'http', text: "Content-Security-Policy:\n  default-src 'self';\n  script-src 'self' 'nonce-r4nd0m';\n  style-src 'self';\n  img-src 'self' data: https://cdn.shop.uz;\n  connect-src 'self' https://api.shop.uz;\n  object-src 'none';\n  base-uri 'none';\n  frame-ancestors 'none'" } },
        { table: { head: ['Direktiva', 'Nimani boshqaradi'], rows: [['default-src', "Alohida yozilmagan *-src lar uchun zaxira qiymat"], ['script-src', 'JS fayllar, inline skript, eval'], ['connect-src', 'fetch, XHR, WebSocket manzillari'], ['img-src / style-src / font-src', 'Rasm, CSS, shriftlar'], ['object-src', "<object>, <embed> — odatda 'none'"], ['frame-ancestors', 'Sahifani kim iframe ga sola oladi (default-src ga bog\'liq emas)']] } },
        { heading: 'Inline skript, nonce va hash', text: "CSP yoqilganda inline `<script>`, `onclick=\"...\"` va `javascript:` URL lar bloklanadi. Ruxsat berish usullari: `'nonce-<tasodifiy>'` — har bir javobda yangi nonce yaratilib, `<script nonce=\"...\">` ga yoziladi; `'sha256-...'` — aniq skript matnining hash i. `'unsafe-inline'` CSP ning XSS himoyasini butunlay yo'qotadi; nonce yoki hash bo'lsa, brauzer `'unsafe-inline'` ni e'tiborsiz qoldiradi. `'unsafe-eval'` esa eval va new Function ga ruxsat beradi." },
        { heading: 'Joriy etish', text: "Avval `Content-Security-Policy-Report-Only` sarlavhasi bilan siyosatni sinang: brauzer hech narsani bloklamaydi, faqat buzilishlarni `report-to` / `report-uri` manziliga yuboradi. Hisobotlar tozalangach, asl sarlavhaga o'ting. `<meta http-equiv=\"Content-Security-Policy\">` ham ishlaydi, lekin unda `frame-ancestors`, `report-uri` va `sandbox` qo'llab-quvvatlanmaydi." },
        { callout: { kind: 'warn', text: "`script-src https:` yoki `*` deyarli himoya bermaydi: hujumchi istalgan HTTPS saytga skript joylab, uni yuklata oladi. Ochiq CDN larni (jsdelivr, unpkg) to'liq ruxsat berish ham shunday xavfli." } },
      ],
      recap: ["Clickjacking — sahifani shaffof iframe da ishlatish.", "frame-ancestors 'none' (yoki X-Frame-Options: DENY) uni to'xtatadi.", "CSP manbalarni cheklaydi; default-src — zaxira.", "nonce/hash ishlating, unsafe-inline dan qoching; Report-Only bilan boshlang."],
    },
    defs: [
      ['Clickjacking (bosishni o\'g\'irlash)', "foydalanuvchini ko'rinmas iframe dagi elementni bosishga aldash hujumi."],
      ['CSP (kontent xavfsizlik siyosati)', "sahifa qaysi manbalardan resurs yuklashi mumkinligini belgilaydigan sarlavha."],
      ['Nonce (bir martalik tasodifiy son)', "har javobda yangi yaratiladigan qiymat; CSP faqat shu nonce li inline skriptga ruxsat beradi."],
      ['Directive (direktiva)', "CSP ichidagi bitta qoida, masalan `script-src 'self'`."],
    ],
    life: [['🎟️', "Konsertga kirish", "Qo'riqchida ro'yxat bor: faqat shu tashkilotlar xodimlari (manbalar) kira oladi va har biriga bugunga mos bilaguzuk (nonce). Kecha olingan bilaguzuk bugun ishlamaydi."]],
    practice: [{ title: 'Report-Only', text: "Loyihangizga `Content-Security-Policy-Report-Only: default-src 'self'` qo'ying va konsoldagi buzilish xabarlarini o'qing." }, { title: 'Iframe sinovi', text: "Boshqa lokal sahifada saytingizni iframe ga soling, so'ng `frame-ancestors 'none'` qo'shib, bloklanganini ko'ring." }],
    items: [
      ch("Saytni boshqa saytlar iframe ga solishini taqiqlashning zamonaviy usuli?", "CSP: frame-ancestors 'none'", ["X-Content-Type-Options: nosniff", "CSP: frame-src 'none'", "Referrer-Policy: no-referrer"], "frame-src sizning sahifangiz ichida qaysi iframe lar yuklanishini boshqaradi, frame-ancestors esa sizni kim joylashini."),
      ch("CSP: `default-src 'self'`. Sahifa `fetch('https://api.shop.uz/x')` qildi. Natija?", "Bloklanadi, connect-src default-src dan oladi", ["Ishlaydi, chunki fetch ga CSP umuman ta'sir qilmaydi", "Ishlaydi, chunki subdomen", "Faqat GET ishlaydi"], "connect-src yozilmagan, shuning uchun default-src 'self' qo'llanadi va api.shop.uz boshqa origin."),
      ch("CSP: `script-src 'self' 'unsafe-inline' 'nonce-abc'`. Nonce siz inline skript bajariladimi?", "Yo'q, nonce bor bo'lsa unsafe-inline e'tiborsiz", ["Ha, unsafe-inline ruxsat beradi", "Ha, faqat birinchi skript", "Brauzer ziddiyat tufayli CSP ni butunlay o'chirib qo'yadi"], "Bu eski brauzerlar uchun moslik: yangi brauzer nonce ni ko'rib unsafe-inline ni hisobga olmaydi."),
      ch("Nega nonce har javobda yangi bo'lishi kerak?", "Aks holda hujumchi uni payload ga qo'shadi", ["Brauzer bir xil nonce ni keshlab, skriptni bloklaydi", "Server xotirasi to'lib qoladi", "CSP sarlavhasi juda uzun bo'ladi"], "Doimiy nonce sahifa kodidan o'qib olinadi va `<script nonce=\"...\">` payload ida ishlatiladi."),
      ch("Quyidagi CSP ning eng zaif joyi qaysi?", "script-src dagi https:", ["object-src 'none'", "img-src dagi data: manbasi", "base-uri 'none'"], "`https:` istalgan HTTPS domendagi skriptga ruxsat beradi — hujumchi o'z serveridan yuklaydi.", "Content-Security-Policy: default-src 'self'; script-src 'self' https:; img-src 'self' data:; object-src 'none'; base-uri 'none'"),
      ch("`<meta http-equiv=\"Content-Security-Policy\" content=\"frame-ancestors 'none'\">` ishlaydimi?", "Yo'q, meta da frame-ancestors ishlamaydi", ["Ha, xuddi sarlavhadek", "Faqat Safari da ishlaydi", "Ha, lekin faqat HTTPS sahifalarda ishlaydi"], "frame-ancestors, report-uri va sandbox faqat HTTP sarlavhasida ishlaydi."),
      ch("Yangi CSP ni saytni buzmasdan sinash uchun nima ishlatiladi?", 'Content-Security-Policy-Report-Only', ['X-Frame-Options: SAMEORIGIN', 'Content-Security-Policy: report-only', 'Strict-Transport-Security'], "Report-Only hech narsani bloklamaydi, faqat buzilishlar haqida xabar beradi."),
      ch("CSP yoqilgach `<button onclick=\"save()\">` ishlamay qoldi. To'g'ri tuzatish?", "addEventListener bilan JS fayldan ulash", ["script-src ga 'unsafe-inline' qo'shish", "CSP ni o'chirish", "onclick ni href=javascript: ga almashtirish"], "Inline handlerlar CSP ga zid; hodisani tashqi skriptdan ulash xavfsiz yo'l."),
      ch("`X-Frame-Options: SAMEORIGIN` va `frame-ancestors https://partner.uz` birga kelsa?", "frame-ancestors ustun turadi", ["X-Frame-Options ustun turadi", "Ikkalasi ham bekor bo'ladi", "Faqat bir xil origin ruxsat"], "Spetsifikatsiya bo'yicha frame-ancestors bor bo'lsa, brauzer X-Frame-Options ni e'tiborsiz qoldiradi."),
      fill("Plaginlar (`<object>`, `<embed>`) ni butunlay taqiqlash: `object-src '____'`", 'none', "`object-src 'none'` — har bir CSP da tavsiya etiladigan qator.", ['NONE']),
      fill("Sahifani hech kim iframe ga sololmasligi uchun X-Frame-Options qiymati: ____", 'DENY', "SAMEORIGIN faqat o'z origin ingizga ruxsat beradi, DENY — hech kimga.", ['deny', 'Deny']),
      order("CSP ni xavfsiz joriy etish tartibi", ["Report-Only sarlavhasini qo'yish", "buzilish hisobotlarini yig'ish", "inline skriptlarni nonce ga o'tkazish", "asl CSP sarlavhasiga o'tish"], "Avval kuzatish, keyin tuzatish, oxirida bloklash — shunda sayt buzilmaydi."),
    ],
  });

  /* 7 */
  lesson({
    title: 'Cookie va token xavfsizligi',
    intro: "Cookie atributlari (HttpOnly, Secure, SameSite, Domain, Path, prefikslar), JWT tuzilishi, token saqlash joyi, refresh va maxfiy kalitlar.",
    theory: {
      analogy: { icon: '🔑', title: "Mehmonxona kartasi", text: "Mehmonxona kartasi (sessiya) muddati bilan beriladi, faqat sizning xonangizni ochadi va uni yo'qotsangiz bloklanadi. Kartani cho'ntakda (HttpOnly cookie) saqlash stol ustida (localStorage) qoldirishdan xavfsizroq." },
      sections: [
        { heading: 'Cookie atributlari', text: "`HttpOnly` — JS (`document.cookie`) cookie ni ko'rmaydi, XSS uni o'g'irlay olmaydi. `Secure` — faqat HTTPS orqali yuboriladi. `SameSite` — CSRF dan himoya (5-dars). `Max-Age` / `Expires` — muddat; ular bo'lmasa, cookie brauzer yopilguncha yashaydi. `Path` va `Domain` — qaysi yo'l va domenga yuborilishi; `Domain=shop.uz` yozilsa, barcha subdomenlarga ham ketadi, shuning uchun uni yozmaslik xavfsizroq." },
        { code: { lang: 'http', text: "Set-Cookie: __Host-sid=8f3a...; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax" } },
        { heading: 'Cookie prefikslari', text: "`__Host-` prefiksli cookie faqat `Secure` bo'lsa, `Path=/` bo'lsa va `Domain` bo'lmasa qabul qilinadi — subdomen uni qayta yoza olmaydi. `__Secure-` faqat `Secure` talab qiladi. Brauzer bu qoidalarni o'zi majburlaydi, shuning uchun sessiya cookie si uchun `__Host-` eng yaxshi tanlov." },
        { heading: 'JWT tuzilishi', text: "JWT (JSON Web Token) — uchta base64url qism: `header.payload.signature`. Header da algoritm (`alg`), payload da claims (da'volar): `sub` (kim), `exp` (tugash vaqti, soniyalarda), `iat`. Signature (imzo) faqat **o'zgartirilmaganini** kafolatlaydi — payload shifrlanmagan, uni har kim o'qiydi. Shuning uchun JWT ga parol yoki maxfiy ma'lumot yozilmaydi. Server `alg: none` ni hech qachon qabul qilmasligi va kutilgan algoritmni qat'iy belgilashi kerak." },
        { code: { lang: 'js', text: "const [h, p] = token.split('.');\nconst payload = JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/')));\nconsole.log(payload); // { sub: '42', role: 'user', exp: 1767225600 }\n// Frontend payload ni faqat UI uchun o'qiydi. Ruxsatni server imzo bilan tekshiradi." } },
        { heading: 'Token qayerda saqlanadi?', text: "localStorage — oddiy, lekin XSS bo'lsa tokenni har qanday skript o'qib, o'z serveriga yuboradi. HttpOnly cookie — XSS tokenni o'qiy olmaydi, lekin CSRF himoyasi (SameSite, token) kerak. Ko'p qo'llaniladigan sxema: qisqa muddatli access token xotirada (JS o'zgaruvchisida), uzoq muddatli refresh token HttpOnly + Secure + SameSite cookie da; refresh token rotation (har yangilashda yangi token, eskisi bekor) va logout da server tomonda bekor qilish." },
        { heading: 'Frontend da maxfiy kalit bo\'lmaydi', text: "Bundle ga tushgan hamma narsa ochiq: `VITE_*`, `NEXT_PUBLIC_*`, `REACT_APP_*` o'zgaruvchilari foydalanuvchi brauzeriga yetib boradi va DevTools da ko'rinadi. To'lov tizimi secret key, ma'lumotlar bazasi paroli, OpenAI kaliti faqat serverda saqlanadi; frontend esa o'z backend ingiz orqali so'raydi." },
        { callout: { kind: 'warn', text: "Frontend da `if (user.role === 'admin')` faqat tugmani yashiradi. Haqiqiy ruxsat tekshiruvi har bir API so'rovida serverda bo'lishi shart." } },
      ],
      recap: ['Sessiya cookie si: __Host-, HttpOnly, Secure, SameSite, qisqa Max-Age.', "JWT imzolangan, lekin shifrlanmagan; alg none — taqiq.", "localStorage XSS ga, cookie CSRF ga e'tibor talab qiladi.", "VITE_ o'zgaruvchilari ochiq — sirlar faqat serverda."],
    },
    defs: [
      ['HttpOnly (faqat HTTP uchun)', "cookie ni JavaScript dan yashiradigan atribut."],
      ['JWT (JSON veb token)', "imzolangan, base64url ko'rinishidagi uch qismli token."],
      ['Claim (da\'vo)', "JWT payload idagi maydon: sub, exp, role va hokazo."],
      ['Refresh token rotation (yangilash tokenini almashtirish)', "har yangilashda yangi refresh token berib, eskisini bekor qilish."],
    ],
    life: [['🎫', 'Konsert bilaguzugi', "Bilaguzuk (access token) kechqurungacha amal qiladi, chiptani (refresh token) esa kassada almashtirasiz va eskisi yaroqsiz bo'ladi. Bilaguzukdagi yozuvni hamma o'qiydi, lekin uni soxtalashtirib bo'lmaydi — JWT imzosi ham shunday."]],
    practice: [{ title: 'JWT ni o\'qish', text: "Istalgan JWT ni jwt.io da (yoki atob bilan) oching va payload shifrlanmaganini ko'ring." }, { title: 'Bundle tekshiruvi', text: "`npm run build` dan keyin `dist/assets/*.js` da `VITE_` bilan boshlangan kalitlaringiz qiymatini qidiring." }],
    items: [
      ch("XSS bo'lgan taqdirda ham sessiya cookie sini o'g'irlatmaydigan atribut?", 'HttpOnly', ['Secure', 'SameSite=Strict', 'Path=/'], "HttpOnly cookie document.cookie da ko'rinmaydi. Secure va SameSite boshqa xavflardan himoya qiladi."),
      ch("JWT payload i haqida qaysi gap to'g'ri?", "Uni har kim o'qiy oladi", ["U AES bilan shifrlangan", "Faqat server o'qiy oladi", "Imzo uni yashiradi"], "Payload oddiy base64url; imzo faqat o'zgartirilmaganini kafolatlaydi."),
      ch("Server tokenni tekshirishda header dagi `alg` ga to'liq ishonadi. Hujumchi nima qiladi?", "alg: none bilan imzosiz token yasaydi", ["Tokenni base64 dan chiqaradi", "exp ni o'chirib tashlaydi", "Hech narsa, chunki imzo baribir tekshiriladi"], "`none` algoritmi imzo talab qilmaydi. Server kutilgan algoritmni o'zi belgilashi kerak."),
      ch("`Set-Cookie: __Host-sid=abc; Path=/; Domain=shop.uz; Secure` ni brauzer qabul qiladimi?", "Yo'q, __Host- da Domain bo'lmasligi kerak", ["Ha, hamma shartlar bajarilgan", "Yo'q, HttpOnly yo'q", "Ha, lekin faqat subdomenlarda ishlaydi va yuboriladi"], "__Host- prefiksi: Secure, Path=/ va Domain yo'qligi majburiy."),
      ch("Vite loyihada `VITE_STRIPE_SECRET` ishlatildi. Muammo nima?", "Kalit bundle ga tushib, hammaga ochiq bo'ladi", ["Vite bu nomni o'qimaydi", "Kalit faqat dev da ishlaydi", "Muammo yo'q, .env fayl git ga tushmaydi va yashirin"], "VITE_ prefiksli o'zgaruvchilar build vaqtida JS ga yoziladi."),
      ch("Access token localStorage da, refresh token HttpOnly cookie da. Eng katta xavf?", "XSS access tokenni o'g'irlaydi", ["CSRF access tokenni o'g'irlaydi", "Refresh token JS da ko'rinadi", "Cookie HTTPS da ishlamaydi"], "localStorage ni har qanday skript o'qiydi. Shuning uchun access token qisqa muddatli bo'lishi va xotirada saqlanishi afzal."),
      ch("JWT da `exp: 1700000000`, hozir `1700000500` (soniya). Server nima qilishi kerak?", "Tokenni rad etishi", ["Tokenni qabul qilishi", "exp ni yangilab qaytarishi", "Faqat GET ga ruxsat berishi"], "exp o'tib ketgan (500 soniya oldin). Kichik vaqt farqi (clock skew) uchun 30-60 soniya chegara qo'yiladi, 500 emas."),
      ch("Refresh token rotation ning foydasi?", "O'g'irlangan eski token ishlamaydi", ["Access token ancha uzunroq muddat yashaydi", "Cookie kerak bo'lmay qoladi", "Server tokenni saqlamaydi"], "Har yangilashda eski refresh token bekor bo'ladi; eski token qayta ishlatilsa, butun sessiyani bekor qilish mumkin."),
      ch("Nega sessiya cookie siga `Domain=shop.uz` yozmaslik yaxshiroq?", "Aks holda barcha subdomenlarga ketadi", ["Domain bo'lsa cookie ishlamaydi", "Domain faqat HTTP da ishlaydi", "Domain cookie hajmini sezilarli darajada oshiradi"], "Biror subdomen (blog.shop.uz) buzilsa, u ham sessiya cookie sini oladi."),
      fill("JWT uch qismdan iborat: header, payload va ____", 'signature', "Imzo header va payload dan maxfiy kalit bilan hisoblanadi.", ['Signature', 'imzo']),
      fill("Cookie faqat HTTPS orqali yuborilishi uchun atribut: ____", 'Secure', "Secure bo'lmasa, cookie ochiq HTTP so'rovda ham ketib, tarmoqda ushlanishi mumkin.", ['secure']),
      order("Refresh token bilan sessiyani yangilash", ["access token muddati tugaydi", "brauzer refresh cookie bilan so'rov yuboradi", "server yangi access va refresh token beradi", "eski refresh token bekor qilinadi"], "Rotation sxemasida har bir refresh token faqat bir marta ishlatiladi."),
    ],
  });

  /* 8 */
  lesson({
    title: 'OWASP Top 10 va dependency xavfsizligi',
    intro: "OWASP Top 10 (2025) ro'yxati frontend ko'zi bilan, broken access control, supply chain hujumlari, npm audit, lockfile va SRI.",
    theory: {
      analogy: { icon: '🧱', title: "Uy va qurilish materiallari", text: "Eng mustahkam eshik qo'ysangiz ham, g'ishtlar (npm paketlar) yaroqsiz bo'lsa, devor qulaydi. Zamonaviy frontend kodining 90% dan ortig'i — begona paketlar, shuning uchun ularni tekshirish ham xavfsizlik." },
      sections: [
        { heading: 'OWASP Top 10 nima?', text: "OWASP (Open Worldwide Application Security Project) — ochiq xavfsizlik hamjamiyati. Top 10 — veb ilovalardagi eng ko'p uchraydigan xavf toifalari ro'yxati, bir necha yilda yangilanadi. Oxirgi versiya — 2025. U tekshiruv ro'yxati emas, balki xavfni tushunish va ustuvorlik berish uchun." },
        { table: { head: ['#', 'Toifa (2025)', 'Frontend dagi misol'], rows: [['A01', 'Broken Access Control (ruxsat nazorati buzilishi)', "Admin sahifa faqat UI da yashirilgan, API ochiq; `/api/orders/124` boshqa user buyurtmasini beradi (IDOR)"], ['A02', 'Security Misconfiguration (noto\'g\'ri sozlash)', "CSP yo'q, source map va debug rejim production da"], ['A03', 'Software Supply Chain Failures (yetkazib berish zanjiri)', 'Zararli yoki buzilgan npm paket'], ['A04', 'Cryptographic Failures (kriptografik xatolar)', "HTTP orqali login, tokenni ochiq saqlash"], ['A05', 'Injection (kod kiritish)', 'XSS, SQL injection'], ['A06', 'Insecure Design (xavfsiz bo\'lmagan dizayn)', "Parolni tiklashda cheksiz urinish"], ['A07', 'Authentication Failures (autentifikatsiya xatolari)', "Zaif parolga ruxsat, MFA yo'q"], ['A08', 'Software or Data Integrity Failures (yaxlitlik)', 'CDN skripti SRI siz ulangan'], ['A09', 'Security Logging and Alerting Failures (jurnal va ogohlantirish)', "Shubhali kirishlar qayd etilmaydi"], ['A10', 'Mishandling of Exceptional Conditions (istisnolarni noto\'g\'ri boshqarish)', "Xato javobida stack trace va SQL so'rovi ko'rinadi"]] } },
        { heading: 'Broken access control', text: "Eng ko'p uchraydigan xavf. Frontend dagi `if (isAdmin)` faqat tugmani yashiradi — hujumchi API ni to'g'ridan-to'g'ri chaqiradi. IDOR (Insecure Direct Object Reference — obyektga xavfsiz bo'lmagan to'g'ridan-to'g'ri murojaat): `/api/invoices/1001` ni `1002` ga o'zgartirish bilan begona hisob-faktura ochiladi. Har bir so'rovda server \"bu user shu obyektga egami?\" deb tekshirishi shart." },
        { heading: 'Supply chain (yetkazib berish zanjiri)', text: "Hujum usullari: typosquatting (`lodash` o'rniga `lodahs`), buzilgan maintainer hisobi orqali zararli versiya chiqarish, `postinstall` skriptida kod bajarish, tranzitiv (ichki) bog'liqlikka yashirinish. Himoya: lockfile (`package-lock.json`) ni commit qilish va CI da `npm ci`, `npm audit` va Dependabot/Renovate, yangi paketni o'rnatishdan oldin yuklab olishlar soni, repo va maintainer ni tekshirish, kerak bo'lmasa `--ignore-scripts`." },
        { code: { lang: 'bash', text: "npm audit                 # ma'lum zaifliklar ro'yxati\nnpm audit --omit=dev      # faqat production bog'liqliklari\nnpm audit fix             # semver ga mos tuzatishlar\nnpm ci                    # lockfile dagi aniq versiyalarni o'rnatish\nnpm ls minimist           # paket qaysi bog'liqlik orqali kelganini ko'rish" } },
        { heading: 'SRI (resurs yaxlitligi)', text: "CDN dan skript ulasangiz, CDN buzilsa sizning saytingizga zararli kod keladi. Subresource Integrity: `<script src=\"https://cdn.x/lib.js\" integrity=\"sha384-...\" crossorigin=\"anonymous\">` — brauzer fayl hash ini hisoblaydi va mos kelmasa bajarmaydi. Versiyasi aniq yozilgan (o'zgarmaydigan) URL bilan ishlatiladi." },
        { callout: { kind: 'warn', text: "`npm audit fix --force` major versiyalarni ham ko'tarib, ilovani buzishi mumkin. Avval hisobotni o'qing: zaiflik production kodga tegishlimi yoki faqat dev vositasidami." } },
      ],
      recap: ["OWASP Top 10 (2025) — eng ko'p uchraydigan xavflar ro'yxati.", "A01: ruxsatni har bir API so'rovida server tekshiradi (IDOR).", "Lockfile + npm ci + npm audit + Dependabot.", "CDN skriptlari uchun SRI; --force dan ehtiyot bo'ling."],
    },
    defs: [
      ['OWASP (ochiq veb xavfsizlik loyihasi)', "veb xavfsizlik bo'yicha ochiq hamjamiyat va uning Top 10 ro'yxati."],
      ['IDOR (obyektga xavfsiz bo\'lmagan murojaat)', "ID ni o'zgartirib, begona obyektga ruxsatsiz kirish imkoni."],
      ['Supply chain attack (yetkazib berish zanjiri hujumi)', "loyiha bog'liqliklari yoki build vositalari orqali kiritilgan zararli kod."],
      ['SRI (resurs yaxlitligi tekshiruvi)', "brauzer tashqi fayl hash ini integrity atributi bilan solishtirishi."],
    ],
    life: [['🥫', 'Oziq-ovqat yorlig\'i', "Do'kondan mahsulot olishda yaroqlilik muddati va ishlab chiqaruvchini tekshirasiz. npm paket uchun ham shunday: kim chiqargan, qachon yangilangan, nechta odam ishlatadi."]],
    practice: [{ title: 'Audit', text: "O'z loyihangizda `npm audit --omit=dev` ni ishga tushiring va har bir zaiflik qaysi paket orqali kelganini `npm ls` bilan toping." }, { title: 'IDOR qidirish', text: "Loyihangiz API sida ID li har bir endpoint uchun server egalik tekshiruvi bormi, ro'yxat tuzing." }],
    items: [
      ch("Admin tugmasi frontend da `user.role === 'admin'` bo'lsagina ko'rinadi, `DELETE /api/users/:id` serverda tekshirilmaydi. Bu qaysi toifa?", 'Broken Access Control', ['Injection', 'Cryptographic Failures', 'Security Misconfiguration'], "UI ni yashirish himoya emas: hujumchi API ni curl bilan chaqiradi."),
      ch("`/api/orders/1001` ni `1002` ga o'zgartirib, begona buyurtmani ko'rish mumkin. Bu zaiflikning nomi?", 'IDOR', ['CSRF', 'Clickjacking', 'Open redirect'], "Server obyekt egasini tekshirmayapti — broken access control ning eng tipik ko'rinishi."),
      ch("CI da `npm install` o'rniga `npm ci` nega afzal?", "Lockfile dagi aniq versiyalarni o'rnatadi", ["U topilgan zaifliklarni avtomatik ravishda tuzatadi", "U dev paketlarni o'rnatmaydi", "U paketlarni tezroq yuklaydi"], "npm ci lockfile bilan package.json mos kelmasa xato beradi va kutilmagan yangi versiya kirib qolmaydi."),
      ch("Paket nomi `reactt` va u haftada 40 marta yuklangan. Bu nimaning belgisi bo'lishi mumkin?", 'Typosquatting', ['Tree shaking', 'Semver ziddiyati', 'Peer dependency'], "Mashhur paket nomiga o'xshash nom bilan zararli paket chiqarish — supply chain hujumi."),
      ch("CDN dagi skriptga `integrity=\"sha384-...\"` qo'shildi. CDN da fayl o'zgartirilsa?", "Brauzer skriptni bajarmaydi", ["Brauzer yangi faylni bajaradi", "Brauzer eski faylni keshdan oladi", "Sahifa avtomatik qayta yuklanadi"], "Hash mos kelmasa, SRI resursni bloklaydi."),
      ch("`npm audit` faqat `devDependencies` dagi test vositasida zaiflik ko'rsatdi. To'g'ri yondashuv?", "Xavfni baholab, rejali yangilash", ["Darhol audit fix --force", "Loyihani to'xtatish", "Hisobotni butunlay e'tiborsiz qoldirish"], "Dev vositasi foydalanuvchi brauzeriga tushmaydi, lekin CI va dasturchi kompyuterida ishlaydi — baholab, yangilash kerak."),
      ch("Production da xato javobi `{ stack: 'at db.query (...)', sql: 'SELECT ...' }` qaytaryapti. Bu qaysi toifaga kiradi?", 'Mishandling of Exceptional Conditions', ['Injection', 'Insecure Design', 'Security Logging and Alerting Failures'], "Xato holati noto'g'ri boshqarilgan: ichki tafsilotlar hujumchiga razvedka beradi."),
      ch("Paketning `postinstall` skripti nega xavfli bo'lishi mumkin?", "O'rnatishda kompyuteringizda kod bajaradi", ["U package.json ni o'chirib, lockfile ni buzadi", "U faqat Windows da ishlaydi", "U lockfile ni yangilamaydi"], "Zararli paketlar ko'pincha postinstall da token va kalitlarni o'g'irlaydi; `--ignore-scripts` bilan o'chirish mumkin."),
      ch("`npm audit fix --force` ning xavfi?", "Major versiyani ko'tarib, ilovani buzishi mumkin", ["U lockfile ni o'chiradi", "U zaifliklarni yashiradi", "U faqat devDependencies dagi paketlarni yangilaydi"], "--force semver chegarasini buzadi; o'zgarishlarni testlar bilan tekshirish kerak."),
      fill("Loyiha bog'liqliklarining aniq versiyalarini saqlaydigan npm fayli: `package-____.json`", 'lock', "package-lock.json commit qilinadi va CI da `npm ci` bilan ishlatiladi.", ['Lock']),
      fill("Tashqi skript hash ini tekshirish uchun `<script>` atributi: ____", 'integrity', "integrity atributi crossorigin bilan birga ishlatiladi.", ['Integrity']),
      order("Yangi npm paketni xavfsiz qo'shish tartibi", ["nom va maintainer ni tekshirish", "yuklab olishlar va repo faolligini ko'rish", "paketni o'rnatib lockfile ni commit qilish", "npm audit bilan tekshirish"], "Avval paketning o'zini baholang, keyin o'rnating va zaifliklarni tekshiring."),
    ],
  });
};
