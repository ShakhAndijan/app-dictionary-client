// TypeScript, lessons 9-12: type-level tools.
module.exports = ({ lesson, ch, fill, order }) => {
  /* 9 */
  lesson({
    title: 'keyof, typeof, indexed access',
    intro: "Mavjud qiymat va tiplardan yangi tiplar olish: kalitlar, qiymatdan tip va maydon tipini o'qish.",
    theory: {
      analogy: { icon: '🔍', title: "Lupa bilan o'qish", text: "Tiplarni qaytadan yozmasdan, borini lupa bilan o'qiysiz: `keyof` — qutidagi yorliqlar ro'yxati, `typeof` — tayyor buyumdan chizma olish, `T['name']` — bitta yorliq ostidagi narsa." },
      sections: [
        { heading: 'keyof', text: "`keyof T` — T ning kalitlari literal union shaklida: `keyof { id: number; name: string }` → `'id' | 'name'`. Index signature li tipda `keyof { [k: string]: X }` → `string | number` (raqamli kalit ham satrga aylanadi)." },
        { heading: 'typeof (tip kontekstida)', text: "Qiymatdan tip olish: `const config = { port: 3000, host: 'localhost' }; type Config = typeof config;`. Bu JS dagi runtime `typeof` dan boshqa: tip pozitsiyasida yozilsa, TS ning tip operatori. Funksiyadan: `typeof fetchUser` — funksiya tipi." },
        { code: { lang: 'ts', text: "const config = { port: 3000, host: 'localhost' };\ntype Config = typeof config;      // { port: number; host: string }\ntype ConfigKey = keyof Config;    // 'port' | 'host'\n\ntype User = { id: number; tags: string[]; address: { city: string } };\ntype Id = User['id'];             // number\ntype City = User['address']['city']; // string\ntype Tag = User['tags'][number];  // string" } },
        { heading: 'Indexed access (indeks bo\'yicha tip)', text: "`T['key']` — maydon tipi. Union kalit bersangiz union qaytadi: `User['id' | 'tags']` → `number | string[]`. Massiv element tipi: `T[number]`. Ichma-ich: `User['address']['city']`. Diqqat: bu yerda nuqta emas, kvadrat qavs va kalit — tip (satr literal)." },
        { heading: 'Birgalikda: bitta manba', text: "Ma'lumotni bir marta yozib, tiplarni undan chiqarish: `const ROUTES = { home: '/', about: '/about' } as const; type RouteName = keyof typeof ROUTES; type Path = (typeof ROUTES)[RouteName];`. Ro'yxat o'zgarsa, tiplar o'zi yangilanadi." },
        { callout: { kind: 'tip', text: "`keyof typeof obj` — eng ko'p ishlatiladigan juftlik: obyekt qiymatining kalitlarini union qilib beradi." } },
      ],
      recap: ["keyof T — kalitlar union i.", "typeof qiymat — qiymatdan tip.", "T['k'], T[number] — maydon va element tipi.", "Bitta manba: as const obyekt → keyof typeof."],
    },
    defs: [
      ['keyof (kalitlar operatori)', "tipning kalitlarini literal union qilib beradi."],
      ['Indexed access type (indeks bo\'yicha tip)', "`T['key']` — tipning bir maydoni tipini o'qish."],
      ['Type query (tip so\'rovi)', "tip joyidagi `typeof x` — qiymatdan tip olish."],
    ],
    life: [['🗂️', 'Arxiv katalogi', "Har jildni ochmasdan, katalogdan uning yorliqlari va ichidagi hujjat turini bilasiz."]],
    practice: [{ title: 'Tarjimalar', text: "`const uz = {...} as const` lug'atidan `type Key = keyof typeof uz` olib, `t(key: Key)` funksiyasini yozing." }, { title: 'API', text: "API javob tipidan `Response['data']['items'][number]` bilan bitta element tipini oling." }],
    items: [
      ch("`keyof { a: number; b: string }` natijasi?", "'a' | 'b'", ['number | string', "['a', 'b']", 'string'], "Kalitlar literal union."),
      ch("`type C = typeof config` qachon hisoblanadi?", "Kompilyatsiyada, tip sifatida", ["Runtime da, satr qaytaradi", "Har chaqiruvda", "Faqat as const bilan"], "Tip pozitsiyasidagi typeof — TS operatori."),
      ch("`User['tags'][number]` — tags: string[] bo'lsa?", 'string', ['string[]', 'number', 'never'], "[number] — massiv elementi tipi."),
      ch("`User['id' | 'name']` — id: number, name: string bo'lsa?", 'number | string', ["'id' | 'name'", 'never', '[number, string]'], "Union kalit — union natija."),
      ch("`keyof typeof ROUTES` — ROUTES = { home: '/', about: '/about' }?", "'home' | 'about'", ["'/' | '/about'", 'string', "typeof ROUTES"], "keyof kalitlarni oladi, qiymatlarni emas."),
      ch("Qaysi yozuv xato?", "type X = User.id;", ["type X = User['id'];", 'type X = keyof User;', "type X = User['address']['city'];"], "Tipda maydon kvadrat qavs bilan o'qiladi."),
      ch("`const ROLES = ['admin', 'user'] as const;` dan union olish?", '(typeof ROLES)[number]', ['keyof typeof ROLES', 'typeof ROLES', 'ROLES[number]'], "ROLES — qiymat; tipga typeof bilan o'tamiz."),
      ch("`keyof { [k: string]: number }` natijasi?", 'string | number', ['string', 'never', 'number'], "JS da raqamli kalit satrga aylanadi, shuning uchun number ham."),
      ch("Funksiya qaytaradigan qiymat tipini olish uchun avval nima kerak?", 'typeof fn', ['keyof fn', "fn['return']", 'fn[number]'], "Funksiya qiymat; avval typeof bilan tipga o'tiladi (keyin ReturnType)."),
      fill("`const p = { x: 1 }` dan tip olish: `type P = ____ p`", 'typeof', "typeof qiymat → tip.", []),
      order("ROUTES obyektidan kalitlar tipi", ['type', 'Name', '=', 'keyof', 'typeof', 'ROUTES'], "keyof typeof obyekt."),
    ],
  });

  /* 10 */
  lesson({
    title: 'Utility types',
    intro: "Tayyor tip yordamchilari: Partial, Required, Readonly, Pick, Omit, Record, Exclude, Extract, NonNullable, ReturnType, Parameters, Awaited.",
    theory: {
      analogy: { icon: '🧰', title: "Asboblar qutisi", text: "Tiplarni har safar qo'lda qayta yozish — har gal yangi kalit yasash. Utility type lar — tayyor kalitlar to'plami: bir xil ishni tez va xatosiz qiladi." },
      sections: [
        { heading: 'Obyekt maydonlari bilan', text: "`Partial<T>` — hamma maydon ixtiyoriy (tahrirlash formasi uchun). `Required<T>` — hammasi majburiy. `Readonly<T>` — hammasi readonly. `Pick<T, 'a' | 'b'>` — faqat tanlangan maydonlar. `Omit<T, 'password'>` — tanlanganlardan tashqari hammasi." },
        { code: { lang: 'ts', text: "type User = { id: number; name: string; email: string; password: string };\ntype PublicUser = Omit<User, 'password'>;\ntype UserPatch = Partial<Omit<User, 'id'>>;\nfunction update(id: number, patch: UserPatch) {}\nupdate(1, { name: 'Ali' }); // OK" } },
        { heading: 'Record', text: "`Record<K, V>` — K kalitli, V qiymatli obyekt. K literal union bo'lsa, hamma kalit majburiy: `Record<'uz' | 'en', string>` da ikkala til ham yozilishi shart — tarjimalarni unutmaslik uchun qulay." },
        { heading: 'Union bilan', text: "`Exclude<U, X>` — U dan X ga mos variantlarni olib tashlaydi: `Exclude<'a' | 'b' | 'c', 'a'>` → `'b' | 'c'`. `Extract<U, X>` — aksincha, faqat mosini qoldiradi. `NonNullable<T>` — null va undefined ni olib tashlaydi." },
        { heading: 'Funksiya va Promise bilan', text: "`ReturnType<typeof fn>` — funksiya natijasi tipi, `Parameters<typeof fn>` — parametrlar tuple i, `Awaited<T>` — Promise ichidagi tip (ichma-ich Promise ni ham ochadi). Masalan: `type Data = Awaited<ReturnType<typeof loadUsers>>`." },
        { code: { lang: 'ts', text: "async function loadUsers() { return [{ id: 1, name: 'Ali' }]; }\ntype Users = Awaited<ReturnType<typeof loadUsers>>; // { id: number; name: string }[]\ntype Args = Parameters<typeof update>;              // [id: number, patch: UserPatch]" } },
        { callout: { kind: 'warn', text: "`Omit<T, 'pasword'>` (imlo xatosi bilan) xato BERMAYDI: Omit ning kaliti istalgan satr bo'lishi mumkin. Pick esa faqat mavjud kalitlarni qabul qiladi." } },
      ],
      recap: ["Partial/Required/Readonly — hamma maydon modifikatori.", "Pick — tanlash, Omit — olib tashlash.", "Record<K, V> — lug'at; literal K da hamma kalit shart.", "Exclude/Extract — union filtri; ReturnType, Parameters, Awaited — funksiyadan tip."],
    },
    defs: [
      ['Utility type (yordamchi tip)', "TS bilan birga keladigan, boshqa tipdan yangi tip yasovchi generic."],
      ['Partial (qisman)', "hamma maydonni ixtiyoriy qiladi."],
      ['Omit (tashlab qoldirish)', "ko'rsatilgan kalitlarsiz yangi obyekt tipi."],
    ],
    life: [['📝', 'Ariza shakli', "Ro'yxatdan o'tishda hamma band majburiy (Required), profilni tahrirlashda esa istalganini o'zgartirasiz (Partial)."]],
    practice: [{ title: 'CRUD', text: "`Product` dan `CreateProduct = Omit<Product, 'id'>` va `UpdateProduct = Partial<CreateProduct>` yasang." }, { title: 'Natija tipi', text: "Async funksiyangizdan `Awaited<ReturnType<...>>` bilan ma'lumot tipini qo'lda yozmasdan oling." }],
    items: [
      ch("Tahrirlash formasi uchun (istalgan maydonni yuborish mumkin) qaysi biri?", 'Partial<User>', ['Required<User>', 'Readonly<User>', 'Pick<User, keyof User>'], "Partial — hammasi ixtiyoriy."),
      ch("`Omit<User, 'password'>` nima qiladi?", "password dan boshqa hamma maydon", ["Faqat password maydonini oladi", "password ni ixtiyoriy qiladi", "password ni readonly qiladi"], "Omit — tashlab qoldirish."),
      ch("`Exclude<'a' | 'b' | 'c', 'a' | 'c'>` natijasi?", "'b'", ["'a' | 'c'", "'a' | 'b' | 'c'", 'never'], "Mos kelganlar olib tashlandi."),
      ch("`Extract<string | number | boolean, number | boolean>`?", 'number | boolean', ['string', 'never', 'string | number | boolean'], "Extract — faqat mosini qoldiradi."),
      ch("`Record<'uz' | 'en', string>` tipidagi `{ uz: 'Salom' }` obyekti?", 'Xato: en yetishmaydi', ["OK, en ixtiyoriy", "OK, bo'sh qoladi", "Runtime xato"], "Literal kalitlar hammasi majburiy."),
      ch("`async function f() { return 5 }` — `ReturnType<typeof f>`?", 'Promise<number>', ['number', 'Awaited<number>', '5'], "async har doim Promise qaytaradi; ichini olish uchun Awaited."),
      ch("`Awaited<Promise<Promise<string>>>`?", 'string', ['Promise<string>', 'Promise<Promise<string>>', 'unknown'], "Awaited ichma-ich Promise larni ham ochadi."),
      ch("`Parameters<(a: number, b: string) => void>`?", '[a: number, b: string]', ['number | string', '{ a: number; b: string }', '(number | string)[]'], "Parametrlar nomli tuple sifatida."),
      ch("Qaysi biri imlo xatosi bo'lgan kalitni ushlaydi?", "Pick<User, 'pasword'>", ["Omit<User, 'pasword'>", "Partial<User>", "Exclude<keyof User, 'pasword'>"], "Pick ning K si keyof T bilan cheklangan; Omit niki emas."),
      fill("null va undefined ni olib tashlovchi utility: `____<string | null>`", 'NonNullable', "NonNullable<T> = T & {}.", []),
      fill("Funksiya natijasi tipi: `____<typeof fn>`", 'ReturnType', "ReturnType funksiya tipini oladi.", []),
    ],
  });

  /* 11 */
  lesson({
    title: 'Mapped types',
    intro: "Kalitlar ustidan aylanib yangi tip yasash: in keyof, modifikatorlar, key remapping, DeepReadonly va DeepPartial.",
    theory: {
      analogy: { icon: '🖨️', title: "Ko'chirish mashinasi", text: "Mapped type — har varaqni olib, nusxasiga bir xil muhr bosuvchi mashina: \"ixtiyoriy\", \"faqat o'qish\" yoki nomini o'zgartirish. Partial, Readonly — aynan shu mashinada ishlangan." },
      sections: [
        { heading: 'Asosiy sintaksis', text: "`{ [K in keyof T]: T[K] }` — T ning har kaliti K uchun shu maydonni yozadi (nusxa). O'zgartirish shu yerda: `{ [K in keyof T]: boolean }` — hamma maydon boolean (formadagi \"o'zgardimi?\" bayroqlari). `[K in 'a' | 'b']` — istalgan union ustidan ham aylanadi." },
        { code: { lang: 'ts', text: "type MyPartial<T> = { [K in keyof T]?: T[K] };\ntype MyReadonly<T> = { readonly [K in keyof T]: T[K] };\ntype Flags<T> = { [K in keyof T]: boolean };\ntype Mutable<T> = { -readonly [K in keyof T]: T[K] };\ntype Concrete<T> = { [K in keyof T]-?: T[K] }; // Required" } },
        { heading: 'Modifikatorlar', text: "`?` va `readonly` qo'shiladi, oldiga `-` qo'yilsa olib tashlanadi: `-?` — Required, `-readonly` — o'zgartirsa bo'ladigan. `+` ham yozish mumkin, lekin u odatiy holat." },
        { heading: 'Key remapping (kalitni qayta nomlash)', text: "`as` bilan kalit nomini o'zgartirish mumkin: pastdagi Getters misoli har maydon uchun `getName` kabi getter nomini yasaydi. `as` da `never` qaytsa, kalit tashlab yuboriladi — shu bilan filtrlash mumkin." },
        { code: { lang: 'ts', text: "type Getters<T> = {\n  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];\n};\n// Getters<{ name: string }> = { getName: () => string }\n\ntype OnlyStrings<T> = { [K in keyof T as T[K] extends string ? K : never]: T[K] };" } },
        { heading: 'Rekursiv: DeepReadonly', text: "Oddiy Readonly faqat birinchi qavatni muzlatadi: `user.address.city = ...` baribir mumkin. Rekursiv mapped type ichkariga ham tushadi: `type DeepReadonly<T> = { readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K] }`. (Funksiyalar ham object ekanini yodda tuting.)" },
        { callout: { kind: 'tip', text: "Mapped type modifikatorlarni saqlaydi (homomorphic — asl shaklga bog'liq): `{ [K in keyof T]: T[K] }` da asl optional va readonly maydonlar o'zgarmay qoladi." } },
      ],
      recap: ["[K in keyof T]: ... — har kalit uchun.", "? / readonly qo'shish, -? / -readonly olib tashlash.", "as bilan qayta nomlash; never — kalitni tashlash.", "Rekursiya — chuqur DeepReadonly/DeepPartial."],
    },
    defs: [
      ['Mapped type (aylantirilgan tip)', "kalitlar union i ustidan aylanib yangi obyekt tipini yasash."],
      ['Modifier (modifikator)', "`?` va `readonly` belgilari; `-` bilan olib tashlanadi."],
      ['Key remapping (kalitni qayta nomlash)', "mapped type da `as` bilan yangi kalit nomi berish."],
    ],
    life: [['🏷️', 'Narx yorliqlari', "Do'konda hamma mahsulotga bir xil \"-20%\" yorlig'ini yopishtirish — har biri alohida emas, bitta qoida bilan."]],
    practice: [{ title: 'Forma holati', text: "`type Touched<T> = { [K in keyof T]: boolean }` bilan forma maydonlari tegilganini saqlang." }, { title: 'Hodisalar', text: "`{ click: MouseInfo; key: KeyInfo }` dan `onClick`, `onKey` nomli handler tipi yasang." }],
    items: [
      ch("`{ [K in keyof T]?: T[K] }` qaysi utility ga teng?", 'Partial<T>', ['Required<T>', 'Readonly<T>', 'Record<keyof T, T>'], "Har maydonga ? qo'shiladi."),
      ch("`-?` modifikatori nima qiladi?", "Ixtiyoriylikni olib tashlaydi", ["Maydonni o'chiradi", "Maydonni readonly qiladi", "undefined qo'shadi"], "Required<T> shu bilan yozilgan."),
      ch("`{ -readonly [K in keyof T]: T[K] }` natijasi?", "Hamma maydon o'zgartirsa bo'ladigan", ['Hamma maydon readonly', 'Hamma maydon ixtiyoriy', "Kalitlar o'chadi"], "readonly olib tashlanadi."),
      ch("Mapped type da `as` qismida `never` qaytsa?", 'U kalit natijada bo\'lmaydi', ["Kalit never tipli bo'ladi", "Xato beradi", "Kalit any bo'ladi"], "never — filtrlash usuli."),
      ch("`Getters<{ age: number }>` natijasi (darsdagi ta'rif)?", '{ getAge: () => number }', ['{ age: () => number }', '{ getage: number }', '{ getAge: number }'], "Capitalize va shablon nom."),
      ch("Nega oddiy `Readonly<User>` da `u.address.city = 'X'` xato bermaydi?", "Readonly faqat yuqori qavatda ishlaydi", ["address maydoni optional", "city any tipda", "Readonly runtime da ishlaydi"], "Ichki obyekt uchun DeepReadonly kerak."),
      ch("`{ [K in 'a' | 'b']: number }` natijasi?", '{ a: number; b: number }', ["{ 'a' | 'b': number }", 'number[]', '{ K: number }'], "Har qanday union ustida aylanish mumkin."),
      ch("Homomorphic mapped type `{ [K in keyof T]: T[K] }` asl `readonly` maydonga nima qiladi?", 'Saqlab qoladi', ["Olib tashlaydi", "Ixtiyoriy qiladi", "Xato beradi"], "keyof T dan aylanganda modifikatorlar saqlanadi."),
      ch("DeepReadonly da `T[K] extends object ? DeepReadonly<T[K]> : T[K]` nima uchun?", "Ichki obyektlarga ham qo'llash uchun", ["Primitivlarni o'chirish uchun", "Massivlarni taqiqlash uchun", "Kalitlarni qayta nomlash uchun"], "Rekursiya — obyekt bo'lsa ichkariga tushish."),
      fill("Mapped type sintaksisini to'ldiring: `{ [K __ keyof T]: T[K] }`", 'in', "K in keyof T.", []),
      order("MyReadonly<T> ni yozing", ['type MyReadonly<T> =', '{', 'readonly', '[K in keyof T]:', 'T[K]', '}'], "readonly kalitdan oldin."),
    ],
  });

  /* 12 */
  lesson({
    title: 'Conditional types va infer',
    intro: "Tip darajasidagi shart: T extends U ? X : Y, distributiv xatti-harakat va infer bilan tip ajratib olish.",
    theory: {
      analogy: { icon: '🛤️', title: "Temir yo'l strelkasi", text: "Conditional type — strelka: poyezd (tip) shart vagoniga mos kelsa bir yo'lga, aks holda boshqasiga ketadi. infer — poyezd o'tayotganda vagonlardan birini ajratib olish." },
      sections: [
        { heading: 'Sintaksis', text: "`T extends U ? X : Y` — T U ga mos (assignable — berilishi mumkin) bo'lsa X, aks holda Y. Bu if emas, tip hisoblash: `type IsString<T> = T extends string ? true : false; IsString<'a'>` → `true`." },
        { code: { lang: 'ts', text: "type IsString<T> = T extends string ? true : false;\ntype A = IsString<'hi'>; // true\ntype B = IsString<42>;   // false\n\ntype ElementType<T> = T extends (infer E)[] ? E : T;\ntype C = ElementType<number[]>; // number\ntype D = ElementType<string>;   // string" } },
        { heading: 'Distributive (taqsimlanuvchi) xatti-harakat', text: "T yalang'och tip parametri bo'lib, unga union berilsa, shart har variantga alohida qo'llanadi: `ToArray<string | number>` → `string[] | number[]`. Exclude shu bilan yozilgan: `type Exclude<T, U> = T extends U ? never : T`. Taqsimlanishni to'xtatish uchun ikki tomonni qavsga olasiz: `[T] extends [U]`." },
        { code: { lang: 'ts', text: "type ToArray<T> = T extends any ? T[] : never;\ntype E = ToArray<string | number>;   // string[] | number[]\ntype ToArray2<T> = [T] extends [any] ? T[] : never;\ntype F = ToArray2<string | number>;  // (string | number)[]" } },
        { heading: 'infer', text: "`infer X` faqat extends shartining ichida yoziladi va mos kelgan qismni X nomi bilan ushlaydi. ReturnType shunday: `type MyReturn<T> = T extends (...args: any[]) => infer R ? R : never`. Promise ichini olish: `T extends Promise<infer V> ? V : T`. Tuple ning birinchisi: `T extends [infer H, ...any[]] ? H : never`." },
        { heading: 'never va union', text: "Bo'sh union (never) distributiv shartga berilsa, natija ham never — aylanish uchun variant yo'q. Shu sababli `IsNever<T> = T extends never ? true : false` noto'g'ri ishlaydi; to'g'risi `[T] extends [never]`." },
        { callout: { kind: 'tip', text: "Murakkab conditional type larni bo'laklab yozing va har bo'lakni `Expect<Equal<...>>` bilan tekshiring — tip darajasidagi unit test." } },
      ],
      recap: ["T extends U ? X : Y — tip darajasidagi shart.", "Union har variantga taqsimlanadi; [T] uni to'xtatadi.", "infer — mos qismni nomlab olish.", "Exclude, ReturnType, Awaited — shular bilan yozilgan."],
    },
    defs: [
      ['Conditional type (shartli tip)', "`T extends U ? X : Y` ko'rinishidagi tip."],
      ['Distributive conditional type (taqsimlanuvchi shartli tip)', "union ning har variantiga alohida qo'llanadigan shart."],
      ['infer (chiqarib olish)', "shart ichida tipning bir qismini yangi nom bilan ushlash."],
    ],
    life: [['📬', 'Saralash markazi', "Posilka og'ir bo'lsa yuk mashinasiga, yengil bo'lsa kuryerga. Har posilka alohida saralanadi — xuddi distributiv shart kabi."]],
    practice: [{ title: 'O\'z utility laringiz', text: "`MyExclude`, `MyReturnType`, `MyAwaited` ni conditional type bilan qayta yozing va Equal bilan tekshiring." }, { title: 'Tuple', text: "`First<T>` va `Last<T>` ni infer bilan yozing." }],
    items: [
      ch("`IsString<42>` natijasi (darsdagi ta'rif)?", 'false', ['true', 'never', 'boolean'], "42 string ga mos emas."),
      ch("`ToArray<string | number>` (T extends any ? T[] : never)?", 'string[] | number[]', ['(string | number)[]', 'never', 'any[]'], "Distributiv: har variant alohida."),
      ch("Taqsimlanishni qanday to'xtatish mumkin?", '[T] extends [U]', ['T extends U | never', 'T & U', 'infer T'], "Kvadrat qavs T ni yalang'och emas qiladi."),
      ch("`type Exclude<T, U> = T extends U ? ____ : T` — bo'sh joy?", 'never', ['T', 'U', 'unknown'], "never union dan yo'qoladi."),
      ch("`infer` qayerda yozilishi mumkin?", "Conditional type ning extends qismida", ["Istalgan tip ichida", "Faqat funksiya parametrida", "Faqat interface ichida"], "infer faqat extends shartida."),
      ch("`ElementType<boolean[]>` (T extends (infer E)[] ? E : T)?", 'boolean', ['boolean[]', 'E', 'never'], "E massiv elementi bo'lib ushlandi."),
      ch("`T extends Promise<infer V> ? V : T` ga `string` berilsa?", 'string', ['never', 'Promise<string>', 'unknown'], "Promise emas — yolg'on shoxi: T."),
      ch("`IsNever<never>` qaysi ta'rif bilan `true` beradi?", "[T] extends [never] ? true : false", ["T extends never ? true : false", "T extends unknown ? true : false", "never extends T ? false : true"], "Distributiv variant never uchun never qaytaradi."),
      ch("`First<[1, 2, 3]>` uchun to'g'ri ta'rif?", "T extends [infer H, ...any[]] ? H : never", ["T extends [...any[], infer H] ? H : never", "T extends infer H[] ? H : never", "T[number]"], "Boshidagini infer qilish; ikkinchi variant oxirgisini oladi."),
      fill("Shart ichida qism tipni ushlovchi kalit so'z.", 'infer', "infer R — R nomi bilan.", []),
      order("MyReturnType<T> ni yozing", ['T extends', '(...args: any[]) =>', 'infer R', '? R', ': never'], "Funksiya shakli, infer R, keyin shartli natija."),
    ],
  });
};
