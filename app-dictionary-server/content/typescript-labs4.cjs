// TypeScript labs, lessons 13-16. Lesson 14 gets a tiny React stand-in (types named as in @types/react, plus h() and
// useState) and lesson 15 a tiny Zod stand-in, both as ready-made setup code shown next to the editor.
const REACT = `// Mini React: @types/react dagi nomlar, kichik qismi. JSX o'rniga h(tur, props, ...bolalar).
declare namespace React {
  type ReactNode = string | number | boolean | null | undefined | ReactElement | ReactNode[];
  interface ReactElement { type: string; props: { [key: string]: unknown; children: ReactNode[] } }
  interface ChangeEvent<T> { target: T }
  interface FormEvent<T> { currentTarget: T; preventDefault(): void }
}
interface HTMLInputElement { value: string }
interface HTMLFormElement { reset(): void }
function h(type: string, props: Record<string, unknown> | null, ...children: React.ReactNode[]): React.ReactElement {
  return { type, props: { ...props, children } };
}
function useState<S>(initial: S): [S, (next: S) => void] {
  let value = initial;
  return [value, (next) => { value = next; }];
}`;

const ZOD = `// Mini Zod: haqiqiy Zod API sining kichik nusxasi.
interface Schema<T> {
  readonly _type: T;
  check(v: unknown, path: string): T;
  parse(v: unknown): T;
  safeParse(v: unknown): { success: true; data: T } | { success: false; error: string };
  optional(): Schema<T | undefined>;
}
namespace z {
  export type infer<S extends Schema<any>> = S['_type'];
  function make<T>(check: (v: unknown, path: string) => T): Schema<T> {
    return {
      _type: undefined as T,
      check,
      parse: (v) => check(v, 'qiymat'),
      safeParse(v) {
        try { return { success: true, data: check(v, 'qiymat') }; }
        catch (e) { return { success: false, error: (e as Error).message }; }
      },
      optional: () => make<T | undefined>((v, p) => (v === undefined ? undefined : check(v, p))),
    };
  }
  const prim = <T>(name: string, ok: (v: unknown) => boolean) => () =>
    make<T>((v, p) => { if (!ok(v)) throw new Error(p + ': ' + name + ' kutilgan'); return v as T; });
  export const string = prim<string>('satr', (v) => typeof v === 'string');
  export const number = prim<number>('son', (v) => typeof v === 'number' && !Number.isNaN(v));
  export const boolean = prim<boolean>('boolean', (v) => typeof v === 'boolean');
  export function object<S extends Record<string, Schema<any>>>(shape: S): Schema<{ [K in keyof S]: S[K]['_type'] }> {
    return make((v, p) => {
      if (typeof v !== 'object' || v === null) throw new Error(p + ': obyekt kutilgan');
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(shape)) out[k] = shape[k].check((v as Record<string, unknown>)[k], p === 'qiymat' ? k : p + '.' + k);
      return out as { [K in keyof S]: S[K]['_type'] };
    });
  }
  export function array<T>(item: Schema<T>): Schema<T[]> {
    return make((v, p) => {
      if (!Array.isArray(v)) throw new Error(p + ': massiv kutilgan');
      return v.map((x, i) => item.check(x, p + '[' + i + ']'));
    });
  }
}`;

module.exports = ({ S }) => ({
  13: [
    S('Piksel', "`Px` — son + `px` shaklidagi satr tipi. `px(n)` shunday satr qaytarsin.",
      "type Px = string;\nfunction px(n: number): Px {\n  return n + 'px';\n}",
      'type Px = `${number}px`;\nfunction px(n: number): Px {\n  return `${n}px`;\n}',
      [['px(12)', "'12px'"], ["const ok: Px = '1.5px';", 'type'], ["const bad: Px = '10';", 'error']],
      "Shablon: `${number}px`."),
    S('Burchaklar', "`Corner` — `top`/`bottom` va `left`/`right` ning barcha `-` bilan birikmalari.",
      'type Corner = string;',
      "type Corner = `${'top' | 'bottom'}-${'left' | 'right'}`;",
      [["type T = Expect<Equal<Corner, 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>>;", 'type']],
      "Union lar shablonda ko'paytiriladi."),
    S('Hodisa nomi', "`EventName<T>` — `on` + T ning birinchi harfi katta.",
      'type EventName<T extends string> = T;',
      'type EventName<T extends string> = `on${Capitalize<T>}`;',
      [["type T = Expect<Equal<EventName<'click'>, 'onClick'>>;", 'type'], ["type T = Expect<Equal<EventName<'key' | 'scroll'>, 'onKey' | 'onScroll'>>;", 'type']],
      "Capitalize."),
    S('px ni ajratish', "`ParsePx<T>` — `'16px'` dan `'16'` ni ajratib olsin, mos kelmasa `never`.",
      'type ParsePx<T> = T;',
      'type ParsePx<T> = T extends `${infer N}px` ? N : never;',
      [["type T = Expect<Equal<ParsePx<'16px'>, '16'>>;", 'type'], ["type T = Expect<Equal<ParsePx<'16rem'>, never>>;", 'type']],
      "Shablon ichida infer."),
    S('satisfies', "`theme` ning `: Theme` annotatsiyasi aniq tipni yo'qotyapti. Uni `satisfies` ga almashtiring, shunda `primary` satr ekani ma'lum bo'ladi.",
      "type Theme = Record<'primary' | 'spacing', string | number[]>;\nconst theme: Theme = { primary: '#06f', spacing: [4, 8, 16] };\nfunction primaryUpper(): string {\n  return theme.primary.toUpperCase();\n}",
      "type Theme = Record<'primary' | 'spacing', string | number[]>;\nconst theme = { primary: '#06f', spacing: [4, 8, 16] } satisfies Theme;\nfunction primaryUpper(): string {\n  return theme.primary.toUpperCase();\n}",
      [['primaryUpper()', "'#06F'"], ['const n: number = theme.spacing[0];', 'type']],
      "satisfies tekshiradi, lekin kengaytirmaydi."),
    S("enum o'rniga", "`enum Role` ni `as const` obyekt va bir xil nomli `Role` tipiga almashtiring (qiymatlar `'ADMIN' | 'USER'`).",
      "enum Role {\n  Admin = 'ADMIN',\n  User = 'USER',\n}",
      "const Role = { Admin: 'ADMIN', User: 'USER' } as const;\ntype Role = (typeof Role)[keyof typeof Role];",
      [['Role.Admin', "'ADMIN'"], ["type T = Expect<Equal<Role, 'ADMIN' | 'USER'>>;", 'type'], ["const r: Role = 'USER';", 'type']],
      "Qiymat va tip bir xil nomda yashay oladi."),
    S('Route parametrlari', "`Params<T>` — `'/users/:id/posts/:postId'` dan `'id' | 'postId'` ni chiqarsin.",
      'type Params<T extends string> = string;',
      'type Params<T extends string> =\n  T extends `${string}:${infer P}/${infer Rest}`\n    ? P | Params<`/${Rest}`>\n    : T extends `${string}:${infer P}`\n      ? P\n      : never;',
      [["type T = Expect<Equal<Params<'/users/:id/posts/:postId'>, 'id' | 'postId'>>;", 'type'], ["type T = Expect<Equal<Params<'/about'>, never>>;", 'type'], ["type T = Expect<Equal<Params<'/u/:id'>, 'id'>>;", 'type']],
      "Rekursiya: birinchi parametr + qolgan qism."),
    S("CSS uzunligi", "`Length` — son va `px`, `rem` yoki `%`. `isLength` satrni regex bilan tekshiruvchi type guard bo'lsin.",
      'type Length = string;\nfunction isLength(v: string): boolean {\n  return true;\n}',
      "type Length = `${number}${'px' | 'rem' | '%'}`;\nfunction isLength(v: string): v is Length {\n  return /^-?\\d+(\\.\\d+)?(px|rem|%)$/.test(v);\n}",
      [["isLength('10px')", 'true'], ["isLength('1.5rem')", 'true'], ["isLength('10')", 'false'], ["const l: Length = '50%';", 'type'], ["const l: Length = '50vh';", 'error']],
      "Tip va runtime tekshiruv bir-birini to'ldiradi."),
    S('as const satisfies', "`ROUTES` qiymatlari literal bo'lib qolsin va hammasi `/` bilan boshlanishi tekshirilsin.",
      "const ROUTES = { home: '/', about: '/about' };",
      "const ROUTES = { home: '/', about: '/about' } as const satisfies Record<string, `/${string}`>;",
      [["type T = Expect<Equal<(typeof ROUTES)['about'], '/about'>>;", 'type'], ['ROUTES.home', "'/'"]],
      "Ikkalasi birga."),
    S('Katta harfli kalitlar', "`UpperKeys<T>` — kalitlar katta harfda. `upperKeys(o)` runtime da ham shunday obyekt qaytarsin.",
      'type UpperKeys<T> = T;\nfunction upperKeys<T extends object>(o: T): UpperKeys<T> {\n  return o;\n}',
      'type UpperKeys<T> = { [K in keyof T as Uppercase<string & K>]: T[K] };\nfunction upperKeys<T extends object>(o: T): UpperKeys<T> {\n  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toUpperCase(), v])) as UpperKeys<T>;\n}',
      [["upperKeys({ id: 1, name: 'a' })", "{ ID: 1, NAME: 'a' }"], ['type T = Expect<Equal<UpperKeys<{ id: number; name: string }>, { ID: number; NAME: string }>>;', 'type']],
      "Uppercase + key remapping."),
  ],
  14: [
    S('Button props', "`ButtonProps`: `label` (satr), ixtiyoriy `variant` (`'primary' | 'ghost'`, standart `'primary'`) va `onClick`. `Button` `h('button', { className: variant, onClick }, label)` qaytarsin.",
      "function Button(props: any) {\n  return h('button', null, props.label);\n}",
      "type ButtonProps = {\n  label: string;\n  variant?: 'primary' | 'ghost';\n  onClick: () => void;\n};\nfunction Button({ label, variant = 'primary', onClick }: ButtonProps) {\n  return h('button', { className: variant, onClick }, label);\n}",
      [["Button({ label: 'OK', onClick: () => {} }).props.className", "'primary'"], ["Button({ label: 'OK', variant: 'ghost', onClick: () => {} }).props.children", "['OK']"], ["Button({ label: 'OK', variant: 'red', onClick: () => {} });", 'error'], ["Button({ label: 'OK' });", 'error']],
      "Destructuring da default qiymat.", REACT),
    S('Card children', "`Card` `title` va `children: React.ReactNode` olsin, `h('section', null, h('h2', null, title), children)` qaytarsin.",
      "function Card({ title, children }: { title: string; children: string }) {\n  return h('section', null, h('h2', null, title), children);\n}",
      "type CardProps = { title: string; children: React.ReactNode };\nfunction Card({ title, children }: CardProps) {\n  return h('section', null, h('h2', null, title), children);\n}",
      [["Card({ title: 'A', children: 'matn' }).props.children[1]", "'matn'"], ["Card({ title: 'A', children: [1, h('b', null), null] });", 'type'], ["Card({ title: 'A' });", 'error']],
      "ReactNode hamma narsani qamraydi.", REACT),
    S('Keyin yuklanadigan user', "`user` avval `null`, keyin `User` bo'ladi. `useState` ga tipni generic bilan bering.",
      'type User = { id: number; name: string };\nconst [user, setUser] = useState(null);',
      'type User = { id: number; name: string };\nconst [user, setUser] = useState<User | null>(null);',
      [['user', 'null'], ["setUser({ id: 1, name: 'Ali' });\nsetUser(null);", 'type'], ["setUser({ id: 1 });", 'error']],
      "useState(null) tipi faqat null.", REACT),
    S("Bo'sh ro'yxat", "`todos` satrlar ro'yxati. `addTodo` yangi massivni `setTodos` ga bersin va uni qaytarsin.",
      'const [todos, setTodos] = useState([]);\nfunction addTodo(t: string) {\n  const next = [...todos, t];\n  setTodos(next);\n  return next;\n}',
      'const [todos, setTodos] = useState<string[]>([]);\nfunction addTodo(t: string): string[] {\n  const next = [...todos, t];\n  setTodos(next);\n  return next;\n}',
      [["addTodo('non')", "['non']"], ["setTodos(['a', 'b']);", 'type'], ['setTodos([1]);', 'error']],
      "useState([]) — never[].", REACT),
    S('Input hodisasi', "`handleName` input o'zgarish hodisasini olib, qiymatni bo'sh joylarsiz qaytarsin.",
      'function handleName(e) {\n  return e.target.value.trim();\n}',
      'function handleName(e: React.ChangeEvent<HTMLInputElement>): string {\n  return e.target.value.trim();\n}',
      [["handleName({ target: { value: '  Ali ' } })", "'Ali'"], ["handleName({ target: { value: 5 } });", 'error']],
      "React.ChangeEvent<HTMLInputElement>.", REACT),
    S('Forma yuborish', "`onSubmit(e, data)`: `e.preventDefault()` chaqirsin; email da `@` bo'lmasa `\"Email noto'g'ri\"`, bo'lsa formani tozalab (`reset()`) `'OK'` qaytarsin.",
      'function onSubmit(e: any, data: any) {\n  return \'OK\';\n}',
      "function onSubmit(e: React.FormEvent<HTMLFormElement>, data: { email: string }): string {\n  e.preventDefault();\n  if (!data.email.includes('@')) return \"Email noto'g'ri\";\n  e.currentTarget.reset();\n  return 'OK';\n}",
      [["(() => { let p = false; const r = onSubmit({ preventDefault() { p = true; }, currentTarget: { reset() {} } }, { email: 'a' }); return [p, r]; })()", "[true, \"Email noto'g'ri\"]"], ["(() => { let cleared = false; const r = onSubmit({ preventDefault() {}, currentTarget: { reset() { cleared = true; } } }, { email: 'a@b.uz' }); return [cleared, r]; })()", "[true, 'OK']"], ["onSubmit({ preventDefault() {}, currentTarget: { reset() {} } }, { mail: 'x' });", 'error']],
      "React.FormEvent<HTMLFormElement>.", REACT),
    S('Todo reducer', "`Action` — `add` (`text`), `toggle` (`id`), `remove` (`id`). `reducer` yangi massiv qaytarsin (`add` da id = `state.length + 1`).",
      "type Todo = { id: number; text: string; done: boolean };\nfunction reducer(state: Todo[], action: any): Todo[] {\n  return state;\n}",
      "type Todo = { id: number; text: string; done: boolean };\ntype Action =\n  | { type: 'add'; text: string }\n  | { type: 'toggle'; id: number }\n  | { type: 'remove'; id: number };\nfunction reducer(state: Todo[], action: Action): Todo[] {\n  switch (action.type) {\n    case 'add': return [...state, { id: state.length + 1, text: action.text, done: false }];\n    case 'toggle': return state.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));\n    case 'remove': return state.filter((t) => t.id !== action.id);\n  }\n}",
      [["reducer([], { type: 'add', text: 'Non' })", "[{ id: 1, text: 'Non', done: false }]"], ["reducer([{ id: 1, text: 'a', done: false }], { type: 'toggle', id: 1 })[0].done", 'true'], ["reducer([{ id: 1, text: 'a', done: false }], { type: 'remove', id: 1 })", '[]'], ["reducer([], { type: 'add' });", 'error']],
      "Action lar — discriminated union.", REACT),
    S('Generic List', "`List<T>` `items: T[]` va `render: (x: T) => React.ReactNode` olsin, `h('ul', null, ...items.map((x) => h('li', null, render(x))))` qaytarsin.",
      "function List({ items, render }: { items: any[]; render: (x: any) => any }) {\n  return h('ul', null);\n}",
      "function List<T>({ items, render }: { items: T[]; render: (x: T) => React.ReactNode }) {\n  return h('ul', null, ...items.map((x) => h('li', null, render(x))));\n}",
      [["List({ items: ['a', 'b'], render: (s) => s }).props.children.length", '2'], ["List({ items: [{ id: 1, name: 'A' }], render: (u) => u.name });", 'type'], ['List({ items: [1, 2], render: (n) => n.toUpperCase() });', 'error']],
      "Generic komponent — generic funksiya.", REACT),
    S('Alert variantlari', "`AlertProps`: `{ kind: 'info'; text }` yoki `{ kind: 'confirm'; text; onOk }`. `Alert` `role` ni `'status'` yoki `'alertdialog'` qilib `h('div', { role }, text)` qaytarsin.",
      "type AlertProps = { kind: string; text: string; onOk?: () => void };\nfunction Alert(p: AlertProps) {\n  return h('div', { role: 'status' }, p.text);\n}",
      "type AlertProps =\n  | { kind: 'info'; text: string }\n  | { kind: 'confirm'; text: string; onOk: () => void };\nfunction Alert(p: AlertProps) {\n  return h('div', { role: p.kind === 'confirm' ? 'alertdialog' : 'status' }, p.text);\n}",
      [["Alert({ kind: 'confirm', text: 'Tasdiqlaysizmi?', onOk() {} }).props.role", "'alertdialog'"], ["Alert({ kind: 'info', text: 'Saqlandi' }).props.role", "'status'"], ["Alert({ kind: 'confirm', text: 'x' });", 'error']],
      "Props uchun ham discriminated union.", REACT),
    S('useToggle', "`useToggle(initial)` `[qiymat, almashtiruvchi]` juftligini qaytarsin. Tip tuple bo'lib qolishi uchun `as const` ishlating.",
      'function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  return [on, () => setOn(!on)];\n}',
      'function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  return [on, () => setOn(!on)] as const;\n}',
      [['useToggle(true)[0]', 'true'], ['const [on, toggle] = useToggle();\nconst b: boolean = on;\ntoggle();', 'type']],
      "as const bo'lmasa massiv (boolean | (() => void))[] bo'ladi.", REACT),
  ],
  15: [
    S('Birinchi sxema', "`UserSchema` — `id` (son) va `name` (satr). `User` tipini sxemadan `z.infer` bilan oling.",
      'const UserSchema = z.object({});\ntype User = {};',
      'const UserSchema = z.object({ id: z.number(), name: z.string() });\ntype User = z.infer<typeof UserSchema>;',
      [["UserSchema.parse({ id: 1, name: 'Ali' })", "{ id: 1, name: 'Ali' }"], ['type T = Expect<Equal<User, { id: number; name: string }>>;', 'type'], ["(() => { try { UserSchema.parse({ id: '1', name: 'A' }); return 'ok'; } catch (e) { return e.message; } })()", "'id: son kutilgan'"]],
      "Tip sxemadan chiqadi — ikki marta yozilmaydi.", ZOD),
    S('safeParse', "`loadName(raw)` `safeParse` bilan tekshirsin: to'g'ri bo'lsa ismni, aks holda `'xato'` qaytarsin.",
      "const UserSchema = z.object({ id: z.number(), name: z.string() });\nfunction loadName(raw: unknown): string {\n  return (raw as any).name;\n}",
      "const UserSchema = z.object({ id: z.number(), name: z.string() });\nfunction loadName(raw: unknown): string {\n  const r = UserSchema.safeParse(raw);\n  return r.success ? r.data.name : 'xato';\n}",
      [["loadName({ id: 1, name: 'Ali' })", "'Ali'"], ['loadName({ id: 1 })', "'xato'"], ['loadName(null)', "'xato'"]],
      "success — belgi maydon.", ZOD),
    S('Ixtiyoriy maydon', "`ContactSchema`: `name` majburiy, `phone` ixtiyoriy satr. `hasPhone` sxemadan o'tgan ma'lumotda telefon borligini qaytarsin (noto'g'ri ma'lumotda `false`).",
      'const ContactSchema = z.object({ name: z.string(), phone: z.string() });\nfunction hasPhone(raw: unknown): boolean {\n  return ContactSchema.parse(raw).phone !== undefined;\n}',
      'const ContactSchema = z.object({ name: z.string(), phone: z.string().optional() });\nfunction hasPhone(raw: unknown): boolean {\n  const r = ContactSchema.safeParse(raw);\n  return r.success && r.data.phone !== undefined;\n}',
      [["hasPhone({ name: 'A' })", 'false'], ["hasPhone({ name: 'A', phone: '+998' })", 'true'], ['hasPhone({ phone: 5 })', 'false'], ["type T = Expect<Equal<z.infer<typeof ContactSchema>['phone'], string | undefined>>;", 'type']],
      ".optional().", ZOD),
    S('Massiv sxemasi', "`TodosSchema` — `{ id: number; done: boolean }` lar massivi. `countDone(raw)` bajarilganlar sonini, noto'g'ri ma'lumotda -1 qaytarsin.",
      'function countDone(raw: unknown): number {\n  return 0;\n}',
      'const TodosSchema = z.array(z.object({ id: z.number(), done: z.boolean() }));\nfunction countDone(raw: unknown): number {\n  const r = TodosSchema.safeParse(raw);\n  return r.success ? r.data.filter((t) => t.done).length : -1;\n}',
      [['countDone([{ id: 1, done: true }, { id: 2, done: false }])', '1'], ["countDone([{ id: 1, done: 'ha' }])", '-1'], ["countDone('x')", '-1'], ['type T = Expect<Equal<z.infer<typeof TodosSchema>, { id: number; done: boolean }[]>>;', 'type']],
      "z.array(z.object(...)).", ZOD),
    S("Qo'lda guard", "Zod siz: `isProduct` type guard `title` satr, `price` musbat son ekanini tekshirsin.",
      'type Product = { title: string; price: number };\nfunction isProduct(v: unknown): v is Product {\n  return typeof v === \'object\';\n}',
      "type Product = { title: string; price: number };\nfunction isProduct(v: unknown): v is Product {\n  if (typeof v !== 'object' || v === null) return false;\n  const p = v as Record<string, unknown>;\n  return typeof p.title === 'string' && typeof p.price === 'number' && p.price > 0;\n}",
      [["isProduct({ title: 'Non', price: 5000 })", 'true'], ["isProduct({ title: 'Non', price: -1 })", 'false'], ['isProduct(null)', 'false'], ["isProduct({ title: 'Non', price: '5' })", 'false']],
      "Sxema bo'lmasa — har maydonni o'zingiz tekshirasiz.", ''),
    S('Formadan yosh', "Forma maydoni doim satr. `toAge(raw)` uni 0–150 oralig'idagi butun songa aylantirsin, aks holda `null`.",
      'function toAge(raw: string): number | null {\n  return Number(raw);\n}',
      "function toAge(raw: string): number | null {\n  if (raw.trim() === '') return null;\n  const n = Number(raw);\n  return Number.isInteger(n) && n >= 0 && n <= 150 ? n : null;\n}",
      [["toAge('25')", '25'], ["toAge('abc')", 'null'], ["toAge('200')", 'null'], ["toAge('')", 'null'], ["toAge('2.5')", 'null']],
      "Zod dagi z.coerce.number() shunga o'xshash ishlaydi."),
    S('declare const', "`__APP_VERSION__` build vaqtida qo'shiladi (masalan Vite define). Uni `declare` bilan e'lon qiling, `version()` `'v' + __APP_VERSION__` qaytarsin.",
      "function version(): string {\n  return 'v' + __APP_VERSION__;\n}",
      "declare const __APP_VERSION__: string;\nfunction version(): string {\n  return 'v' + __APP_VERSION__;\n}",
      [["(globalThis.__APP_VERSION__ = '1.2', version())", "'v1.2'"], ['const n: number = __APP_VERSION__;', 'error']],
      "declare — qiymat boshqa joyda bor deb aytish."),
    S('Global kengaytirish', "Tayyor kodda `AppConfig` va `appConfig` bor. `AppConfig` ga `retries: number` maydonini qo'shing (yana bitta interfeys e'loni bilan) va `retries()` uni qaytarsin.",
      'function retries(): number {\n  return appConfig.retries;\n}',
      'interface AppConfig {\n  retries: number;\n}\nfunction retries(): number {\n  return appConfig.retries;\n}',
      [["(globalThis.appConfig = { apiUrl: '/', retries: 3 }, retries())", '3'], ['const u: string = appConfig.apiUrl;', 'type']],
      ".d.ts dagi Window kengaytirish xuddi shunday.",
      '// global.d.ts dan\ninterface AppConfig {\n  apiUrl: string;\n}\ndeclare const appConfig: AppConfig;'),
    S('declare function', "Analitika skripti `track` funksiyasini beradi. Uni `declare function track(event: string, data?: Record<string, unknown>): void` bilan e'lon qiling; `buy(id)` `track('buy', { id })` chaqirib id ni qaytarsin.",
      "function buy(id: number): number {\n  track('buy', { id });\n  return id;\n}",
      "declare function track(event: string, data?: Record<string, unknown>): void;\nfunction buy(id: number): number {\n  track('buy', { id });\n  return id;\n}",
      [['(globalThis.track = () => {}, buy(5))', '5'], ['track(5);', 'error'], ["track('open');", 'type']],
      "Faqat tip, realizatsiya yo'q."),
    S("Ro'yxatni o'qish", "`parseNumberList('1,2,3')` → `{ ok: true, value: [1, 2, 3] }`; biror bo'lak son bo'lmasa `{ ok: false, error: \"'x' son emas\" }`.",
      "function parseNumberList(raw: string) {\n  return { ok: true, value: raw.split(',').map(Number) };\n}",
      "type Parsed = { ok: true; value: number[] } | { ok: false; error: string };\nfunction parseNumberList(raw: string): Parsed {\n  const value: number[] = [];\n  for (const part of raw.split(',')) {\n    const n = Number(part.trim());\n    if (part.trim() === '' || Number.isNaN(n)) return { ok: false, error: \"'\" + part.trim() + \"' son emas\" };\n    value.push(n);\n  }\n  return { ok: true, value };\n}",
      [["parseNumberList('1, 2,3')", '{ ok: true, value: [1, 2, 3] }'], ["parseNumberList('1,x')", "{ ok: false, error: \"'x' son emas\" }"], ["const r = parseNumberList('1');\nif (r.ok) { const v: number[] = r.value; } else { const e: string = r.error; }", 'type']],
      "safeParse natijasiga o'xshash union."),
  ],
  16: [
    S('Buyurtma holati', "`Order`: `new`, `paid` (`paidAt`), `shipped` (`track`). `advance(o, now)`: new → paid (paidAt = now), paid → shipped (track = `'TRK' + now`), shipped — o'zgarmaydi. default da never tekshiruvi bo'lsin.",
      "type Order = { status: string; paidAt?: number; track?: string };\nfunction advance(o: Order, now: number): Order {\n  return o;\n}",
      "type Order =\n  | { status: 'new' }\n  | { status: 'paid'; paidAt: number }\n  | { status: 'shipped'; track: string };\nfunction advance(o: Order, now: number): Order {\n  switch (o.status) {\n    case 'new': return { status: 'paid', paidAt: now };\n    case 'paid': return { status: 'shipped', track: 'TRK' + now };\n    case 'shipped': return o;\n    default: {\n      const never: never = o;\n      return never;\n    }\n  }\n}",
      [["advance({ status: 'new' }, 5)", "{ status: 'paid', paidAt: 5 }"], ["advance({ status: 'paid', paidAt: 5 }, 7)", "{ status: 'shipped', track: 'TRK7' }"], ["advance({ status: 'shipped', track: 'T' }, 9)", "{ status: 'shipped', track: 'T' }"], ["advance({ status: 'paid' }, 1);", 'error']],
      "Holat mashinasi = discriminated union."),
    S('uniqueBy', "`uniqueBy(list, key)` key bo'yicha takrorlanmaydigan birinchi elementlarni qoldirsin.",
      'function uniqueBy(list: any[], key: (x: any) => any): any[] {\n  return list;\n}',
      'function uniqueBy<T, K>(list: T[], key: (x: T) => K): T[] {\n  const seen = new Set<K>();\n  return list.filter((x) => {\n    const k = key(x);\n    if (seen.has(k)) return false;\n    seen.add(k);\n    return true;\n  });\n}',
      [["uniqueBy([{ id: 1, n: 'a' }, { id: 1, n: 'b' }, { id: 2, n: 'c' }], (x) => x.id)", "[{ id: 1, n: 'a' }, { id: 2, n: 'c' }]"], ["const r = uniqueBy(['a', 'bb'], (s) => s.length);\ntype T = Expect<Equal<typeof r, string[]>>;", 'type']],
      "Set<K> va generic."),
    S('pick', "`pick(obj, keys)` faqat berilgan kalitlarni olib, `Pick<T, K>` qaytarsin.",
      'function pick(obj: any, keys: string[]) {\n  return obj;\n}',
      'function pick<T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {\n  const out = {} as Pick<T, K>;\n  for (const k of keys) out[k] = obj[k];\n  return out;\n}',
      [["pick({ a: 1, b: 2, c: 3 }, ['a', 'c'])", '{ a: 1, c: 3 }'], ["const r = pick({ a: 1, b: 'x' }, ['b']);\ntype T = Expect<Equal<typeof r, Pick<{ a: number; b: string }, 'b'>>>;", 'type'], ["pick({ a: 1 }, ['z']);", 'error']],
      "K extends keyof T va Pick."),
    S('DeepPartial', "`DeepPartial<T>` — hamma maydon, ichkaridagilari ham, ixtiyoriy.",
      'type DeepPartial<T> = Partial<T>;',
      'type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };',
      [['type T = Expect<Equal<DeepPartial<{ a: { b: number }; c: string }>, { a?: { b?: number }; c?: string }>>;', 'type'], ['const x: DeepPartial<{ a: { b: number; c: number } }> = { a: { b: 1 } };', 'type']],
      "Rekursiv mapped type."),
    S('Setterlar', "`Setters<T>` — har maydon uchun `set` + Katta harfli nom: `(v: T[K]) => void`.",
      'type Setters<T> = T;',
      "type Setters<T> = { [K in keyof T as `set${Capitalize<string & K>}`]: (v: T[K]) => void };",
      [['type T = Expect<Equal<Setters<{ name: string; age: number }>, { setName: (v: string) => void; setAge: (v: number) => void }>>;', 'type']],
      "Key remapping."),
    S('Xavfsiz JSON', "`safeJson(raw, guard)` JSON ni o'qib, guard dan o'tsa qiymatni, aks holda (yoki JSON buzuq bo'lsa) `null` qaytarsin. Natija tipi guard dan chiqsin.",
      'function safeJson(raw: string, guard: (v: unknown) => boolean): any {\n  return JSON.parse(raw);\n}',
      'function safeJson<T>(raw: string, guard: (v: unknown) => v is T): T | null {\n  try {\n    const v: unknown = JSON.parse(raw);\n    return guard(v) ? v : null;\n  } catch {\n    return null;\n  }\n}',
      [["safeJson('[1,2]', Array.isArray)", '[1, 2]'], ["safeJson('{}', Array.isArray)", 'null'], ["safeJson('{', Array.isArray)", 'null'], ["const r = safeJson('1', (v): v is number => typeof v === 'number');\ntype T = Expect<Equal<typeof r, number | null>>;", 'type']],
      "Generic + type predicate."),
    S('Unwrap', "`Unwrap<T>` — Promise va massiv qatlamlarini ochib, ichidagi tipni bersin.",
      'type Unwrap<T> = T;',
      'type Unwrap<T> = T extends Promise<infer V> ? Unwrap<V> : T extends (infer E)[] ? Unwrap<E> : T;',
      [['type T = Expect<Equal<Unwrap<Promise<string[]>>, string>>;', 'type'], ['type T = Expect<Equal<Unwrap<number[][]>, number>>;', 'type'], ['type T = Expect<Equal<Unwrap<boolean>, boolean>>;', 'type']],
      "Ketma-ket ikki shart va rekursiya."),
    S('debounce', "`debounce(fn, ms)` — oxirgi chaqiruvdan `ms` o'tgach fn ni oxirgi argumentlar bilan chaqirsin. Argument tiplari fn dan saqlansin.",
      'function debounce(fn: Function, ms: number) {\n  return fn;\n}',
      'function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): (...args: A) => void {\n  let t: number | undefined;\n  return (...args: A) => {\n    clearTimeout(t);\n    t = setTimeout(() => fn(...args), ms);\n  };\n}',
      [['new Promise((r) => { const out = []; const d = debounce((x) => out.push(x), 10); d(1); d(2); setTimeout(() => r(out), 40); })', '[2]'], ["const d = debounce((s: string) => {}, 5);\nd(5);", 'error'], ["const d = debounce((s: string, n: number) => {}, 5);\nd('a', 1);", 'type']],
      "A extends unknown[] — parametrlar tuple i."),
    S('Manzil yasash', "`ROUTES` ni `as const satisfies Record<string, `/${string}`>` bilan yozing. `buildUrl(name, query?)` yo'lga `?k=v&...` qo'shsin.",
      "const ROUTES = { home: '/', users: '/users' };\nfunction buildUrl(name: string, query?: object): string {\n  return '';\n}",
      "const ROUTES = { home: '/', users: '/users' } as const satisfies Record<string, `/${string}`>;\nfunction buildUrl(name: keyof typeof ROUTES, query?: Record<string, string | number>): string {\n  const q = query ? '?' + Object.entries(query).map(([k, v]) => k + '=' + v).join('&') : '';\n  return ROUTES[name] + q;\n}",
      [["buildUrl('users', { page: 2, q: 'ali' })", "'/users?page=2&q=ali'"], ["buildUrl('home')", "'/'"], ["buildUrl('blog');", 'error'], ["buildUrl('users', { page: true });", 'error']],
      "keyof typeof + Record."),
    S('Hodisa emitteri', "`Emitter<E>` — `on(name, fn)` va `emit(name, payload)`; payload tipi `E[name]` bo'lsin.",
      'class Emitter {\n  on(name: string, fn: Function) {}\n  emit(name: string, payload: unknown) {}\n}',
      'class Emitter<E extends Record<string, unknown>> {\n  private handlers: { [K in keyof E]?: ((p: E[K]) => void)[] } = {};\n  on<K extends keyof E>(name: K, fn: (p: E[K]) => void): void {\n    (this.handlers[name] ??= []).push(fn);\n  }\n  emit<K extends keyof E>(name: K, payload: E[K]): void {\n    this.handlers[name]?.forEach((fn) => fn(payload));\n  }\n}',
      [["(() => { const e = new Emitter(); const out = []; e.on('a', (x) => out.push(x)); e.emit('a', 1); e.emit('b', 2); return out; })()", '[1]'], ["const e = new Emitter<{ login: string }>();\ne.on('login', (name) => name.toUpperCase());", 'type'], ["const e = new Emitter<{ login: string }>();\ne.emit('login', 5);", 'error']],
      "Generic klass + K extends keyof E."),
  ],
});
