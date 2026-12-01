// TypeScript, lessons 5-8.
module.exports = ({ lesson, ch, fill, order }) => {
  /* 5 */
  lesson({
    title: 'Narrowing',
    intro: "Union ni tekshiruvlar bilan toraytirish: typeof, in, instanceof, tenglik, truthiness va control flow.",
    theory: {
      analogy: { icon: '🔦', title: "Qorong'i xonada chiroq", text: "Union — qorong'i xona: ichida mushuk ham, it ham bo'lishi mumkin. `typeof` yoki `in` tekshiruvi chiroq yoqadi — shu `if` ichida TS kim turganini aniq biladi va unga mos metodlarni ruxsat beradi." },
      sections: [
        { heading: 'Narrowing (toraytirish) nima?', text: "TS kodning oqimini kuzatadi (control flow analysis — boshqaruv oqimi tahlili): `if (typeof x === 'string')` ichida x — string, `else` da esa qolgan variantlar. Tekshiruv runtime da bajariladigan oddiy JS, TS esa undan tip xulosasini chiqaradi." },
        { code: { lang: 'ts', text: "function len(x: string | string[] | null) {\n  if (x === null) return 0;          // tenglik\n  if (typeof x === 'string') return x.length; // x: string\n  return x.length;                   // x: string[]\n}" } },
        { heading: 'typeof va truthiness', text: "`typeof` qaytaradigan satrlar: 'string', 'number', 'boolean', 'bigint', 'symbol', 'undefined', 'object', 'function'. Diqqat: `typeof null === 'object'`. Truthiness (rost-yolg'onlik) tekshiruvi `if (s)` null va undefined ni olib tashlaydi, lekin `''` va `0` ni ham — bu ko'pincha xato manbai." },
        { heading: 'in va instanceof', text: "`'swim' in animal` — obyektda shu kalit borligi bo'yicha toraytiradi (shakli farq qiluvchi obyektlar uchun). `err instanceof Error` — class nusxasi ekanini tekshiradi; class lar va Date, Map kabi tayyor obyektlar uchun." },
        { code: { lang: 'ts', text: "type Fish = { swim(): void };\ntype Bird = { fly(): void };\nfunction move(a: Fish | Bird) {\n  if ('swim' in a) a.swim();\n  else a.fly();\n}\ntry { /* ... */ } catch (e) {\n  if (e instanceof Error) console.log(e.message); // e: unknown -> Error\n}" } },
        { heading: 'Erta qaytish va qayta berish', text: "`if (!user) return;` dan keyingi kodda user endi null emas. O'zgaruvchiga yangi qiymat berilsa, TS uning tipini qaytadan hisoblaydi. Lekin callback ichida (masalan `setTimeout(() => x.length)`) toraytirish saqlanmasligi mumkin, chunki x o'zgarib ulgurishi mumkin — `let` o'rniga `const` yordam beradi." },
        { callout: { kind: 'warn', text: "`catch (e)` dagi e strict rejimda `unknown`. `e.message` dan oldin `e instanceof Error` tekshiring." } },
      ],
      recap: ["Oddiy JS tekshiruvi = TS uchun tip ma'lumoti.", "typeof null — 'object'; if (x) 0 va '' ni ham chiqaradi.", "in — kalit bo'yicha, instanceof — class bo'yicha.", "Erta return dan keyin tip torayadi."],
    },
    defs: [
      ['Narrowing (toraytirish)', "tekshiruvdan keyin keng tipning aniqroq qismiga o'tish."],
      ['Control flow analysis (boshqaruv oqimi tahlili)', "TS ning if/return/throw ga qarab har nuqtadagi tipni hisoblashi."],
      ['Truthiness (rost-yolg\'onlik)', "qiymatning if ichida true yoki false deb qaralishi."],
    ],
    life: [['🧪', 'Laborant', "Noma'lum suyuqlikni qog'oz bilan tekshirib, kislota ekanini bilgandan keyingina unga mos idishni olasiz."]],
    practice: [{ title: 'Formatlash', text: "`format(v: string | number | Date)` yozing: har tip uchun boshqacha matn qaytarsin." }, { title: 'Xatoni o\'qish', text: "try/catch ichida `e` ni `instanceof Error` va `typeof e === 'string'` bilan toraytirib, foydalanuvchiga matn chiqaring." }],
    items: [
      ch("`typeof null` nimani qaytaradi?", "'object'", ["'null'", "'undefined'", "'unknown'"], "JS ning eski xususiyati; null ni `=== null` bilan tekshiring."),
      ch("Bu funksiya `count = 0` da nima qaytaradi?", "yo'q", ["0 ta", "undefined", "Xato beradi"], "0 falsy; truthiness tekshiruvi null bilan birga 0 ni ham chiqarib yubordi.", "function label(count: number | null) {\n  if (!count) return \"yo'q\";\n  return count + ' ta';\n}"),
      ch("`if ('fly' in a)` dan keyin a ning tipi?", 'Bird', ['Fish', 'Fish | Bird', 'never'], "Faqat Bird da fly bor.", "type Fish = { swim(): void };\ntype Bird = { fly(): void };\ndeclare const a: Fish | Bird;"),
      ch("`catch (e)` ichida `e.message` nega xato?", "e ning tipi unknown", ["e har doim string", "catch da o'zgaruvchi yo'q", "message faqat Node da bor"], "strict (useUnknownInCatchVariables) da e — unknown."),
      ch("`x: string | number` uchun `else` qismida x tipi qanday?", 'number', ['string', 'string | number', 'never'], "if string ni olib ketdi, qolgani number.", "if (typeof x === 'string') {\n  x.trim();\n} else {\n  x; // ?\n}"),
      ch("Date ekanini tekshirishning to'g'ri usuli?", 'v instanceof Date', ["typeof v === 'date'", "typeof v === 'Date'", "'date' in v"], "typeof Date uchun 'object' qaytaradi."),
      ch("`if (!user) return;` dan keyingi qatorlarda `user: User | null` ning tipi?", 'User', ['User | null', 'null', 'never'], "Erta return null holatini olib tashladi."),
      ch("Qaysi tekshiruv `string | undefined` dagi bo'sh satrni saqlab, faqat undefined ni chiqaradi?", "v !== undefined", ['if (v)', '!!v', 'v.length > 0'], "Truthiness bo'sh satrni ham olib tashlaydi."),
      ch("`typeof x === 'object'` dan keyin `x: string[] | null` ning tipi?", 'string[] | null', ['string[]', 'null', 'object'], "null ham 'object' — u qolib ketadi!"),
      fill("Class nusxasini tekshiruvchi operator: `e ____ Error`", 'instanceof', "instanceof prototip zanjiri bo'yicha tekshiradi.", []),
      order("unknown qiymatdan xavfsiz uzunlik olish", ["if (typeof v === 'string')", 'return v.length;', 'return 0;'], "Avval toraytirish, keyin ishlatish, aks holda zaxira."),
    ],
  });

  /* 6 */
  lesson({
    title: 'Type guards va discriminated unions',
    intro: "O'z tekshiruv funksiyalaringiz (is), umumiy teg maydonli union lar va never bilan to'liq tekshiruv.",
    theory: {
      analogy: { icon: '🏷️', title: "Posilkadagi belgi", text: "Pochta har qutiga `type: 'xat' | 'quti' | 'muzlatilgan'` belgisini yopishtiradi. Saralovchi qutini ochmaydi — belgiga qaraydi. Discriminated union ham shunday: bitta umumiy maydon qaysi variant ekanini aytadi." },
      sections: [
        { heading: 'Custom type guard (o\'z tekshiruv funksiyasi)', text: "Tekshiruv takrorlansa, uni funksiyaga olasiz va qaytish tipini `value is Type` deb yozasiz (type predicate — tip predikati). Funksiya true qaytarsa, chaqirilgan joyda TS qiymatni shu tipga toraytiradi. Tekshiruv to'g'riligiga siz javobgarsiz — TS ichini tekshirmaydi." },
        { code: { lang: 'ts', text: "type User = { id: number; name: string };\nfunction isUser(v: unknown): v is User {\n  return typeof v === 'object' && v !== null\n    && typeof (v as User).id === 'number'\n    && typeof (v as User).name === 'string';\n}\nconst list = data.filter(isUser); // User[]" } },
        { heading: 'Discriminated union (belgili birlashma)', text: "Har variantda bir xil nomli, lekin turli literal qiymatli maydon bo'ladi (odatda `type` yoki `kind`). `switch (s.kind)` har `case` da variantni aniq toraytiradi. Bu holatlarni modellashning eng ishonchli usuli: yuklanish, xato, ma'lumot." },
        { code: { lang: 'ts', text: "type State =\n  | { status: 'loading' }\n  | { status: 'error'; message: string }\n  | { status: 'ok'; data: string[] };\n\nfunction view(s: State) {\n  switch (s.status) {\n    case 'loading': return 'Yuklanmoqda';\n    case 'error': return s.message;     // faqat bu yerda message bor\n    case 'ok': return s.data.join(', ');\n    default: { const never: never = s; return never; }\n  }\n}" } },
        { heading: 'Exhaustiveness check (to\'liqlik tekshiruvi)', text: "`default` da qiymatni `never` ga berish: hamma variant ko'rib chiqilgan bo'lsa, u yerda s — never va kod kompilyatsiya bo'ladi. Ertaga kimdir `{ status: 'empty' }` qo'shsa, shu qator xato beradi va siz unutilgan holatni darhol ko'rasiz." },
        { heading: 'Nega optional maydonlar yomonroq', text: "`{ loading: boolean; error?: string; data?: string[] }` shakli \"loading true va data bor\" kabi mumkin bo'lmagan holatlarga ruxsat beradi. Discriminated union esa faqat haqiqiy holatlarni tasvirlaydi — \"imkonsiz holatni ifodalab bo'lmasin\"." },
        { callout: { kind: 'tip', text: "`Array.filter` ga type guard berilsa, natija massiv ham toraytiriladi: `items.filter((x): x is string => typeof x === 'string')`." } },
      ],
      recap: ["v is T — o'z toraytiruvchi funksiyangiz.", "Umumiy literal maydon — union ni switch bilan ajratish.", "default da never — unutilgan holatni ushlaydi.", "Bitta union > ko'p optional maydon."],
    },
    defs: [
      ['Type guard (tip qo\'riqchisi)', "runtime tekshiruvi bo'lib, TS ga tipni toraytirishni bildiradi."],
      ['Type predicate (tip predikati)', "`v is User` shaklidagi qaytish tipi."],
      ['Discriminated union (belgili birlashma)', "har varianti umumiy literal maydon bilan ajraladigan union."],
      ['Exhaustiveness check (to\'liqlik tekshiruvi)', "barcha variantlar ko'rilganini never orqali kafolatlash."],
    ],
    life: [['🏥', 'Shifoxona qabulxonasi', "Bemorga rangli bilakuzuk taqiladi: qizil — shoshilinch, sariq — kutadi. Har bo'lim faqat rangga qaraydi."]],
    practice: [{ title: 'So\'rov holati', text: "`fetch` holati uchun `idle | loading | error | success` discriminated union yozing va har holatga mos matn qaytaring." }, { title: 'Guard', text: "API javobi uchun `isProduct(v: unknown): v is Product` yozing va massivni filter qiling." }],
    items: [
      ch("`function isStr(v: unknown): v is string` dagi `v is string` nima?", 'Type predicate', ['Type assertion', 'Generic constraint', 'Overload'], "Qaytish tipi o'rnidagi predikat."),
      ch("Type guard funksiyasi noto'g'ri tekshirsa (doim true qaytarsa) nima bo'ladi?", "TS ishonadi, xato runtime da chiqadi", ["TS funksiya ichini tekshirib xato beradi", "Funksiya avtomatik tuzatiladi", "Kompilyatsiya to'xtaydi"], "Predikat — siz bergan va'da; TS uni isbotlamaydi."),
      ch("Bu `case 'error'` ichida nima uchun `s.message` ishlaydi?", "status bo'yicha toraytirilgan", ["message hamma variantda bor", "switch tiplarni o'chiradi", "message any tipda"], "Discriminant maydon variantni aniqladi.", "type State = { status: 'ok'; data: string } | { status: 'error'; message: string };\nswitch (s.status) {\n  case 'error': s.message;\n}"),
      ch("`default: const n: never = s;` qatori qachon xato beradi?", "Bitta variant case da unutilsa", ["Hamma variant ko'rilganda", "switch da return bo'lmasa", "Hech qachon"], "Qolgan variant never ga sig'maydi."),
      ch("Discriminated union uchun qaysi maydon yaxshi belgi bo'ladi?", "kind: 'circle' | 'square'", ['name: string', 'size?: number', 'id: number'], "Belgi turli literal qiymatli umumiy maydon bo'lishi kerak."),
      ch("`[1, 'a', 2].filter((x): x is number => typeof x === 'number')` natijasining tipi?", 'number[]', ['(string | number)[]', 'unknown[]', 'boolean[]'], "filter type guard ni qabul qilib, natijani toraytiradi."),
      ch("Holat uchun qaysi model mumkin bo'lmagan holatlarga yo'l qo'yadi?", "Bir nechta optional maydonli bitta obyekt", ["status bo'yicha belgili union", "Har holat uchun alohida tip", "never bilan tekshirilgan switch"], "`loading: true` va `data` bir vaqtda bo'lib qolishi mumkin."),
      ch("`typeof (v as User).id` dagi `as User` nima uchun kerak?", "unknown da .id ni o'qish uchun", ["v ni User ga aylantirish uchun", "Runtime da tekshiruv uchun", "id ni majburiy qilish uchun"], "as faqat TS ga aytadi; runtime da hech narsa o'zgarmaydi."),
      ch("`if (isUser(x)) {...} else { x }` — else da `x: User | string` ning tipi?", 'string', ['User', 'User | string', 'never'], "Predikat false bo'lsa, User olib tashlanadi."),
      fill("Type predicate ni yakunlang: `function isNum(v: unknown): v __ number`", 'is', "`v is number`.", []),
      fill("Hamma holat ko'rib chiqilganini tekshirish uchun default dagi qiymat qaysi tipga beriladi?", 'never', "Unutilgan variant never ga mos kelmaydi va xato beradi.", []),
    ],
  });

  /* 7 */
  lesson({
    title: 'Funksiya tiplari',
    intro: "Parametr va natija tiplari, optional va default parametrlar, funksiya tipi, overload lar va this.",
    theory: {
      analogy: { icon: '🔧', title: "Asbobning pasporti", text: "Funksiya tipi — asbob pasporti: qanday kirish (220V vilka) va qanday chiqish (aylanish). Pasportga mos har qanday dril ishlaydi. Overload — bir asbobning bir nechta rejimi, har biri o'z kirishi va chiqishi bilan." },
      sections: [
        { heading: 'Parametrlar', text: "Parametrga tip yozish majburiy (noImplicitAny). Natija tipi odatda o'zi chiqadi, lekin ochiq API larda yozib qo'yish xatoni funksiya ichida ushlaydi. `b?: number` — ixtiyoriy parametr (undefined bo'lishi mumkin), `b = 10` — default (tipi qiymatdan chiqadi), `...rest: number[]` — qolgan argumentlar." },
        { code: { lang: 'ts', text: "function greet(name: string, greeting = 'Salom', punct?: string): string {\n  return greeting + ', ' + name + (punct ?? '!');\n}\nfunction sum(...nums: number[]) { return nums.reduce((a, b) => a + b, 0); }" } },
        { heading: 'Funksiya tipi va call signature', text: "Callback parametrini tasvirlash: `type Handler = (e: string) => void`. Obyekt shaklida ham yozish mumkin: `type Fn = { (x: number): string; label: string }` — call signature (chaqiruv imzosi) va qo'shimcha xususiyat. Callback da kamroq parametr qabul qilish mumkin: `[1,2].forEach((x) => ...)` ga index berilmasa ham bo'ladi." },
        { heading: 'void qaytaradigan callback', text: "`() => void` tipiga qiymat qaytaradigan funksiya berilsa ham xato yo'q — natija shunchaki e'tiborga olinmaydi. Shuning uchun `list.forEach((x) => arr.push(x))` ishlaydi. Lekin e'lon qilingan funksiyada `function f(): void { return 5 }` xato." },
        { heading: 'Overload (qayta yuklash)', text: "Bitta funksiya turli kirishga turli natija qaytarsa, avval imzolarni (overload signatures) yozasiz, keyin bitta umumiy realizatsiya. Tashqaridan faqat imzolar ko'rinadi, realizatsiya imzosi ko'rinmaydi." },
        { code: { lang: 'ts', text: "function parse(v: string): number;\nfunction parse(v: number): string;\nfunction parse(v: string | number) {\n  return typeof v === 'string' ? Number(v) : String(v);\n}\nconst n = parse('5');  // number\nconst s = parse(5);    // string" } },
        { heading: 'this parametri', text: "Funksiya ichida `this` qaysi obyekt ekanini aytish uchun birinchi soxta parametr: `function show(this: User) { return this.name }`. U kompilyatsiyada o'chadi va noto'g'ri kontekstda chaqirishni ushlaydi." },
        { callout: { kind: 'tip', text: "Overload dan oldin union yoki generic bilan yechib bo'lmasligini tekshiring — ko'p hollarda bitta umumiy imzo yetadi." } },
      ],
      recap: ["? — ixtiyoriy, = — default, ... — rest.", "(a: T) => R — funksiya tipi.", "void callback qaytgan qiymatni e'tiborsiz qoldiradi.", "Overload: bir nechta imzo + bitta realizatsiya."],
    },
    defs: [
      ['Call signature (chaqiruv imzosi)', "obyekt tipida `(x: T): R` ko'rinishidagi chaqirish qoidasi."],
      ['Overload (qayta yuklash)', "bitta funksiyaning bir nechta kirish-chiqish imzolari."],
      ['Rest parameter (qolgan parametrlar)', "`...args: T[]` — cheklanmagan sondagi argumentlar."],
    ],
    life: [['🔌', 'Universal zaryadlovchi', "Bitta qurilma: Type-C ulansa 20W, Lightning ulansa 12W beradi. Overload — kirishga qarab boshqacha javob."]],
    practice: [{ title: 'Callback', text: "`retry(fn: () => Promise<string>, times: number)` funksiyasini tiplari bilan yozing." }, { title: 'Overload', text: "`get(id: number): User` va `get(ids: number[]): User[]` overload larini yozing." }],
    items: [
      ch("`function f(a: number, b?: number)` ichida b ning tipi?", 'number | undefined', ['number', 'number | null', 'any'], "Ixtiyoriy parametr berilmasligi mumkin."),
      ch("`function f(a = 10)` da a ning tipi?", 'number', ['10', 'any', 'number | undefined'], "Default qiymatdan chiqadi; ichkarida undefined bo'lmaydi."),
      ch("Ikki son olib son qaytaruvchi funksiya tipi qaysi?", '(a: number, b: number) => number', ['(number, number) => number', 'function(a, b): number', '(a: number, b: number): number'], "Tip ko'rinishida strelka `=>` ishlatiladi."),
      ch("Nega bu kod xato bermaydi?", "void callback natijasi e'tiborsiz qoladi", ["push hech narsa qaytarmaydi", "forEach any qabul qiladi", "Strelka funksiya tekshirilmaydi"], "`() => void` kontekstual tipda qaytgan son muhim emas.", "const out: number[] = [];\n[1, 2].forEach((x) => out.push(x));"),
      ch("Overload li funksiyada tashqaridan qaysi imzolar ko'rinadi?", 'Faqat overload imzolari', ['Faqat realizatsiya imzosi', 'Hammasi birga', 'Faqat birinchi imzo'], "Realizatsiya imzosi yashirin."),
      ch("`parse('5')` qanday tip qaytaradi?", 'number', ['string', 'string | number', 'unknown'], "Birinchi mos overload tanlanadi.", "function parse(v: string): number;\nfunction parse(v: number): string;\nfunction parse(v: any) { return v; }"),
      ch("`function show(this: User)` dagi this parametri kompilyatsiyadan keyin?", "O'chib ketadi", ['Birinchi argument bo\'lib qoladi', 'bind ga aylanadi', "User obyektini yaratadi"], "this parametri faqat tip uchun."),
      ch("`type Fn = { (x: number): string; label: string }` ga mos qiymat qanday bo'ladi?", "label xususiyati bor funksiya", ["label maydonli oddiy obyekt", "Satr qaytaruvchi massiv", "Faqat strelka funksiya"], "Call signature + xususiyat."),
      ch("`function sum(...n: number[])` ni qanday chaqirib bo'lmaydi?", "sum([1, 2])", ['sum()', 'sum(1, 2, 3)', 'sum(...[1, 2])'], "Rest alohida argumentlarni kutadi, massivni emas."),
      fill("Faqat qiymat qaytarmaydigan funksiyaning natija tipi.", 'void', "void — foydali natija yo'q.", []),
      order("Overload tartibi", ['function f(x: string): number;', 'function f(x: number): string;', 'function f(x: any) { ... }'], "Avval imzolar, oxirida realizatsiya."),
    ],
  });

  /* 8 */
  lesson({
    title: 'Generics',
    intro: "Tip parametrlari, constraint (extends), default tiplar, generic interfeys va klasslar.",
    theory: {
      analogy: { icon: '🫙', title: "Shaffof idish", text: "Generic — shaffof idish: ichiga nima solsangiz, olganda ham o'sha chiqadi. `any` idish — qora quti: solgan olmangiz chiqqanda \"nimadir\" bo'lib qoladi." },
      sections: [
        { heading: 'Muammo', text: "`function first(arr: any[]): any` — natija tipi yo'qoladi. `function first(arr: number[]): number` — faqat sonlar uchun. Generic (umumlashgan tip) tipni parametr qiladi: `function first<T>(arr: T[]): T | undefined`. Chaqirganda T o'zi chiqadi: `first(['a'])` → string." },
        { code: { lang: 'ts', text: "function first<T>(arr: T[]): T | undefined {\n  return arr[0];\n}\nconst a = first([1, 2]);        // number | undefined\nconst b = first<string>(['x']);  // T ni qo'lda berish" } },
        { heading: 'Constraint (cheklov)', text: "T haqida hech narsa ma'lum emas, shuning uchun `x.length` xato. `<T extends { length: number }>` — T da albatta length bor. `<K extends keyof T>` — K faqat T ning kalitlaridan biri; shunday qilib `get(obj, 'name')` ning natijasi aniq maydon tipi bo'ladi." },
        { code: { lang: 'ts', text: "function longest<T extends { length: number }>(a: T, b: T): T {\n  return a.length >= b.length ? a : b;\n}\nfunction get<T, K extends keyof T>(obj: T, key: K): T[K] {\n  return obj[key];\n}\nget({ name: 'Ali', age: 20 }, 'age'); // number" } },
        { heading: 'Generic interfeys, tip va klass', text: "`interface ApiResponse<T> { data: T; error: string | null }`, `type Box<T> = { value: T }`, `class Stack<T> { private items: T[] = []; push(x: T) {...} }`. `Array<T>`, `Promise<T>`, `Map<K, V>` — hammasi generic." },
        { heading: 'Default va bir nechta parametr', text: "`type Res<T = unknown>` — T berilmasa unknown. Parametrlar bir nechta bo'lishi mumkin: `function pair<A, B>(a: A, b: B): [A, B]`. Qoida: tip parametri kamida ikki joyni bog'lasin (kirish va chiqish). Faqat bir joyda ishlatilsa, generic keraksiz." },
        { callout: { kind: 'warn', text: "`function f<T>(): T` kabi faqat natijada ishlatilgan T — yashirin `as`: chaqiruvchi istalgan tipni \"buyurtma\" qiladi, tekshiruv esa yo'q." } },
      ],
      recap: ["<T> — tip parametri, chaqiruvda o'zi chiqadi.", "extends — T ga talab qo'yadi.", "K extends keyof T va T[K] — xavfsiz maydon olish.", "Generic kirish va chiqishni bog'lashi kerak."],
    },
    defs: [
      ['Generic (umumlashgan tip)', "tipni parametr sifatida qabul qiluvchi funksiya, tip yoki klass."],
      ['Type parameter (tip parametri)', "`<T>` dagi T — chaqiruvda aniq tip bilan almashtiriladi."],
      ['Constraint (cheklov)', "`T extends X` — T X ga mos bo'lishi shart."],
    ],
    life: [['📮', 'Pochta qutisi', "Quti har kimga bir xil, lekin ichidagi xat egasinikiga qarab o'zgaradi. Generic ham bir kod, turli tiplar."]],
    practice: [{ title: 'Kesh', text: "`class Cache<K, V>` yozing: get, set, has metodlari bilan." }, { title: 'groupBy', text: "`groupBy<T, K extends string>(list: T[], key: (x: T) => K): Record<K, T[]>` ni yozing." }],
    items: [
      ch("`first(['a', 'b'])` da T qanday aniqlanadi?", "Argumentdan o'zi chiqadi: string", ["Har doim unknown bo'ladi", "Qo'lda yozish majburiy", "any bo'lib qoladi"], "Tip argumenti inference bilan topiladi.", "function first<T>(arr: T[]): T | undefined { return arr[0]; }"),
      ch("Nega bu kod xato beradi?", "T da length borligi noma'lum", ["T massiv bo'lishi shart", "return tipi yozilmagan", "Generic strelkada ishlamaydi"], "Cheklov kerak: `T extends { length: number }`.", "function len<T>(x: T) {\n  return x.length;\n}"),
      ch("`get({ a: 1, b: 'x' }, 'b')` natijasining tipi?", 'string', ['number', 'string | number', 'unknown'], "T[K] — aynan b maydoni tipi.", "function get<T, K extends keyof T>(o: T, k: K): T[K] { return o[k]; }"),
      ch("`get(obj, 'c')` qachon xato beradi?", "obj da c kaliti bo'lmasa", ["c satr bo'lsa", "obj const bo'lsa", "Hech qachon"], "K extends keyof T — faqat mavjud kalitlar."),
      ch("`type Res<T = unknown>` da `Res` ni parametrsiz yozsa T nima?", 'unknown', ['any', 'never', 'Xato beradi'], "Default tip parametri."),
      ch("Qaysi generic keraksiz (T faqat bir joyda)?", 'function log<T>(x: T): void', ['function id<T>(x: T): T', 'function wrap<T>(x: T): T[]', 'function pair<T>(a: T, b: T): T[]'], "T hech narsani bog'lamayapti; `x: unknown` yetadi."),
      ch("`Promise<string>` dagi `string` nima?", "Promise ning tip argumenti", ["Promise ning nomi", "Xato tipi", "Default qiymat"], "Promise<T> — natija tipi T bo'lgan generic."),
      ch("`class Stack<T>` da `new Stack<number>()` ga `push('a')` qilinsa?", 'Xato: string number ga mos emas', ["Ishlaydi, T kengayadi", "Runtime xato", "T string ga o'zgaradi"], "Nusxa yaratilganda T = number qotdi."),
      ch("`function pair<A, B>(a: A, b: B): [A, B]` ni `pair(1, 'x')` bilan chaqirsak natija tipi?", '[number, string]', ['[A, B]', '(number | string)[]', '[1, \'x\']'], "Har parametr alohida chiqadi; let/const bo'lmagani uchun literal kengayadi."),
      fill("T ga talab qo'yish: `<T ____ { id: number }>`", 'extends', "Constraint extends bilan yoziladi.", []),
      fill("Obyekt kalitlari union ini beruvchi operator: `K extends ____ T`", 'keyof', "keyof T — T kalitlari.", []),
    ],
  });
};
