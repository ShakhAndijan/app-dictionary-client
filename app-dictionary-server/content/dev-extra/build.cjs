// Extra theory for the Build tools and linters module, keyed by lesson order.
const E = (what, uses, tip, mistakes) => ({ what, uses, tip, mistakes });
module.exports = {
  1: E(
    "Bundler — entry fayldan boshlab import lar bo'yicha bog'liqlik grafini quradigan va modullarni brauzer uchun bir nechta optimallashtirilgan faylga yig'adigan vosita.",
    [['Production build da', "yuzlab modulni bir nechta chunk ga yig'ish."], ["npm paketlar bilan", "`'react'` kabi yalang'och nomlarni haqiqiy faylga aylantirish."], ['TS va JSX da', "brauzer tushunadigan JS ga o'girish."]],
    "ESM statik — bundler uni oldindan tahlil qila oladi; CommonJS dinamik.",
    [["Transpiler va bundler ni bir narsa deb o'ylash.", "Transpiler — bitta fayl sintaksisi, bundler — modullar grafi.", "Ko'p vositalar ikkalasini qiladi, lekin vazifalar boshqa."], ["Hech kim import qilmagan fayl ham bundle ga kiradi deb o'ylash.", "Grafga faqat entry dan yetib boriladiganlar kiradi.", "Ishlatilmaydigan fayl hajmga ta'sir qilmaydi."]],
  ),
  2: E(
    "Tree shaking ishlatilmagan export larni, code splitting esa kerak bo'lganda yuklanadigan chunk larni hosil qiladi; content hash esa fayllarni xavfsiz keshlash imkonini beradi.",
    [["Katta kutubxonalarda", "faqat import qilingan funksiyalarni qoldirish."], ["Kam ochiladigan sahifalarda", "`lazy(() => import())` bilan alohida chunk."], ['Deploy da', "hash li fayllarga 1 yillik kesh, index.html ga no-cache."]],
    "sideEffects: false yozsangiz, CSS import larini istisno qilishni unutmang.",
    [["`import _ from 'lodash'` bilan bitta funksiya olish.", "lodash-es dan nomli import.", "Butun kutubxona bundle ga tushadi."], ["index.html ni uzoq keshlash.", "index.html — no-cache.", "Foydalanuvchi deploy dan keyin ham eski versiyani ko'radi."]],
  ),
  3: E(
    "Vite — dev rejimida brauzerning native ESM i ustida ishlaydigan, faqat so'ralgan modulni o'giradigan va npm paketlarni oldindan yig'adigan tez build vositasi.",
    [['Dev serverda', "soniyada ishga tushish va HMR."], ['Backend bilan ishlashda', "`server.proxy` bilan CORS siz so'rovlar."], ["Uzun import yo'llarida", "`resolve.alias` + tsconfig `paths`."]],
    "server.* sozlamalari faqat dev serverga tegishli — production ga ta'sir qilmaydi.",
    [["Alias ni faqat vite.config ga yozish.", "tsconfig.json `paths` ga ham qo'shing.", "TypeScript va IDE import ni topa olmaydi."], ["Paket yangilangandan keyin eski kesh bilan ishlash.", "`vite --force`.", "node_modules/.vite da eski pre-bundle qoladi."]],
  ),
  4: E(
    "Vite env tizimi .env fayllardan faqat VITE_ prefiksli o'zgaruvchilarni build vaqtida koddagi import.meta.env ga satr sifatida joylaydi; mode qaysi fayl o'qilishini belgilaydi.",
    [['Turli muhitlarda', "`.env.development`, `.env.staging`, `.env.production`."], ['Rasm va shriftlarda', "src/assets — hash va inline, public — o'zgarishsiz."], ["Sayt papkada joylashganda", "`base: '/app/'`."]],
    "Bundle dagi har bir VITE_ o'zgaruvchini butun dunyo o'qiy oladi.",
    [["VITE_ o'zgaruvchiga secret yozish.", "Sirlarni faqat backend da saqlang.", "Kalit JS faylda ochiq ko'rinadi."], ["`VITE_FLAG=false` ni boolean deb tekshirish.", "`=== 'true'` bilan solishtiring.", "'false' satri truthy."]],
  ),
  5: E(
    "Zamonaviy build zanjiri — tez transpiler (esbuild, SWC, Oxc), bundler (Rollup/Rolldown) va alohida tip tekshiruvchi (tsc) dan iborat; har biri o'z vazifasini bajaradi.",
    [['CI da', "`tsc --noEmit` bilan tip tekshiruvi."], ['Eski brauzerlarda', "build.target + polyfill (plugin-legacy)."], ["Production xatolarini o'qishda", "hidden source map + Sentry."]],
    "esbuild va SWC tip xatosini ko'rmaydi — buni tsc qiladi.",
    [["Dev server ishladi, demak tiplar to'g'ri deb o'ylash.", "Build skriptida `tsc -b` bo'lsin.", "Tip xatolari production gacha yetib boradi."], ["Target ni pasaytirib, yangi API lar ishlaydi deb kutish.", "API lar uchun polyfill qo'shing.", "Sintaksis o'girish metod qo'shmaydi."]],
  ),
  6: E(
    "Bundle tahlili — build natijasini o'lchash, treemap bilan eng katta modullarni topish va ularni yengilroq yoki kechroq yuklanadigan qilish jarayoni.",
    [['Sahifa sekin ochilsa', "visualizer bilan eng katta bloklarni topish."], ["Yangi paket qo'shishdan oldin", "bundlephobia da narxini ko'rish."], ['Har PR da', "size-limit bilan budjetni tekshirish."]],
    "Avval o'lchang, keyin optimallashtiring: eng katta 3 ta blokdan boshlang.",
    [["chunkSizeWarningLimit ni oshirib muammoni hal qildim deb o'ylash.", "Kodni bo'lak yoki yengilroq qiling.", "Foydalanuvchi baribir katta faylni yuklaydi."], ["Faqat gzip hajmiga qarash.", "Minify hajmi — CPU yuki.", "Telefonlar katta JS ni sekin parse qiladi."]],
  ),
  7: E(
    "ESLint — kodni AST ga aylantirib, qoidalar asosida mantiqiy xato va xavfli andozalarni topadigan linter; ESLint 9 da sozlama eslint.config.js dagi obyektlar massivi.",
    [["React kodida", "rules-of-hooks va exhaustive-deps."], ['Jamoaviy loyihada', "umumiy qoidalar va --max-warnings 0 bilan CI."], ['Eski kodda', "`--fix` bilan avtomatik tuzatish."]],
    "Flat config da keyingi obyekt oldingisini bosadi.",
    [["Qoida nomisiz `eslint-disable` yozish.", "Aniq qoida nomini ko'rsating.", "Boshqa haqiqiy xatolar ham yashirinadi."], ["ESLint bilan formatlash qoidalarini yuritish.", "Formatlashni Prettier ga topshiring.", "Qoidalar Prettier bilan to'qnashadi."]],
  ),
  8: E(
    "Prettier — kodni AST dan qayta chop etib, yagona ko'rinishga keltiradigan opinionated formatter; Biome esa formatter va linter ni bitta tez vositada beradi.",
    [['Jamoa uslubida', "PR larda bo'sh joy va tirnoq bahslarini yo'qotish."], ['CI da', "`prettier --check .`."], ['Muharrirda', "Format on Save va .editorconfig."]],
    "eslint-config-prettier doim config massivining oxirida bo'lsin.",
    [["eslint-plugin-prettier bilan Prettier ni qoida sifatida ishlatish.", "Prettier ni alohida ishga tushiring.", "Sekin va chalkash xabarlar beradi."], ["Mavjud loyihani formatlab, blame tarixini buzish.", "Alohida commit va .git-blame-ignore-revs.", "Har qatorning muallifi 'formatlash' bo'lib qoladi."]],
  ),
  9: E(
    "Husky va lint-staged commit dan oldin faqat o'zgargan fayllarni tez tekshiradi, commitlint xabarni tekshiradi, CI esa har push va PR da to'liq tekshiruvni bajaradi.",
    [['Har commit da', "lint-staged bilan eslint --fix va prettier."], ['Reliz da', "Conventional Commits dan avtomatik versiya va CHANGELOG."], ['Har PR da', "GitHub Actions: npm ci, lint, typecheck, test, build."]],
    "Hook — tez filtr, CI — chetlab bo'lmaydigan yakuniy darvoza.",
    [["Og'ir test va build ni pre-commit ga qo'yish.", "Ularni pre-push yoki CI ga o'tkazing.", "Dasturchilar --no-verify ga o'rganadi."], ["CI da `npm install` ishlatish.", "`npm ci` va lockfile.", "Har ishga tushishda boshqa versiyalar kelishi mumkin."]],
  ),
};
