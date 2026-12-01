// TypeScript, lessons 1-4. English terms are followed by their Uzbek translation in parentheses.
module.exports = ({ lesson, ch, fill, order }) => {
  /* 1 */
  lesson({
    title: 'TS va kompilyator',
    intro: "TypeScript nima uchun kerak, tsc qanday ishlaydi, tsconfig va strict rejim.",
    theory: {
      analogy: { icon: '📐', title: 'Chizma va qurilish', text: "JavaScript — darhol qurilayotgan uy: xato devor qulaganda bilinadi. TypeScript — qurilishdan oldingi chizma tekshiruvi: eshik devorga sig'masa, buni qog'ozdayoq ko'rasiz. Uy (brauzerdagi kod) baribir o'sha g'ishtdan quriladi." },
      sections: [
        { heading: 'TypeScript nima?', text: "TypeScript — JavaScript ustiga qurilgan til: har qanday to'g'ri JS kodi TS uchun ham to'g'ri, ustiga type annotation (tip izohi) qo'shiladi. Brauzer va Node TS ni bevosita bajarmaydi: avval compiler (kompilyator) `tsc` tiplarni tekshiradi, keyin oddiy JavaScript chiqaradi." },
        { code: { lang: 'ts', text: "function total(price: number, count: number): number {\n  return price * count;\n}\n\ntotal(5000, '3'); // Xato: string number ga mos emas\n// Chiqqan JS:  function total(price, count) { return price * count; }" } },
        { heading: 'Type erasure (tiplarning o\'chirilishi)', text: "Kompilyatsiyada barcha tiplar o'chib ketadi. Shuning uchun tiplar faqat compile time (kompilyatsiya vaqti) da yordam beradi: runtime (bajarilish vaqti) da `typeof x === 'User'` degan tekshiruv yo'q, serverdan kelgan JSON ni TS o'zi tekshirmaydi." },
        { heading: 'tsc va tsconfig.json', text: "`npx tsc --init` loyiha ildizida `tsconfig.json` yaratadi. Muhim sozlamalar: `target` — qaysi JS versiyasiga chiqarish (masalan ES2022), `module` — import/export shakli, `lib` — qaysi tayyor tiplar bor (DOM, ES2022), `outDir` — natija papkasi, `noEmit` — faqat tekshirish, fayl yozmaslik." },
        { code: { lang: 'json', text: '{\n  "compilerOptions": {\n    "target": "ES2022",\n    "module": "ESNext",\n    "strict": true,\n    "noEmit": true\n  },\n  "include": ["src"]\n}' } },
        { heading: 'strict rejim', text: "`\"strict\": true` bir nechta tekshiruvni birga yoqadi. Eng muhimlari: `noImplicitAny` — tipini aniqlab bo'lmagan parametr xato beradi; `strictNullChecks` — `null` va `undefined` boshqa tiplarga avtomatik kirmaydi, shuning uchun `user.name` dan oldin user borligini tekshirishga majbur bo'lasiz. Yangi loyihada doim strict yoqing." },
        { heading: 'Vite va esbuild tip tekshirmaydi', text: "Vite, esbuild, Babel TS ni juda tez JS ga aylantiradi, lekin tiplarni tekshirmaydi (transpile only — faqat aylantirish). Shuning uchun loyihada alohida `tsc --noEmit` buyrug'i (masalan `npm run typecheck` yoki build dan oldin) bo'lishi kerak." },
        { callout: { kind: 'warn', text: "Tip xatosi bo'lsa ham `tsc` odatda JS faylni baribir yozadi (`noEmitOnError` yoqilmagan bo'lsa). Xato — ogohlantirish emas, uni tuzatish kerak." } },
      ],
      recap: ["TS = JS + tiplar; brauzer faqat JS ni bajaradi.", "Tiplar kompilyatsiyada o'chadi, runtime da yo'q.", "tsconfig: target, module, lib, strict, noEmit.", "Vite tiplarni tekshirmaydi — tsc --noEmit kerak."],
    },
    defs: [
      ['Compiler (kompilyator)', "kodni tekshirib, boshqa ko'rinishga (bu yerda JS ga) o'giruvchi dastur; TS da u `tsc`."],
      ['Type annotation (tip izohi)', "o'zgaruvchi yoki parametrdan keyin `: number` kabi yozilgan tip."],
      ['Compile time (kompilyatsiya vaqti)', "kod hali ishga tushmagan, tekshirilayotgan payt."],
      ['Runtime (bajarilish vaqti)', "kod brauzer yoki Node da ishlayotgan payt."],
    ],
    life: [['🛂', 'Aeroportdagi nazorat', "Chamadon samolyotga chiqishdan oldin tekshiriladi, havoda emas. TS ham xatoni foydalanuvchiga yetmasdan, kod yozilayotgan paytda ushlaydi."]],
    practice: [{ title: 'Birinchi loyiha', text: "`npm init -y`, `npm i -D typescript`, `npx tsc --init` qiling, `src/index.ts` ga noto'g'ri tipli chaqiruv yozib `npx tsc` xatosini o'qing." }, { title: 'Strict farqi', text: "`strict` ni o'chirib-yoqib, parametri tipsiz funksiya uchun qanday xato chiqishini solishtiring." }],
    items: [
      ch("TypeScript kodi brauzerda qanday ishlaydi?", "Avval JS ga kompilyatsiya qilinadi", ["Brauzer TS ni o'zi bajaradi", "Maxsus TS plagini kerak bo'ladi", "Faqat Node.js da ishlay oladi"], "Brauzer faqat JavaScript ni tushunadi; tiplar kompilyatsiyada o'chadi."),
      ch("Quyidagi kod kompilyatsiyadan keyin qanday JS bo'ladi?", "function f(a) { return a * 2; }", ["function f(a: number) { return a * 2; }", "function f(a /* number */) { return a * 2; }", "function f(number a) { return a * 2; }"], "Type erasure: tip izohlari butunlay olib tashlanadi.", "function f(a: number): number {\n  return a * 2;\n}"),
      ch("Serverdan `{ age: '20' }` keldi, kodda `age: number` deb yozilgan. Nima bo'ladi?", "TS buni runtime da ushlamaydi", ["fetch avtomatik xato tashlaydi", "TS satrni songa o'zi aylantiradi", "Kompilyator bu JSON ni oldindan ko'radi"], "Tiplar runtime da yo'q; tashqi ma'lumotni alohida tekshirish kerak (keyinroq Zod)."),
      ch("`noImplicitAny` nimani taqiqlaydi?", "Tipi aniqlanmagan parametrlarni", ["any so'zini qo'lda yozishni", "Funksiyadan qiymat qaytarmaslikni", "Har qanday null qiymatni"], "Parametr tipini TS chiqara olmasa, u jim `any` bo'lib qolmasin deb xato beradi."),
      ch("`strictNullChecks` yoqilganda qaysi kod xato beradi?", "let s: string = null;", ["let s: string | null = null;", "let s = 'a'; s = 'b';", "let s: string | undefined;"], "null endi string ichiga kirmaydi, uni union da aniq yozish kerak."),
      ch("Vite bilan yig'ilgan loyihada tip xatosi bor, lekin sayt ochildi. Nega?", "Vite tiplarni tekshirmaydi", ["Vite xatoni o'zi tuzatib qo'yadi", "Brauzer xatoni yashiradi", "Tip xatolari faqat testda chiqadi"], "esbuild faqat aylantiradi; tekshiruv uchun `tsc --noEmit` ishlatiladi."),
      ch("tsconfig dagi `target` nima belgilaydi?", "Chiqadigan JS versiyasini", ["Qaysi papkani tekshirishni", "Qaysi brauzerda ochishni", "Kodning muallifini"], "Masalan ES5 da class lar funksiyaga aylantiriladi, ES2022 da o'zgarmaydi."),
      ch("`noEmit: true` qachon foydali?", "Faqat tekshirish kerak bo'lganda", ["Faylni tezroq yozish uchun", "Xatolarni yashirish uchun", "Kodni kichraytirish uchun"], "JS ni Vite yoki boshqa vosita chiqaradi, tsc esa faqat tiplarni tekshiradi."),
      ch("`lib: [\"ES2022\"]` bo'lib, `\"DOM\"` yo'q. `document.title` ga nima bo'ladi?", "document topilmadi degan xato", ["Hammasi odatdagidek ishlaydi", "document any bo'lib qoladi", "Faqat runtime da xato chiqadi"], "lib tayyor tiplar to'plamini tanlaydi; DOM tiplari bo'lmasa document noma'lum."),
      fill("Faqat tiplarni tekshirib, JS fayl yozmaydigan buyruq: `npx tsc --____`", 'noEmit', "`tsc --noEmit` CI va build oldidan tez tekshiruv uchun ishlatiladi.", ['noemit']),
      order("TS loyihani noldan boshlash tartibi", ["npm i -D typescript", "npx tsc --init", "src/index.ts yozish", "npx tsc bilan tekshirish"], "Avval paket, keyin sozlama, keyin kod va tekshiruv."),
    ],
  });

  /* 2 */
  lesson({
    title: 'Asosiy tiplar',
    intro: "Inference va annotation, primitivlar, massiv va tuple, any, unknown, never, void.",
    theory: {
      analogy: { icon: '🏷️', title: "Qutiga yorliq", text: "Inference — siz qutiga olma solasiz, TS o'zi \"olma\" deb yorliq yopishtiradi. Annotation — yorliqni oldindan o'zingiz yopishtirasiz. `any` — yorliqni yirtib tashlash: endi qutiga nima tushsa ham hech kim tekshirmaydi." },
      sections: [
        { heading: 'Inference (tipni o\'zi chiqarish)', text: "TS qiymatga qarab tipni o'zi aniqlaydi: `let count = 0` — number. Shuning uchun har joyga tip yozish shart emas. Annotation kerak joylar: funksiya parametrlari, bo'sh boshlanadigan o'zgaruvchilar (`let list: string[] = []`) va eksport qilinadigan funksiya natijasi." },
        { heading: 'Literal tip va widening (kengayish)', text: "`const role = 'admin'` ning tipi — aynan `'admin'` (literal type — aniq qiymat tipi), chunki const o'zgarmaydi. `let role = 'admin'` esa `string` bo'ladi: let keyin boshqa satr olishi mumkin, tip kengayadi." },
        { code: { lang: 'ts', text: "const a = 'admin';   // tip: 'admin'\nlet b = 'admin';     // tip: string\nlet ids: number[] = [];\nconst pair: [string, number] = ['Ali', 20]; // tuple" } },
        { heading: 'Massiv va tuple', text: "`number[]` yoki `Array<number>` — istalgan uzunlikdagi bir xil tipli ro'yxat. Tuple (qat'iy tartibli massiv) — uzunligi va har o'rindagi tipi aniq: `[string, number]`. `readonly string[]` — o'zgartirib bo'lmaydigan massiv (`push` yo'q)." },
        { heading: 'any va unknown', text: "`any` tekshiruvni o'chiradi: `x.foo.bar()` ham xato bermaydi va xato runtime da chiqadi. `unknown` — \"nimaligini bilmayman\": unga istalgan qiymat sig'adi, lekin ishlatishdan oldin tekshirish majbur (`typeof x === 'string'`). Tashqi ma'lumot uchun doim `unknown`." },
        { heading: 'void va never', text: "`void` — funksiya foydali qiymat qaytarmaydi (`console.log` kabi). `never` — qiymat umuman bo'lmaydi: doim `throw` qiladigan yoki cheksiz ishlaydigan funksiya, yoki hamma variant tekshirib bo'lingandan keyin qolgan \"bo'sh\" holat." },
        { code: { lang: 'ts', text: "function fail(msg: string): never {\n  throw new Error(msg);\n}\nfunction parse(raw: unknown) {\n  if (typeof raw === 'string') return raw.trim(); // bu yerda raw: string\n  return '';\n}" } },
        { callout: { kind: 'tip', text: "`any` yozmoqchi bo'lsangiz, avval `unknown` ni sinab ko'ring. U ham hamma narsani qabul qiladi, lekin xavfsiz." } },
      ],
      recap: ["Inference ko'p ishni o'zi qiladi; parametrlarga tip yozing.", "const — literal tip, let — kengaygan tip.", "Tuple — uzunligi va tartibi aniq massiv.", "unknown — xavfsiz any; never — qiymati yo'q tip."],
    },
    defs: [
      ['Inference (tipni avtomatik aniqlash)', "TS ning tipni qiymatdan o'zi chiqarishi."],
      ['Literal type (aniq qiymat tipi)', "bitta aniq qiymatdan iborat tip: `'admin'`, `42`, `true`."],
      ['Tuple (qat\'iy tartibli massiv)', "har o'rnining tipi va soni belgilangan massiv."],
      ['unknown (noma\'lum tip)', "istalgan qiymatni oladi, lekin tekshirmasdan ishlatib bo'lmaydi."],
    ],
    life: [['📦', 'Pochta posilkasi', "Ichida nima borligi yozilmagan posilka — `unknown`: ochib ko'rmaguncha ishlatmaysiz. `any` esa yozuvsiz posilkani tekshirmay iste'molga berishdek."]],
    practice: [{ title: 'Hover qiling', text: "Muharrirda `const x = [1, 'a']` va `const y = [1, 'a'] as const` ustiga sichqoncha olib boring, chiqqan tiplarni solishtiring." }, { title: 'any ni tozalash', text: "Eski JS faylni .ts ga o'zgartiring va har bir `any` ni aniq tip yoki `unknown` bilan almashtiring." }],
    items: [
      ch("`let status = 'ok';` — status ning tipi?", 'string', ["'ok'", 'any', 'unknown'], "let bilan literal kengayadi (widening)."),
      ch("`const status = 'ok';` — status ning tipi?", "'ok'", ['string', 'any', 'unknown'], "const o'zgarmaydi, shuning uchun aniq literal tip qoladi."),
      ch("`let list = [];` strict rejimda keyin `list.push(1)` qilsangiz list nima bo'ladi?", 'number[]', ['never[]', 'any (xato bilan)', 'unknown[]'], "Bo'sh massiv strict da `any[]` ga o'xshab boshlanib, push lardan keyin number[] ga aylanadi. Lekin aniq yozish yaxshiroq: `let list: number[] = []`."),
      ch("Qaysi biri xato beradi?", "const v: unknown = 5; v.toFixed();", ["const v: any = 5; v.toFixed();", "const v: number = 5; v.toFixed();", "const v = 5; v.toFixed();"], "unknown ni tekshirmasdan ishlatib bo'lmaydi; any esa jim o'tkazib yuboradi."),
      ch("Qaysi funksiyaning qaytish tipi `never`?", "Doim xato tashlaydigan funksiya", ["Hech narsa qaytarmaydigan funksiya", "undefined qaytaradigan funksiya", "Promise qaytaradigan funksiya"], "never — funksiya oxiriga hech qachon yetib kelmaydi. Hech narsa qaytarmaslik — void."),
      ch("`const p: [string, number] = ['Ali', 20];` — `p[2]` ga nima bo'ladi?", "Kompilyatsiya xatosi", ['undefined qaytadi, xato yo\'q', "string | number bo'ladi", "Runtime da xato chiqadi"], "Tuple uzunligi 2; uchinchi indeks yo'q."),
      ch("`readonly number[]` bilan nima qilib bo'lmaydi?", "push bilan element qo'shib", ["Elementlarini o'qib", "map bilan yangi massiv olib", "length ni bilib"], "readonly massivda o'zgartiruvchi metodlar yo'q."),
      ch("JSON.parse natijasini qaysi tip bilan olish xavfsizroq?", 'unknown', ['any', 'object', 'never'], "unknown tekshirishga majbur qiladi."),
      ch("Bu funksiyaning qaytish tipini TS nima deb chiqaradi?", 'void', ['undefined', 'never', 'any'], "return yo'q — void.", "function log(msg: string) {\n  console.log(msg);\n}"),
      fill("`string` massivining ikkinchi yozilish usuli: `Array<____>`", 'string', "`string[]` va `Array<string>` bir xil.", ['String']),
      fill("Ism (satr) va yosh (son) juftligi uchun tuple tipini yozing.", '[string, number]', "Tuple kvadrat qavsda, tartib muhim.", ['[string,number]']),
    ],
  });

  /* 3 */
  lesson({
    title: 'Obyekt tiplari',
    intro: "type va interface, optional va readonly xususiyatlar, index signature, structural typing.",
    theory: {
      analogy: { icon: '📋', title: "Anketa shakli", text: "Obyekt tipi — anketa: qaysi bandlar majburiy, qaysilari ixtiyoriy (`?`), qaysilarini keyin o'zgartirib bo'lmaydi (`readonly`). Anketani to'ldirgan har qanday odam qabul qilinadi — kimligi emas, bandlari muhim." },
      sections: [
        { heading: 'type alias va interface', text: "Obyekt shaklini ikki usulda nomlash mumkin: `type User = { name: string }` (type alias — tip taxallusi) yoki `interface User { name: string }`. Obyektlar uchun ikkalasi deyarli bir xil. type union, tuple, primitiv uchun ham ishlaydi; interface esa `extends` bilan kengayadi va bir xil nom bilan qayta e'lon qilinsa qo'shilib ketadi (declaration merging — e'lonlarning qo'shilishi)." },
        { code: { lang: 'ts', text: "interface User {\n  readonly id: number;\n  name: string;\n  email?: string;          // ixtiyoriy\n}\ninterface Admin extends User {\n  permissions: string[];\n}\ntype Point = { x: number; y: number };" } },
        { heading: 'Optional va readonly', text: "`email?: string` — maydon bo'lmasligi mumkin, uning tipi aslida `string | undefined`. Ishlatishdan oldin tekshirasiz: `user.email?.toLowerCase()`. `readonly id` — yaratilgandan keyin `user.id = 5` xato beradi (lekin bu faqat tip darajasida, runtime muzlatish emas)." },
        { heading: 'Index signature (kalit imzosi)', text: "Kalitlari oldindan noma'lum lug'at uchun: `{ [word: string]: number }` — istalgan satr kalit, qiymati son. `Record<string, number>` ham xuddi shu. Ehtiyot: `scores['yoq']` ham number deb ko'rinadi, garchi undefined bo'lsa ham." },
        { heading: 'Structural typing (shakl bo\'yicha moslik)', text: "TS da tip nomi emas, shakli muhim: `{ x, y, z }` obyekti `Point` kutilgan joyga beriladi, chunki unda x va y bor. Lekin obyekt literalini to'g'ridan-to'g'ri bersangiz, ortiqcha maydon xato beradi (excess property check — ortiqcha maydon tekshiruvi): bu imlo xatolarini ushlaydi." },
        { code: { lang: 'ts', text: "function draw(p: Point) {}\nconst p3 = { x: 1, y: 2, z: 3 };\ndraw(p3);                    // OK: shakl mos\ndraw({ x: 1, y: 2, z: 3 });  // Xato: z ortiqcha" } },
        { callout: { kind: 'tip', text: "Qaysini tanlash: jamoa qoidasiga amal qiling. Ko'p loyihalar obyekt shakllari uchun interface, qolgan hamma narsa (union, funksiya tipi) uchun type ishlatadi." } },
      ],
      recap: ["type va interface obyekt uchun deyarli bir xil.", "? — ixtiyoriy, readonly — qayta yozib bo'lmaydi.", "Index signature — noma'lum kalitli lug'at.", "Shakl muhim, nom emas; literalda ortiqcha maydon xato."],
    },
    defs: [
      ['Type alias (tip taxallusi)', "`type` bilan har qanday tipga berilgan nom."],
      ['Interface (interfeys)', "obyekt shaklini tasvirlovchi e'lon; extends va qo'shilishni qo'llaydi."],
      ['Index signature (kalit imzosi)', "`[key: string]: T` — istalgan kalit uchun qiymat tipi."],
      ['Structural typing (shakl bo\'yicha tiplash)', "moslik tip nomiga emas, maydonlariga qarab aniqlanadi."],
    ],
    life: [['🔌', 'Rozetka', "Vilkaning qaysi zavodda ishlanganini rozetka so'ramaydi — shakli mos kelsa ishlaydi. Structural typing ham shunday."]],
    practice: [{ title: 'Model', text: "Do'kon uchun `Product`, `CartItem` va `Order` interfeyslarini yozing: id lar readonly, chegirma ixtiyoriy." }, { title: 'Lug\'at', text: "So'z → necha marta uchragani lug'ati uchun index signature li tip yozing va matndagi so'zlarni sanang." }],
    items: [
      ch("Qaysi birini faqat `type` bilan yozish mumkin?", "type Id = string | number;", ["interface Id { value: string }", "interface Id extends Base {}", "interface Id { [k: string]: number }"], "Union ni interface bilan e'lon qilib bo'lmaydi."),
      ch("Bir xil nomli ikkita `interface Box` e'lon qilinsa nima bo'ladi?", "Maydonlari qo'shilib ketadi", ["Ikkinchisi birinchisini o'chiradi", "Duplicate identifier xatosi", "Faqat birinchisi ishlaydi"], "Declaration merging; type alias da esa bu xato."),
      ch("`email?: string` maydonining tipi aslida qanday?", 'string | undefined', ['string', 'string | null', 'any'], "Optional maydon undefined bo'lishi mumkin."),
      ch("Quyidagi kodda qayerda xato chiqadi?", "u.id = 2 qatorida", ["u yaratilgan qatorda", "u.name = 'B' qatorida", "Xato chiqmaydi"], "readonly maydonni qayta yozib bo'lmaydi.", "interface U { readonly id: number; name: string }\nconst u: U = { id: 1, name: 'A' };\nu.name = 'B';\nu.id = 2;"),
      ch("Nega bu qator xato beradi?", "Obyekt literalida ortiqcha maydon", ["Point da z bo'lishi shart", "draw faqat massiv oladi", "y maydoni yetishmaydi"], "Excess property check faqat to'g'ridan-to'g'ri literalda ishlaydi.", "type Point = { x: number; y: number };\nfunction draw(p: Point) {}\ndraw({ x: 1, y: 2, z: 3 });"),
      ch("Bu ikkinchi chaqiruv nega xato bermaydi?", "Ortiqcha maydon tekshiruvi o'zgaruvchiga ishlamaydi", ["z maydoni o'chirib yuboriladi", "draw any qabul qiladi", "TS uni ko'rmay qoladi"], "Shakl mos: x va y bor. Ortiqcha maydon faqat literalda xato.", "const p = { x: 1, y: 2, z: 3 };\ndraw(p);"),
      ch("`const s: { [k: string]: number } = {};` bo'lsa `s.abc` ning tipi?", 'number', ['number | undefined', 'undefined', 'unknown'], "Index signature har qanday kalitga number deydi (noUncheckedIndexedAccess yoqilmagan bo'lsa)."),
      ch("`interface Admin extends User` nimani bildiradi?", "Admin da User ning hamma maydoni bor", ["Admin User dan meros oladigan class", "User ichiga Admin maydonlari qo'shiladi", "Admin faqat User maydonlarini oladi"], "extends — shaklni kengaytirish; class emas."),
      ch("`readonly` maydon runtime da nimani kafolatlaydi?", "Hech narsani, faqat tip tekshiruvi", ["Object.freeze qilib qo'yadi", "Qiymatni nusxalab saqlaydi", "Maydonni yashiradi"], "Tiplar o'chadi; runtime himoya kerak bo'lsa Object.freeze."),
      fill("`{ [key: string]: number }` ning qisqa utility shakli: `Record<string, ____>`", 'number', "Record<K, V> — K kalitli, V qiymatli obyekt.", []),
      order("`User` interfeysini yozing", ['interface', 'User', '{', 'name: string;', '}'], "interface nom { maydonlar }."),
    ],
  });

  /* 4 */
  lesson({
    title: 'Union va intersection',
    intro: "`|` va `&` operatorlari, literal union lar, as const va obyektlar birlashmasi.",
    theory: {
      analogy: { icon: '🔀', title: "Yo u, yo bu — ham u, ham bu", text: "Union — \"choy YOKI qahva\" menyusi: kelgan ichimlik ikkisidan biri, qaysi ekanini ko'rmaguncha shakar sololmaysiz. Intersection — \"haydovchi VA tibbiyot xodimi\" talabi: odamda ikkala guvohnoma ham bo'lishi kerak." },
      sections: [
        { heading: 'Union (birlashma) tip', text: "`string | number` — qiymat ikkisidan biri. Unda faqat HAMMA variantlarda bor narsani ishlatsa bo'ladi: `x.toString()` OK, `x.toUpperCase()` esa xato, chunki number da yo'q. Aniq variantni ishlatish uchun avval tekshirasiz (narrowing — keyingi dars)." },
        { heading: 'Literal union lar', text: "`type Size = 'sm' | 'md' | 'lg'` — enum ga yengil alternativa. Funksiya faqat shu uch satrdan birini qabul qiladi, muharrir avtomatik taklif beradi, imlo xatosi kompilyatsiyada ushlanadi." },
        { code: { lang: 'ts', text: "type Size = 'sm' | 'md' | 'lg';\nfunction pad(s: Size) {}\npad('md');   // OK\npad('xl');   // Xato\n\nconst SIZES = ['sm', 'md', 'lg'] as const;\ntype Size2 = (typeof SIZES)[number]; // 'sm' | 'md' | 'lg'" } },
        { heading: 'as const', text: "`as const` qiymatni eng tor tipda muzlatadi: satrlar literal, massiv readonly tuple, obyekt maydonlari readonly bo'ladi. Shu ro'yxatdan union olish mumkin: `(typeof SIZES)[number]` — runtime ro'yxat va tip bitta joyda yashaydi." },
        { heading: 'Intersection (kesishma) tip', text: "`A & B` — qiymatda A ning ham, B ning ham hamma maydoni bor. Mixin va kengaytirish uchun: `type Staff = Person & { salary: number }`. Agar bir xil maydon ikki xil tipda bo'lsa (`{ id: string } & { id: number }`), id ning tipi `string & number`, ya'ni `never` — bunday qiymat yasab bo'lmaydi." },
        { code: { lang: 'ts', text: "type Person = { name: string };\ntype Timestamps = { createdAt: Date };\ntype Post = Person & Timestamps & { title: string };" } },
        { callout: { kind: 'warn', text: "Nom aldamasin: union qiymatlar to'plamini KENGAYTIRADI, lekin ishlatsa bo'ladigan maydonlarni KAMAYTIRADI. Intersection esa aksincha." } },
      ],
      recap: ["A | B — biri; faqat umumiy narsani ishlatish mumkin.", "Literal union — enum ning yengil o'rnini bosuvchi.", "as const + typeof X[number] — ro'yxatdan union.", "A & B — ikkalasining hamma maydoni; ziddiyat never beradi."],
    },
    defs: [
      ['Union type (birlashma tipi)', "`A | B`: qiymat bir nechta tipdan biri."],
      ['Intersection type (kesishma tipi)', "`A & B`: qiymat bir vaqtda hamma tiplarga mos."],
      ['as const (o\'zgarmas sifatida)', "qiymatni eng tor, readonly tipda qotiradi."],
    ],
    life: [['🚦', 'Svetofor', "Svetofor holati `'qizil' | 'sariq' | 'yashil'` — boshqa rang bo'lishi mumkin emas. Literal union xuddi shunday cheklov."]],
    practice: [{ title: 'Tugma', text: "Tugma uchun `variant: 'primary' | 'ghost' | 'danger'` va `size` literal union larini yozing, noto'g'ri qiymat berib xatoni ko'ring." }, { title: 'Ro\'yxatdan tip', text: "Rollar ro'yxatini `as const` bilan yozib, undan `Role` tipini chiqaring." }],
    items: [
      ch("`function f(x: string | number)` ichida qaysi biri xato beradi?", 'x.toUpperCase()', ['x.toString()', 'String(x)', 'console.log(x)'], "toUpperCase faqat string da bor; union da faqat umumiy metodlar."),
      ch("`type A = { id: string } & { id: number }` da `id` ning tipi?", 'never', ['string | number', 'string', 'unknown'], "Ham string, ham number bo'lgan qiymat yo'q."),
      ch("`const SIZES = ['sm', 'md'] as const;` — SIZES ning tipi?", "readonly ['sm', 'md']", ['string[]', "('sm' | 'md')[]", 'readonly string[]'], "as const: readonly tuple va literal elementlar."),
      ch("Ro'yxatdan union olish: `(typeof SIZES)[____]`", 'number', ['string', 'keyof', 'length'], "Massivni istalgan son indeks bilan o'qish — barcha elementlar tipi."),
      ch("`type T = 'a' | 'b'` bo'lsa, qaysi qiymat T ga mos?", "'a'", ["'c'", "'ab'", 'string'], "Faqat sanab o'tilgan literal lar."),
      ch("`type Staff = Person & { salary: number }` dagi qiymatda nimalar bo'lishi shart?", "Person maydonlari va salary", ["Faqat salary maydoni", "Person yoki salary dan biri", "Faqat Person maydonlari"], "Intersection — hammasi birga."),
      ch("`let x: string | null` ga qaysi qiymatni berib bo'lmaydi?", 'undefined', ['null', "''", "'0'"], "strictNullChecks da null va undefined alohida tiplar."),
      ch("Nima uchun bu chaqiruv xato?", "'xl' Size ichida yo'q", ["pad faqat son qabul qiladi", "Satr as const bo'lishi shart", "Literal union funksiyada ishlamaydi"], "Literal union imlo va noto'g'ri qiymatni ushlaydi.", "type Size = 'sm' | 'md' | 'lg';\nfunction pad(s: Size) {}\npad('xl');"),
      ch("`as const` qo'yilmagan `const cfg = { mode: 'dark' }` da `cfg.mode` tipi?", 'string', ["'dark'", "readonly 'dark'", 'unknown'], "Obyekt maydonlari o'zgarishi mumkin, shuning uchun literal kengayadi."),
      fill("Ikki tipning birini bildiruvchi operator belgisini yozing.", '|', "`A | B` — union.", []),
      fill("Ikki tipni birlashtirib, hamma maydonni talab qiluvchi operator belgisi.", '&', "`A & B` — intersection.", []),
    ],
  });
};
