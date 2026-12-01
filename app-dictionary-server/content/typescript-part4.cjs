// TypeScript, lessons 13-16.
module.exports = ({ lesson, ch, fill, order }) => {
  /* 13 */
  lesson({
    title: 'Template literal types va satisfies',
    intro: "Satr shablonli tiplar, Uppercase kabi yordamchilar, satisfies operatori, enum va uning alternativalari.",
    theory: {
      analogy: { icon: '🧩', title: "Nomlash qoidasi", text: "Template literal type — fayl nomlash qoidasi: \"`hisobot-${yil}-${oy}.pdf`\". Qoidaga mos kelmagan nom qabul qilinmaydi. satisfies esa nazoratchi: \"qoidaga mosmi?\" deb tekshiradi, lekin buyumning o'zini o'zgartirmaydi." },
      sections: [
        { heading: 'Template literal type (shablon satr tipi)', text: "JS dagi shablon satr kabi, lekin tiplar bilan. Masalan, Px tipi `${number}px` bo'lsa, '10px', '1.5px' mos, '10' yoki 'px' mos emas. Union lar bilan barcha kombinatsiyalar yasaladi: `${'top' | 'bottom'}-${'left' | 'right'}` → 4 ta satr." },
        { code: { lang: 'ts', text: "type Size = `${number}px` | `${number}rem`;\ntype Corner = `${'top' | 'bottom'}-${'left' | 'right'}`;\ntype EventName<T extends string> = `on${Capitalize<T>}`;\ntype E = EventName<'click'>; // 'onClick'\n\ntype Strip<T> = T extends `${infer N}px` ? N : never;\ntype N = Strip<'16px'>;      // '16'" } },
        { heading: 'Satr yordamchilari va infer', text: "`Uppercase<T>`, `Lowercase<T>`, `Capitalize<T>`, `Uncapitalize<T>` — tayyor. Shablon ichida infer ham ishlaydi: T extends `${infer A}-${infer B}` sharti satrni bo'laklarga ajratadi — route parametrlarini (`/users/:id`) tipdan chiqarish shunday qilinadi." },
        { heading: 'satisfies operatori', text: "`const x: T = ...` annotatsiyasi tipni T gacha kengaytiradi va aniq ma'lumot yo'qoladi. `const x = ... satisfies T` esa qiymatni T ga mosligini TEKSHIRADI, lekin o'zining aniq tipini saqlaydi. Natijada ham xatolar ushlanadi, ham avtomatik taklif aniq bo'ladi." },
        { code: { lang: 'ts', text: "type Theme = Record<'primary' | 'bg', string | [number, number, number]>;\nconst t1: Theme = { primary: '#06f', bg: [255, 255, 255] };\nt1.primary.toUpperCase(); // Xato: string | tuple bo'lishi mumkin\nconst t2 = { primary: '#06f', bg: [255, 255, 255] } satisfies Theme;\nt2.primary.toUpperCase(); // OK: aniq string" } },
        { heading: 'enum va alternativalar', text: "`enum Role { Admin, User }` — runtime da obyekt yaratadigan kamdan-kam TS konstruksiyasi. Raqamli enum ga istalgan son tushishi mumkin (eski versiyalarda), `const enum` esa ba'zi vositalarda ishlamaydi. Zamonaviy alternativa: literal union yoki `as const` obyekt + `keyof typeof` / `(typeof X)[keyof typeof X]`." },
        { callout: { kind: 'tip', text: "Konfiguratsiya obyektlari uchun `as const satisfies Config` — juda kuchli juftlik: qiymatlar literal bo'lib qoladi va shaklga mosligi tekshiriladi." } },
      ],
      recap: ["`${A}-${B}` — satr kombinatsiyalari tipi.", "Capitalize, Uppercase... va infer bilan satrni ajratish.", "satisfies — tekshiradi, lekin kengaytirmaydi.", "enum o'rniga ko'pincha literal union yoki as const obyekt."],
    },
    defs: [
      ['Template literal type (shablon satr tipi)', "`${...}` bilan yasalgan satr tipi."],
      ['satisfies (mos kelishini tekshirish)', "qiymatni tipga mosligini tekshirib, aniq tipini saqlovchi operator."],
      ['Enum (sanab o\'tiladigan tip)', "nomlangan konstantalar to'plami; runtime obyekt yaratadi."],
    ],
    life: [['🚗', 'Avtomobil raqami', "Raqam qoidasi: `01 A 123 BC`. Qoidaga to'g'ri kelmagan raqamni militsiya qabul qilmaydi — template literal type ham shunday."]],
    practice: [{ title: 'CSS o\'lchami', text: "Length tipini `${number}${'px' | 'rem' | '%'}` shaklida yozib, noto'g'ri qiymatlarni sinang." }, { title: 'Marshrutlar', text: "Marshrutlar obyektini as const satisfies Record<string, `/${string}`> bilan yozing." }],
    items: [
      ch("Qaysi qiymat Px tipiga mos?", "'12px'", ["'12'", "'px12'", "'12 px'"], "Avval son, keyin 'px'.", 'type Px = `${number}px`;'),
      ch("`${'a' | 'b'}-${'x' | 'y'}` nechta satr literali beradi?", '4', ['2', '3', '1'], "Kombinatsiyalar: 2 × 2."),
      ch("`Capitalize<'hello'>`?", "'Hello'", ["'HELLO'", "'hello'", "'hELLO'"], "Faqat birinchi harf."),
      ch("`Strip<'16px'>` (T extends `${infer N}px` ? N : never)?", "'16'", ['16', "'16px'", 'never'], "infer satr qismini ushlaydi — u satr literal."),
      ch("`const t = {...} satisfies Theme` ning `t` tipi qanday?", "Qiymatning o'z aniq tipi", ["Aynan Theme", "any", "unknown"], "satisfies tekshiradi, lekin kengaytirmaydi."),
      ch("`satisfies` va `: Theme` farqi nimada?", "satisfies aniq tipni yo'qotmaydi", ["satisfies tekshirmaydi", "satisfies runtime da ishlaydi", "Farqi yo'q"], "Annotatsiya tipni Theme gacha kengaytiradi."),
      ch("Qaysi biri runtime da kod (obyekt) yaratadi?", 'enum Role { Admin, User }', ["type Role = 'admin' | 'user'", 'interface Role { name: string }', "declare const role: string"], "enum — JS ga obyekt bo'lib chiqadi."),
      ch("`const R = { Admin: 'admin', User: 'user' } as const;` dan qiymatlar union i?", '(typeof R)[keyof typeof R]', ['keyof typeof R', 'typeof R', "R['Admin' | 'User']"], "Kalitlar bo'yicha qiymat tiplari."),
      ch("`EventName<'click'>` (`on${Capitalize<T>}`)?", "'onClick'", ["'onclick'", "'ONCLICK'", "'clickOn'"], "Capitalize + shablon."),
      fill("Qiymatni tipga mosligini tekshirib, aniq tipini saqlovchi operator.", 'satisfies', "TS 4.9 dan beri bor.", []),
      fill("Satrni hammasini katta harf qiluvchi utility: `____<'ok'>`", 'Uppercase', "Uppercase<'ok'> = 'OK'.", []),
    ],
  });

  /* 14 */
  lesson({
    title: 'React + TypeScript',
    intro: "Props tiplari, children, useState va useReducer, hodisalar, ref lar va generic komponentlar.",
    theory: {
      analogy: { icon: '🔌', title: "Komponent rozetkasi", text: "Props tipi — komponent rozetkasining shakli. Noto'g'ri vilka (prop) ulashga urinsangiz, TS sizni darhol to'xtatadi, sahifa ochilib xato chiqishini kutmaysiz." },
      sections: [
        { heading: 'Props', text: "Props ni type yoki interface bilan tasvirlaysiz va parametrda destructuring qilasiz: `function Button({ label, onClick, disabled = false }: ButtonProps)`. Ixtiyoriy prop `?` bilan, default qiymat destructuring da. `React.FC` shart emas — oddiy funksiya yetadi." },
        { code: { lang: 'tsx', text: "type ButtonProps = {\n  label: string;\n  variant?: 'primary' | 'ghost';\n  onClick: () => void;\n  children?: React.ReactNode;\n};\nexport function Button({ label, variant = 'primary', onClick }: ButtonProps) {\n  return <button className={variant} onClick={onClick}>{label}</button>;\n}" } },
        { heading: 'children va ReactNode', text: "`React.ReactNode` — React chiza oladigan hamma narsa: JSX, satr, son, null, massiv. Faqat bitta element kerak bo'lsa `React.ReactElement`. Native atributlarni meros olish: `type Props = React.ComponentProps<'button'> & { loading?: boolean }`." },
        { heading: 'useState va useReducer', text: "`useState(0)` — tip o'zi chiqadi. Boshlang'ich qiymat bo'sh bo'lsa, generic bilan yozasiz: `useState<User | null>(null)`, `useState<string[]>([])`. useReducer da action larni discriminated union qilish eng to'g'risi: reducer ichida `switch (action.type)` payload ni toraytiradi." },
        { code: { lang: 'tsx', text: "type Action = { type: 'add'; text: string } | { type: 'remove'; id: number };\nfunction reducer(state: Todo[], action: Action): Todo[] {\n  switch (action.type) {\n    case 'add': return [...state, { id: Date.now(), text: action.text }];\n    case 'remove': return state.filter((t) => t.id !== action.id);\n  }\n}" } },
        { heading: 'Hodisalar va ref', text: "Inline handler da tip o'zi chiqadi. Alohida funksiyada: `(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)`, `React.FormEvent<HTMLFormElement>`, `React.MouseEvent<HTMLButtonElement>`. Ref: `useRef<HTMLInputElement>(null)` va ishlatishda `ref.current?.focus()`." },
        { heading: 'Generic komponent', text: "Ro'yxat komponenti istalgan element tipi bilan ishlasin: `function List<T>({ items, render }: { items: T[]; render: (x: T) => React.ReactNode })`. Chaqirganda T items dan chiqadi va render dagi x aniq tipli bo'ladi." },
        { callout: { kind: 'tip', text: "Hodisa tipini bilmasangiz, uni inline yozing va sichqonchani e ustiga olib boring — muharrir aniq tipni ko'rsatadi." } },
      ],
      recap: ["Props — type/interface + destructuring.", "children: React.ReactNode.", "useState<T | null>(null), action lar — discriminated union.", "ChangeEvent<HTMLInputElement>, useRef<HTMLInputElement>(null)."],
    },
    defs: [
      ['Props (komponent xususiyatlari)', "komponentga tashqaridan beriladigan qiymatlar obyekti."],
      ['ReactNode (React tuguni)', "React chiza oladigan har qanday narsa tipi."],
      ['Generic component (umumlashgan komponent)', "tip parametri bilan ishlaydigan komponent."],
    ],
    life: [['🧾', 'Buyurtma blanki', "Oshxonaga buyurtma blanki: taom nomi majburiy, izoh ixtiyoriy. Noto'g'ri to'ldirilgan blank oshpazga yetib bormaydi."]],
    practice: [{ title: 'Forma', text: "Login formasini yozing: `ChangeEvent` va `FormEvent` tiplari bilan, useState generic lari bilan." }, { title: 'Ro\'yxat', text: "Generic `Select<T>` komponenti yozing: `options: T[]`, `getLabel: (x: T) => string`, `onChange: (x: T) => void`." }],
    items: [
      ch("`children` uchun eng keng tarqalgan tip?", 'React.ReactNode', ['JSX.Element', 'string', 'HTMLElement'], "ReactNode — satr, son, null, JSX, massiv."),
      ch("Foydalanuvchi keyin yuklanadi. State qanday yoziladi?", 'useState<User | null>(null)', ['useState(null)', 'useState<User>(null)', 'useState<any>()'], "useState(null) — tipi faqat null bo'lib qoladi."),
      ch("`useState([])` dan keyin `setList(['a'])` nega xato?", "Tip never[] bo'lib qolgan", ["setList faqat son oladi", "Massiv state bo'lmaydi", "Xato bermaydi"], "Bo'sh massivdan tip chiqmaydi: `useState<string[]>([])`."),
      ch("Input onChange alohida funksiyasining parametr tipi?", 'React.ChangeEvent<HTMLInputElement>', ['React.MouseEvent<HTMLInputElement>', 'Event', 'React.FormEvent<HTMLButtonElement>'], "O'zgarish hodisasi + element tipi."),
      ch("Input ga fokus berish uchun ref qanday yaratiladi?", 'useRef<HTMLInputElement>(null)', ['useRef<HTMLInputElement>()', 'useRef(HTMLInputElement)', 'createRef<null>()'], "null bilan boshlanadi, keyin current?.focus()."),
      ch("useReducer action lari uchun eng yaxshi tip?", "type bo'yicha discriminated union", ["Bitta obyekt, hamma maydon ixtiyoriy", "type: string va payload: any", "Har action uchun alohida reducer"], "switch payload ni toraytiradi."),
      ch("Tugma komponenti native button atributlarini ham qabul qilsin. Qaysi tip?", "React.ComponentProps<'button'>", ['HTMLButtonElement', "React.ReactNode<'button'>", 'JSX.IntrinsicElements'], "ComponentProps<'button'> — button ning barcha prop lari."),
      ch("`<List items={users} render={(u) => u.name} />` da u ning tipi?", 'User', ['T', 'unknown', 'any'], "Generic komponentda T items dan chiqdi.", "function List<T>(p: { items: T[]; render: (x: T) => React.ReactNode }) { /* ... */ }\ndeclare const users: User[];"),
      ch("Form submit handler parametri tipi?", 'React.FormEvent<HTMLFormElement>', ['React.ChangeEvent<HTMLFormElement>', 'SubmitEvent', 'React.MouseEvent<HTMLFormElement>'], "Form hodisasi."),
      fill("`useState` ga tipni qo'lda berish: `useState____(null)` — burchak qavslar bilan `User | null` ni yozing.", '<User | null>', "Generic argument.", ['<User|null>', '<null | User>']),
      fill("React chiza oladigan har qanday narsa tipi: `React.____`", 'ReactNode', "children uchun.", []),
    ],
  });

  /* 15 */
  lesson({
    title: 'Zod va .d.ts',
    intro: "Runtime validatsiya: Zod sxemalari va z.infer; .d.ts deklaratsiya fayllari, declare va @types paketlari.",
    theory: {
      analogy: { icon: '🛃', title: "Bojxona va pasport", text: "TS tiplari — ichki qoidalar, ular faqat sizning kodingizda ishlaydi. Tashqaridan kelgan yuk (API javobi, forma, localStorage) bojxonadan o'tishi kerak — Zod shu bojxona. .d.ts esa chet el mahsulotiga yopishtirilgan pasport: \"ichida nima borligi\"." },
      sections: [
        { heading: 'Nega runtime validatsiya kerak', text: "`const user = (await res.json()) as User` — bu tekshiruv emas, va'da. Server maydon nomini o'zgartirsa, xato ancha keyin, boshqa joyda chiqadi. Chegara (boundary — tizim chegarasi) da ma'lumotni haqiqatan tekshirish kerak: API, forma, URL parametrlari, localStorage." },
        { heading: 'Zod asoslari', text: "Zod — sxema kutubxonasi. Sxema runtime tekshiruvni ham, TS tipini ham bitta joydan beradi: `const User = z.object({ id: z.number(), name: z.string().min(1), email: z.string().email().optional() })`. `type User = z.infer<typeof User>` — tipni qo'lda yozmaysiz." },
        { code: { lang: 'ts', text: "import { z } from 'zod';\nconst User = z.object({\n  id: z.number(),\n  name: z.string().min(1),\n  role: z.enum(['admin', 'user']),\n});\ntype User = z.infer<typeof User>;\n\nconst res = User.safeParse(await r.json());\nif (!res.success) console.log(res.error.issues);\nelse res.data.role; // 'admin' | 'user'" } },
        { heading: 'parse va safeParse', text: "`Schema.parse(x)` — mos bo'lmasa xato tashlaydi, mos bo'lsa toza qiymat qaytaradi. `safeParse(x)` — xato tashlamaydi, `{ success: true, data }` yoki `{ success: false, error }` qaytaradi (discriminated union!). Formalarda `z.coerce.number()` satrni songa aylantirib tekshiradi." },
        { heading: '.d.ts va declare', text: "Declaration file (deklaratsiya fayli) `.d.ts` faqat tiplardan iborat, unda kod yo'q. JS da yozilgan kutubxonaga tip berish uchun ishlatiladi. `declare const API_URL: string` — \"bu qiymat boshqa joyda bor, ishoning\". `declare module 'eski-lib' { export function f(x: string): number }` — tipsiz paketga tip." },
        { code: { lang: 'ts', text: "// env.d.ts\ndeclare const __APP_VERSION__: string;\ndeclare module '*.svg' {\n  const src: string;\n  export default src;\n}\ninterface Window { analytics?: { track(e: string): void } } // global kengaytirish" } },
        { heading: '@types paketlari', text: "Ko'p JS kutubxonalarining tiplari DefinitelyTyped da: `npm i -D @types/lodash`. Agar paketning `package.json` ida `types` maydoni bo'lsa, tiplar o'zi bilan keladi va @types kerak emas." },
        { callout: { kind: 'warn', text: "`declare` va `as` — TS ga \"menga ishon\" deyish. Ular hech narsani tekshirmaydi; noto'g'ri yozilsa, xato runtime da chiqadi." } },
      ],
      recap: ["as — va'da, Zod — haqiqiy tekshiruv.", "z.infer<typeof Schema> — sxemadan tip.", "safeParse — success bo'yicha discriminated union.", ".d.ts — faqat tiplar; declare — boshqa joyda bor deb aytish."],
    },
    defs: [
      ['Runtime validation (bajarilishdagi tekshiruv)', "ma'lumotni kod ishlayotganda haqiqatan tekshirish."],
      ['Schema (sxema)', "ma'lumot qanday bo'lishi kerakligining tavsifi, unga qarab tekshiriladi."],
      ['Declaration file (deklaratsiya fayli)', "faqat tiplardan iborat .d.ts fayl."],
    ],
    life: [['🧪', 'Sifat nazorati', "Zavod etiketkasida \"1 kg\" deb yozilgan, lekin do'kon tarozida o'lchab qabul qiladi. Etiketka — tip, tarozi — Zod."]],
    practice: [{ title: 'API', text: "Mahsulotlar API si uchun Zod sxemasini yozing va `safeParse` xatolarini konsolga chiqaring." }, { title: 'Global', text: "`vite-env.d.ts` ga `ImportMetaEnv` ichiga o'z `VITE_API_URL` o'zgaruvchingizni qo'shing." }],
    items: [
      ch("`const u = data as User` nimani kafolatlaydi?", "Hech narsani, faqat TS ga va'da", ["data ni User ga aylantiradi", "Runtime da maydonlarni tekshiradi", "Ortiqcha maydonlarni o'chiradi"], "as — type assertion, runtime da yo'q."),
      ch("Zod sxemasidan TS tipi qanday olinadi?", 'z.infer<typeof User>', ['typeof User', 'z.type(User)', 'User.type'], "typeof User — sxema obyekti tipi; z.infer undan ma'lumot tipini chiqaradi."),
      ch("`User.parse(bad)` noto'g'ri ma'lumotda nima qiladi?", 'Xato tashlaydi', ["undefined qaytaradi", "{ success: false } qaytaradi", "Ma'lumotni tuzatadi"], "safeParse esa xato tashlamaydi."),
      ch("`safeParse` natijasini qanday toraytirasiz?", "if (res.success) bilan", ["try/catch bilan", "res.data borligini typeof bilan", "instanceof ZodError bilan"], "success — discriminant maydon."),
      ch(".d.ts faylida nima bo'lmaydi?", 'Bajariladigan kod', ['interface lar', 'declare e\'lonlari', 'type alias lar'], "Faqat tiplar, realizatsiya yo'q."),
      ch("`declare const VERSION: string;` nima qiladi?", "TS ga bu qiymat boshqa joyda borligini aytadi", ["VERSION ni yaratadi", "VERSION ga bo'sh satr beradi", "Runtime da tekshiradi"], "declare — faqat tip ma'lumoti."),
      ch("`import logo from './logo.svg'` xato bersa, nima kerak?", "declare module '*.svg' e'loni", ["@types/svg paketi", "tsconfig da strict: false", "SVG ni .ts ga aylantirish"], "Fayl turi uchun modul deklaratsiyasi."),
      ch("Qachon `@types/paket` o'rnatish kerak emas?", "Paket tiplarini o'zi bilan olib kelsa", ["Paket juda kichik bo'lsa", "Faqat Node da ishlatilsa", "strict o'chiq bo'lsa"], "package.json da `types` maydoni bo'lsa."),
      ch("Forma maydonidan kelgan '25' ni son sifatida tekshirish uchun?", 'z.coerce.number()', ['z.number()', 'z.string().number()', 'z.parse(Number)'], "coerce avval Number() qiladi, keyin tekshiradi."),
      fill("Zod da ixtiyoriy maydon: `z.string().____()`", 'optional', "optional() — undefined bo'lishi mumkin.", []),
      order("API javobini xavfsiz olish", ['const raw = await res.json();', 'const r = User.safeParse(raw);', 'if (!r.success) return;', 'use(r.data);'], "Olish, tekshirish, toraytirish, ishlatish."),
    ],
  });

  /* 16 */
  lesson({
    title: 'TypeScript takrori',
    intro: "Modulning asosiy g'oyalari bir joyda: tiplar, toraytirish, generics, tip darajasidagi vositalar va chegaradagi tekshiruv.",
    theory: {
      analogy: { icon: '🗺️', title: "Xarita", text: "Endi sizda butun xarita bor: oddiy tiplar — ko'chalar, union va narrowing — chorrahalar, generics — avtomagistral, mapped va conditional types — xaritani o'zi chizadigan mashina. Takror — shu xaritada adashmay yurishni mashq qilish." },
      sections: [
        { heading: 'Asosiy qoida: tiplar kompilyatsiyada', text: "Barcha tiplar o'chadi. Shuning uchun TS ichki kodni himoya qiladi, tashqi ma'lumotni esa runtime tekshiruv (typeof, in, Zod) himoya qiladi. `any` va `as` — himoyani o'chirish; `unknown` va type guard — xavfsiz yo'l." },
        { heading: 'Modellashtirish', text: "Holatni discriminated union bilan, ro'yxatlarni literal union yoki `as const` bilan yozing. Mumkin bo'lmagan holat tipda ham ifodalanmasin. `switch` + `never` — yangi holat qo'shilganda hamma joyni topish." },
        { heading: 'Qayta ishlatish', text: "Funksiyalar uchun generics va constraint lar (`K extends keyof T`). Tiplarni takrorlamang: `typeof`, `keyof`, `T['k']`, `ReturnType`, `Awaited`, `Pick`, `Omit` bilan mavjudidan chiqaring." },
        { code: { lang: 'ts', text: "const STATUSES = ['draft', 'published'] as const;\ntype Status = (typeof STATUSES)[number];\ntype Post = { id: number; title: string; status: Status };\ntype NewPost = Omit<Post, 'id'>;\nfunction byStatus<T extends { status: Status }>(list: T[], s: Status): T[] {\n  return list.filter((x) => x.status === s);\n}" } },
        { heading: 'Tip darajasida dasturlash', text: "Mapped type — kalitlar ustida aylanish, conditional type — shart, infer — ajratib olish, template literal — satr qoidalari. Ular tayyor utility larning ichki tuzilishi; ularni bilish murakkab kutubxona tiplarini o'qishga yordam beradi." },
        { callout: { kind: 'tip', text: "Kundalik ishda tartib: avval inference ga ishoning, chegaralarda aniq tip yozing, faqat takrorlanish paydo bo'lganda generic va tip vositalariga o'ting." } },
      ],
      recap: ["Tiplar — kompilyatsiyada, tekshiruv — chegarada.", "Union + narrowing + never — xavfsiz holatlar.", "Generics + keyof — qayta ishlatiladigan funksiyalar.", "Mavjud tipdan chiqaring, qayta yozmang."],
    },
    defs: [
      ['Boundary (tizim chegarasi)', "ma'lumot tashqaridan kod ichiga kiradigan joy: API, forma, storage."],
      ['Single source of truth (yagona haqiqat manbai)', "ma'lumot bir joyda yoziladi, qolgani undan chiqariladi."],
    ],
    life: [['🏗️', 'Qurilish nazorati', "Loyiha chizmasi (tiplar) va qurilishdagi tekshiruv (runtime) — ikkalasi ham kerak. Biri ikkinchisini almashtirmaydi."]],
    practice: [{ title: 'Kichik loyiha', text: "Todo ilovasini to'liq TS da yozing: state discriminated union, API Zod bilan, komponentlar generic." }, { title: 'Tip testlari', text: "O'zingiz yozgan 5 ta utility uchun `Expect<Equal<...>>` testlarini yozing." }],
    items: [
      ch("Tashqi API ma'lumotini qaysi tip bilan qabul qilish to'g'ri?", 'unknown, keyin tekshiruv', ['any', 'as User', 'object'], "unknown + guard yoki Zod."),
      ch("`let x = 'a'` va `const y = 'a'` tiplari?", "string va 'a'", ["'a' va 'a'", "string va string", "'a' va string"], "let kengayadi, const literal qoladi."),
      ch("Hamma maydoni ixtiyoriy, id siz tip?", "Partial<Omit<T, 'id'>>", ["Omit<Partial<T>>", "Pick<Partial<T>, 'id'>", "Required<Omit<T, 'id'>>"], "Avval id ni olib tashlash, keyin ixtiyoriy qilish (tartibi bu yerda farq qilmaydi)."),
      ch("`type T = string extends 'a' ? 1 : 2`?", '2', ['1', '1 | 2', 'never'], "string 'a' ga mos emas — u kengroq."),
      ch("`type U = 'a' extends string ? 1 : 2`?", '1', ['2', '1 | 2', 'never'], "Literal 'a' string ga mos."),
      ch("`(typeof X)[number]` qachon ishlatiladi?", "Massiv qiymatidan element union olish uchun", ["Obyekt kalitlarini olish uchun", "Funksiya natijasini olish uchun", "Sonni tipga aylantirish uchun"], "as const massiv → literal union."),
      ch("Switch da yangi holat unutilganini qaysi qator ushlaydi?", "const n: never = s;", ["default: return null;", "case undefined:", "s as never;"], "Exhaustiveness check."),
      ch("`function f<T>(x: T): T` va `function f(x: unknown): unknown` farqi?", "Generic kirish-chiqish tipini bog'laydi", ["Hech qanday farqi yo'q", "unknown versiya tezroq", "Generic runtime da tekshiradi"], "f(5) generic da number qaytaradi."),
      ch("`satisfies` qachon `: T` dan afzal?", "Aniq tipni saqlab, mosligini tekshirish kerak bo'lsa", ["Runtime tekshiruv kerak bo'lsa", "Tipni kengaytirish kerak bo'lsa", "any ni yashirish kerak bo'lsa"], "satisfies tekshiradi, lekin kengaytirmaydi."),
      fill("Tiplarni tekshirib, JS yozmaydigan buyruq: `tsc ____`", '--noEmit', "CI uchun tez tekshiruv.", ['--noemit', 'noEmit']),
      order("Xavfsiz ma'lumot oqimi", ['unknown qabul qilish', 'Zod bilan tekshirish', 'success bo\'yicha toraytirish', 'aniq tip bilan ishlatish'], "Chegarada tekshirish, ichkarida ishonish."),
    ],
  });
};
