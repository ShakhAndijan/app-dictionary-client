// Extra theory for the TypeScript module, keyed by lesson order.
const E = (what, uses, tip, mistakes) => ({ what, uses, tip, mistakes });
module.exports = {
  1: E(
    "TypeScript — JavaScript ga tiplar qo'shadigan til va uni tekshiradigan kompilyator. Natija baribir oddiy JavaScript.",
    [['Katta loyihada', "o'zgarish qayerni buzishini darhol ko'rish."], ['Jamoada', "funksiya nima olib, nima qaytarishi kodda yozilgan."], ['Refaktoringda', "nomni o'zgartirsangiz hamma joy yangilanadi."]],
    "Yangi loyihada strict ni birinchi kundan yoqing.",
    [["Vite build o'tdi — demak tip xatosi yo'q deb o'ylash.", "tsc --noEmit ni alohida ishga tushiring.", 'Vite tiplarni tekshirmaydi.'], ['Tiplar runtime da ham tekshiradi deb ishonish.', "Tashqi ma'lumotni alohida tekshiring.", "Tiplar kompilyatsiyada o'chadi."]],
  ),
  2: E(
    "Asosiy tiplar — primitivlar, massivlar, tuple lar va maxsus any, unknown, never, void tiplari.",
    [["Funksiya parametrlarida", "tipni doim yozish."], ['JSON va tashqi ma\'lumotda', 'unknown.'], ['Aniq uzunlikdagi juftlikda', 'tuple.']],
    "any o'rniga unknown.",
    [["Har o'zgaruvchiga tip yozish.", "Inference ga ishoning, parametrlarga yozing.", "Kod shovqinli bo'ladi."], ["Bo'sh massivni tipsiz boshlash.", "let list: string[] = [] deb yozing.", "Tip noaniq qoladi."]],
  ),
  3: E(
    "Obyekt tiplari — obyekt qaysi maydonlarga ega ekanini, qaysilari ixtiyoriy yoki o'zgarmasligini tasvirlaydi.",
    [['API modellarida', 'interface User.'], ["Konfiguratsiyada", 'readonly maydonlar.'], ["Lug'atlarda", 'index signature yoki Record.']],
    "Shakl muhim, nom emas.",
    [["readonly ni runtime himoya deb o'ylash.", "Kerak bo'lsa Object.freeze.", "Tip o'chadi, qiymat o'zgaradi."], ["Optional maydonni tekshirmasdan ishlatish.", "?. yoki if bilan tekshiring.", "undefined xatosi chiqadi."]],
  ),
  4: E(
    "Union — bir nechta tipdan biri, intersection — hammasi birga. Literal union lar qiymatlarni aniq ro'yxat bilan cheklaydi.",
    [['Variantlar ro\'yxatida', "'sm' | 'md' | 'lg'."], ['Bir nechta shaklni birlashtirishda', 'A & B.'], ["Ro'yxatdan tip olishda", 'as const.']],
    "Union da faqat umumiy narsani ishlatsa bo'ladi.",
    [["Union qiymatda bitta variantning metodini chaqirish.", "Avval toraytiring.", "Kompilyatsiya xatosi."], ["Ziddiyatli maydonli tiplarni & bilan birlashtirish.", "Maydon tiplarini moslang.", "Maydon never bo'lib qoladi."]],
  ),
  5: E(
    "Narrowing — oddiy JS tekshiruvlari yordamida union tipning aniq variantiga o'tish.",
    [['Formatlashda', 'typeof.'], ['Xatoni qayta ishlashda', 'instanceof Error.'], ['Turli shakldagi obyektlarda', 'in operatori.']],
    "Erta return — eng toza toraytirish.",
    [["if (count) bilan null ni tekshirish.", "count !== null deb yozing.", "0 ham chiqib ketadi."], ["typeof x === 'object' ni null dan xoli deb o'ylash.", "x !== null ni qo'shing.", "typeof null — 'object'."]],
  ),
  6: E(
    "Type guard — tipni toraytiruvchi o'z funksiyangiz; discriminated union — umumiy belgi maydonli variantlar.",
    [["So'rov holatlarida", "status: 'loading' | 'error' | 'ok'."], ["API ma'lumotini filtrlashda", 'isUser(v): v is User.'], ['Reducer action larida', 'type maydoni.']],
    "default da never — kelajakdagi o'zingizga sovg'a.",
    [["Holatni ko'p optional maydon bilan yozish.", "Discriminated union yozing.", "Mumkin bo'lmagan holatlar paydo bo'ladi."], ["Type guard ichida yuzaki tekshirish.", "Hamma kerakli maydonni tekshiring.", "TS predikatga ko'r-ko'rona ishonadi."]],
  ),
  7: E(
    "Funksiya tiplari — parametrlar va natijani, callback larni hamda bir nechta chaqirish usullarini tasvirlaydi.",
    [['Callback parametrlarda', '(e: T) => void.'], ['Turli kirishli API da', 'overload.'], ['Ixtiyoriy sozlamalarda', 'default parametr.']],
    "Ochiq funksiyalarning natija tipini yozing.",
    [["Overload ni keraksiz ishlatish.", "Avval union yoki generic sinang.", "Kod murakkablashadi."], ["Rest parametrga massiv uzatish.", "...arr bilan yoying.", "Tip mos kelmaydi."]],
  ),
  8: E(
    "Generics — funksiya, tip yoki klassni tip parametri bilan yozib, turli tiplar uchun xavfsiz qayta ishlatish.",
    [['Konteynerlarda', 'Box<T>, Stack<T>.'], ['API javoblarida', 'ApiResponse<T>.'], ['Obyekt maydonini olishda', 'K extends keyof T.']],
    "Generic kirish va chiqishni bog'lasin.",
    [["any[] qabul qilib any qaytarish.", "<T>(x: T[]): T yozing.", "Natija tipi yo'qoladi."], ['Cheklovsiz T dan maydon o\'qish.', 'T extends { ... } qo\'shing.', 'Kompilyatsiya xatosi.']],
  ),
  9: E(
    "keyof, typeof va indexed access — mavjud tip va qiymatlardan yangi tiplarni qayta yozmasdan chiqarish vositalari.",
    [['Konfiguratsiyadan tip olishda', 'typeof config.'], ['Kalit parametrlarida', 'keyof T.'], ['Ichki maydon tipida', "T['a']['b']."]],
    "keyof typeof — obyekt kalitlari union i.",
    [["Tipda nuqta bilan maydon o'qish.", "T['key'] yozing.", 'Sintaksis xatosi.'], ["Qiymatga keyof qo'llash.", "Avval typeof qiling.", "Qiymat tip emas."]],
  ),
  10: E(
    "Utility types — TS bilan keladigan tayyor tip yordamchilari: maydonlarni tanlash, olib tashlash, ixtiyoriy qilish va funksiyadan tip olish.",
    [['CRUD formalarida', "Omit<T, 'id'>, Partial."], ["Tarjima lug'atlarida", 'Record.'], ['Async funksiya natijasida', 'Awaited<ReturnType<...>>.']],
    "Pick kalit imlosini tekshiradi, Omit — yo'q.",
    [["async funksiyada ReturnType ni ma'lumot deb o'ylash.", "Awaited bilan o'rang.", 'Promise<T> qoladi.'], ["Tiplarni qo'lda nusxalash.", "Pick/Omit bilan chiqaring.", "Biri o'zgarsa ikkinchisi eskiradi."]],
  ),
  11: E(
    "Mapped types — kalitlar ustidan aylanib, har maydonga bir xil o'zgartirish qo'llaydigan tiplar.",
    [['Forma holatlarida', "{ [K in keyof T]: boolean }."], ['Getter va handler nomlarida', 'as bilan qayta nomlash.'], ["Chuqur muzlatishda", 'DeepReadonly.']],
    "-? va -readonly modifikatorni olib tashlaydi.",
    [["Readonly ni chuqur deb o'ylash.", "DeepReadonly yozing.", "Ichki obyekt o'zgaradi."], ["as da Capitalize ga K ni to'g'ridan-to'g'ri berish.", "string & K yozing.", "K symbol bo'lishi mumkin."]],
  ),
  12: E(
    "Conditional types — tip darajasidagi shart; infer — mos kelgan qismni nomlab ajratib olish.",
    [['O\'z utility larida', 'MyReturnType.'], ['Promise ichini olishda', 'infer V.'], ['Union filtrlashda', 'Exclude kabi.']],
    "Taqsimlanishni [T] bilan to'xtating.",
    [["Union berilganda bitta natija kutish.", "Distributiv xatti-harakatni hisobga oling.", "Natija union bo'ladi."], ["infer ni shartdan tashqarida yozish.", "Faqat extends ichida.", 'Sintaksis xatosi.']],
  ),
  13: E(
    "Template literal types — satr qoliplari tiplari; satisfies — qiymatni tipga mosligini tekshirib, aniq tipini saqlovchi operator.",
    [['CSS qiymatlarida', '`${number}px`.'], ['Hodisa nomlarida', '`on${Capitalize<T>}`.'], ['Konfiguratsiyada', 'as const satisfies.']],
    "satisfies tekshiradi, lekin kengaytirmaydi.",
    [["Konfiguratsiyaga : Type yozib, aniq tipni yo'qotish.", "satisfies ishlating.", "Avtomatik taklif kamayadi."], ["enum ni hamma joyda ishlatish.", "Literal union yoki as const.", "Ortiqcha runtime kod."]],
  ),
  14: E(
    "React + TypeScript — komponent props, state, hodisa va ref larni tiplash usullari.",
    [['Komponent API sida', 'Props tipi.'], ["Bo'sh boshlanadigan state da", 'useState<T | null>(null).'], ['Reducer da', 'Action discriminated union.']],
    "Hodisa tipini inline yozib, hover bilan bilib oling.",
    [["useState([]) ni tipsiz yozish.", "useState<string[]>([]).", "never[] bo'lib qoladi."], ["ref.current ni tekshirmasdan ishlatish.", "ref.current?.focus().", "null bo'lishi mumkin."]],
  ),
  15: E(
    "Zod — runtime da ma'lumotni sxema bo'yicha tekshirib, TS tipini ham beradigan kutubxona; .d.ts — faqat tiplardan iborat deklaratsiya fayllari.",
    [['API javoblarida', 'safeParse.'], ['Formalarda', 'z.coerce.'], ['Tipsiz paket va global o\'zgaruvchilarda', 'declare.']],
    "Chegarada tekshiring, ichkarida ishoning.",
    [["res.json() as User yozish.", "Sxema bilan tekshiring.", "Noto'g'ri ma'lumot ichkariga kiradi."], ["Tipni sxemadan alohida qo'lda yozish.", "z.infer ishlating.", "Ikkalasi bir-biridan uzoqlashadi."]],
  ),
  16: E(
    "Takror — modul g'oyalarini bir joyga yig'ish: tiplar kompilyatsiyada, tekshiruv chegarada, qayta ishlatish generics va tip vositalari bilan.",
    [["Yangi loyiha boshlashda", 'strict + tsc --noEmit.'], ['Holat modellashda', 'discriminated union.'], ['Tiplarni takrorlamaslikda', 'typeof, keyof, utility types.']],
    "Inference → chegarada aniq tip → kerak bo'lsa generic.",
    [["any va as bilan xatolarni yashirish.", "unknown va guard ishlating.", "Xato runtime ga ko'chadi."], ["Murakkab tiplarni testsiz yozish.", "Expect<Equal<...>> bilan tekshiring.", "Kutilmagan natija."]],
  ),
};
