// Extra theory for the Web security module, keyed by lesson order.
const E = (what, uses, tip, mistakes) => ({ what, uses, tip, mistakes });
module.exports = {
  1: E(
    "Same-origin policy — brauzerning asosiy qoidasi: bir origin dagi sahifa boshqa origin javobini o'qiy olmaydi. Origin = scheme + host + port.",
    [['API chaqiruvlarida', "frontend va backend origin i bir xilmi — tekshirish."], ['iframe va oynalarda', "postMessage da origin ni tekshirish."], ['Linklarda', "target=_blank bilan rel=noopener."]],
    "Origin uchta qismdan iborat: bittasi farq qilsa — boshqa origin.",
    [["http va https ni bir origin deb o'ylash.", "Scheme ham origin ning qismi.", "Port va protokol farqi ham cheklovga olib keladi."], ["postMessage da event.origin ni tekshirmaslik.", "Kutilgan origin bilan aniq solishtiring.", "Istalgan sayt xabar yubora oladi."]],
  ),
  2: E(
    "CORS — server boshqa origin larga o'z javobini o'qishga ruxsat beradigan HTTP sarlavhalar tizimi. Ruxsatni server beradi, brauzer tekshiradi.",
    [['Alohida domendagi API da', 'Access-Control-Allow-Origin.'], ['Cookie bilan so\'rovda', "credentials: 'include' va aniq origin."], ['Maxsus sarlavhalarda', 'preflight (OPTIONS) so\'rovi.']],
    "CORS himoya emas, balki SOP dan nazoratli istisno.",
    [["Credentials bilan Allow-Origin: * yozish.", "Aniq origin ni qaytaring va Vary: Origin qo'shing.", "Brauzer bunday javobni rad etadi."], ["Origin ni includes yoki endsWith bilan tekshirish.", "Ro'yxat yoki anchor li regex.", "evil-app.uz kabi domenlar o'tib ketadi."]],
  ),
  3: E(
    "XSS — hujumchi kodi sizning sahifangizda sizning origin ingiz nomidan ishlashi. Turlari: stored, reflected va DOM-based.",
    [['Izoh va profillarda', 'stored XSS xavfi.'], ['URL parametrlarida', 'reflected va DOM XSS.'], ['innerHTML va eval da', 'xavfli sink lar.']],
    "Foydalanuvchi ma'lumoti — doim matn, hech qachon kod emas.",
    [["innerHTML ga foydalanuvchi matnini qo'yish.", "textContent ishlating.", "Matn HTML sifatida tahlil qilinadi."], ["javascript: URL ni href ga qo'yish.", "Faqat http/https ga ruxsat bering.", "Link bosilganda kod ishlaydi."]],
  ),
  4: E(
    "XSS himoyasi — kontekstga mos kodlash (encoding), sanitizatsiya, xavfsiz API lar va CSP dan iborat ko'p qatlamli tizim.",
    [['HTML matnida', 'escapeHtml yoki React avtomatik kodlashi.'], ['Boy matnda (rich text)', 'DOMPurify bilan sanitizatsiya.'], ['Redirect larda', "faqat o'z origin ga ruxsat."]],
    "Kodlash kontekstga bog'liq: HTML, atribut, URL va JS uchun turlicha.",
    [["Sanitizatsiyani regex bilan yozish.", "Sinovdan o'tgan kutubxona.", "Regex ni chetlab o'tish oson."], ["dangerouslySetInnerHTML ni tozalamasdan ishlatish.", "Avval DOMPurify.sanitize.", "React himoyasi o'chadi."]],
  ),
  5: E(
    "CSRF — boshqa sayt foydalanuvchi brauzeri orqali uning cookie lari bilan sizning serveringizga so'rov yuborishi.",
    [["Pul o'tkazish va sozlamalarda", 'CSRF token.'], ['Sessiya cookie sida', 'SameSite=Lax yoki Strict.'], ['API da', 'Origin va Sec-Fetch-Site tekshiruvi.']],
    "GET hech qachon holatni o'zgartirmasin.",
    [["GET bilan o'chirish yoki o'zgartirish.", "POST/DELETE ishlating.", "Rasm tegi ham GET yuboradi."], ["CORS CSRF dan himoya qiladi deb o'ylash.", "Token yoki SameSite qo'shing.", "So'rov baribir serverga yetib boradi."]],
  ),
  6: E(
    "Clickjacking — sahifangizni ko'rinmas iframe ga joylab foydalanuvchini aldab bosdirish. CSP — brauzerga qaysi manbalarga ruxsat borligini aytuvchi siyosat.",
    [['Iframe dan himoyada', "frame-ancestors 'none'."], ['XSS ta\'sirini kamaytirishda', "script-src 'self' va nonce."], ['Sinov bosqichida', 'Content-Security-Policy-Report-Only.']],
    "CSP ni avval Report-Only rejimida yoqing.",
    [["'unsafe-inline' qo'shib CSP ni ishlatish.", "Nonce yoki hash.", "Inline XSS yana ishlaydi."], ["frame-ancestors ni meta tegga yozish.", "HTTP sarlavhada yuboring.", "Meta da bu direktiva e'tiborsiz."]],
  ),
  7: E(
    "Cookie va token xavfsizligi — sessiya yoki JWT ni o'g'irlanishdan va soxtalashtirishdan himoya qilish: HttpOnly, Secure, SameSite, qisqa muddat.",
    [['Sessiya cookie sida', 'HttpOnly; Secure; SameSite=Lax.'], ['SPA da access token', "xotirada, refresh token — HttpOnly cookie."], ['JWT tekshiruvida', 'algoritm va exp.']],
    "JWT shifrlanmagan — payload ga sir yozmang.",
    [["Tokenni localStorage da saqlash.", "Xotira yoki HttpOnly cookie.", "XSS uni darhol o'g'irlaydi."], ["JWT ni frontendda dekodlab, ishonish.", "Imzoni serverda tekshiring.", "Payload ni har kim o'zgartira oladi."]],
  ),
  8: E(
    "OWASP Top 10 — veb ilovalardagi eng ko'p uchraydigan xavf toifalari ro'yxati. Dependency xavfsizligi — tashqi paketlar orqali keladigan xavflarni nazorat qilish.",
    [['Har PR da', 'npm audit va Dependabot.'], ['CDN skriptlarida', 'integrity (SRI).'], ['API da', "har so'rovda ruxsatni serverda tekshirish."]],
    "Frontenddagi tekshiruv — qulaylik, xavfsizlik serverda.",
    [["Tugmani yashirish bilan ruxsatni cheklash.", "Serverda ham tekshiring.", "So'rovni qo'lda yuborish mumkin."], ["Lock faylni commit qilmaslik.", "package-lock.json ni saqlang va npm ci.", "Har o'rnatishda boshqa versiya kelishi mumkin."]],
  ),
};
