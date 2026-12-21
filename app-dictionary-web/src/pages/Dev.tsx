import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DevExamQuestion,
  DevExamResult,
  DevFinish,
  DevLessonDetail,
  DevLessonSummary,
  DevLevel,
  DevOverview,
  devApi,
  errorMessage,
  errorStatus,
  GoalProgress,
  goalsApi,
} from '../api';
import '../devModule.css';
import { Button, Card, Notice, PageHeader, ProgressBar, Spinner } from '../ui';
import { requestProgressCheck, shuffleLesson } from '../util';
import { GameResult } from './StudyGames';
import { ExerciseCard, Gauge, PracticeTests, Steps } from './Learn';
import { PLAN, PLAN_GROUPS } from './devPlan';
import { DevLabs } from './DevLabs';
import { Demo, DemoResult, DemoView } from './CssDemo';

/* ------------------------------------------------------------------ content shapes */

interface Section {
  heading?: string;
  text?: string;
  bullets?: string[];
  /** Live CSS results: one per bullet, table row or mistake (null: nothing to show); `demos` belong to the section itself. */
  bulletDemos?: (Demo | null)[];
  demos?: Demo[];
  mistakeDemos?: [wrong: Demo | null, right: Demo | null][];
  table?: { head: string[]; rows: string[][]; demos?: (Demo | null)[] };
  code?: { lang: string; text: string };
  flow?: string[];
  callout?: { kind: 'tip' | 'warn' | 'info'; text: string };
  defs?: { term: string; text: string; demo?: Demo }[];
  life?: { icon: string; title: string; text: string }[];
  mistakes?: [wrong: string, right: string, note: string][];
}

interface DevTheoryData {
  analogy?: { icon: string; title: string; text: string };
  sections: Section[];
  recap: string[];
}

interface Practice {
  title: string;
  text: string;
  cmd?: string;
}

function parseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

const LEVEL_META: Record<DevLevel, { title: string; icon: string; tone: string; tone2: string; about: string; goals: string[] }> = {
  JUNIOR: {
    title: 'Junior',
    icon: '🌱',
    tone: '#10b981',
    tone2: '#34d399',
    about: "Asoslarni o'rganasiz: nima nima bilan bog'liq va qanday ishlaydi.",
    goals: ['Atamalarni tushunish', "Oddiy so'rov va javobni o'qish", 'Sayt qanday ochilishini aytib berish'],
  },
  MIDDLE: {
    title: 'Middle',
    icon: '🚀',
    tone: '#6366f1',
    tone2: '#a855f7',
    about: "Amaliyotga o'tasiz: sabab-oqibatni ko'rib, muammolarni o'zingiz hal qilasiz.",
    goals: ["To'g'ri va qulay interfeys yozish", 'Sabab-oqibatni tushuntirish', 'Muammoni topib tuzatish'],
  },
  SENIOR: {
    title: 'Senior',
    icon: '🏔️',
    tone: '#f59e0b',
    tone2: '#f97316',
    about: "Arxitektura darajasi: trafik, narx va ishonchlilikka qarab qaror qilasiz.",
    goals: ["Arxitektura tanlash", 'Optimizatsiya va xavfsizlik', 'Jamoaga yo\'l ko\'rsatish'],
  },
};

interface ModuleMeta {
  key: string;
  icon: string;
  title: string;
  sub: string;
  topics: string[];
  ready: boolean;
}

// Modules with written lessons; every other plan module only shows its topic names for now.
const READY = new Set(['internet', 'html', 'css', 'javascript', 'git', 'npm', 'react', 'tailwind', 'typescript', 'security', 'build']);
const MODULES: ModuleMeta[] = PLAN.map((m) => ({
  key: m.key,
  icon: m.icon,
  title: m.title,
  sub: `${m.topics.length} mavzu · ${m.src}`,
  topics: m.topics.slice(0, 3),
  ready: READY.has(m.key),
}));

/* ------------------------------------------------------------------ theory renderer */

const CALLOUT_ICON = { tip: '💡', warn: '⚠️', info: 'ℹ️' } as const;

function Cell({ text }: { text: string }) {
  return <>{text}</>;
}

function SectionView({ s }: { s: Section }) {
  return (
    <div className="dv-sec">
      {s.heading && <h3 className="dv-h">{s.heading}</h3>}
      {s.text && <p className="dv-p">{s.text}</p>}
      {s.bullets && (
        <ul className="dv-list">
          {s.bullets.map((b, i) => {
            const demo = s.bulletDemos?.[i];
            return (
              <li key={b}>
                {b}
                {demo && <DemoView d={demo} />}
              </li>
            );
          })}
        </ul>
      )}
      {s.flow && (
        <div className="dv-flow" role="list">
          {s.flow.map((f, i) => (
            <span key={f + i} className="dv-flow-item" role="listitem">
              {/^[←→]|[←→]$/.test(f.trim()) ? <em>{f}</em> : <b>{f}</b>}
              {i < s.flow!.length - 1 && !/[←→]/.test(f) && !/[←→]/.test(s.flow![i + 1]) && <i aria-hidden="true">→</i>}
            </span>
          ))}
        </div>
      )}
      {s.table && (
        <div className="dv-table-wrap">
          <table className={s.table.demos ? 'dv-table has-demo' : 'dv-table'}>
            <thead>
              <tr>
                {s.table.head.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
                {s.table.demos && <th className="dv-td-demo">Natija</th>}
              </tr>
            </thead>
            <tbody>
              {s.table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <Cell text={c} />
                    </td>
                  ))}
                  {s.table!.demos && <td className="dv-td-demo">{s.table!.demos[i] && <DemoResult d={s.table!.demos[i]!} />}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {s.defs && (
        <div className={s.defs.some((d) => d.demo) ? 'dv-defs wide' : 'dv-defs'}>
          {s.defs.map((d) => (
            <div className="dv-def" key={d.term}>
              <b>{d.term}</b>
              <p>{d.text}</p>
              {d.demo && <DemoView d={d.demo} />}
            </div>
          ))}
        </div>
      )}
      {s.life && (
        <div className="dv-lives">
          {s.life.map((l) => (
            <div className="dv-life" key={l.title}>
              <span className="dv-life-ic">{l.icon}</span>
              <div>
                <b>{l.title}</b>
                <p>{l.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {s.code && <CodeBlock lang={s.code.lang} text={s.code.text} />}
      {s.demos?.map((d, i) => <DemoView key={i} d={d} />)}
      {s.mistakes && (
        <div className="th-errs">
          {s.mistakes.map(([wrong, right, note], i) => {
            const [bad, good] = s.mistakeDemos?.[i] ?? [null, null];
            return (
              <div key={wrong} className="th-err">
                <div className="th-wrong">✗ {wrong}</div>
                {bad && <DemoView d={bad} />}
                <div className="th-right">✓ {right}</div>
                {good && <DemoView d={good} />}
                <small>{note}</small>
              </div>
            );
          })}
        </div>
      )}
      {s.callout && (
        <div className={`dv-callout ${s.callout.kind}`}>
          <span>{CALLOUT_ICON[s.callout.kind]}</span>
          <p>{s.callout.text}</p>
        </div>
      )}
    </div>
  );
}

function CodeBlock({ lang, text }: { lang: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }).catch(() => undefined);
  };
  return (
    <div className="dv-code">
      <div className="dv-code-bar">
        <span>{lang}</span>
        <button type="button" onClick={copy}>{copied ? 'Nusxalandi ✓' : 'Nusxalash'}</button>
      </div>
      <pre>{text}</pre>
    </div>
  );
}

function TheoryView({ data }: { data: DevTheoryData }) {
  return (
    <div className="dv-theory">
      {data.analogy && (
        <div className="dv-analogy">
          <span className="dv-analogy-ico">{data.analogy.icon}</span>
          <div>
            <small>Hayotiy o'xshatish</small>
            <b>{data.analogy.title}</b>
            <p>{data.analogy.text}</p>
          </div>
        </div>
      )}
      {data.sections.map((s, i) => (
        <SectionView key={i} s={s} />
      ))}
      {data.recap.length > 0 && (
        <div className="dv-recap">
          <h3>Xulosa</h3>
          <ul>
            {data.recap.map((r) => (
              <li key={r}>
                <span>✓</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Text with `commands` between backticks shown as inline code. */
function Inline({ text }: { text: string }) {
  return <>{text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>;
}

function PracticeView({ tasks }: { tasks: Practice[] }) {
  const [done, setDone] = useState<boolean[]>([]);
  if (tasks.length === 0) return null;
  const count = tasks.filter((_, i) => done[i]).length;
  return (
    <section className="dv-practice">
      <header>
        <div>
          <h3>Amaliy topshiriq</h3>
          <p className="dv-practice-sub">Kompyuteringizda o'zingiz bajarib ko'ring, keyin belgilab qo'ying.</p>
        </div>
        <span className="dv-practice-count"><b>{count}</b> / {tasks.length}</span>
      </header>
      <div className="dv-track" aria-hidden="true"><i style={{ width: `${(count / tasks.length) * 100}%` }} /></div>
      <div className="dv-tasks">
        {tasks.map((t, i) => (
          <label key={t.title} className={`dv-task ${done[i] ? 'done' : ''}`}>
            <input type="checkbox" checked={!!done[i]} onChange={() => setDone((p) => { const n = [...p]; n[i] = !n[i]; return n; })} />
            <span className="dv-task-box" aria-hidden="true">{done[i] ? '✓' : i + 1}</span>
            <span className="dv-task-body">
              <b>{t.title}</b>
              <span><Inline text={t.text} /></span>
              {t.cmd && <pre>{t.cmd}</pre>}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

/** One of the "what next" cards at the end of a lesson. */
function NextCard({ tone, icon, title, text, figure, figureLabel, progress, action, onAction, secondary }: {
  tone: 'quiz' | 'lab';
  icon: string;
  title: string;
  text: string;
  figure: string;
  figureLabel: string;
  progress?: number;
  action: string;
  onAction: () => void;
  secondary?: boolean;
}) {
  return (
    <section className={`dv-next-card ${tone}`}>
      <header>
        <span className="dv-next-ico" aria-hidden="true">{icon}</span>
        <h3>{title}</h3>
        <span className="dv-next-figure"><b>{figure}</b><small>{figureLabel}</small></span>
      </header>
      <p>{text}</p>
      {progress !== undefined && <div className="dv-track" aria-hidden="true"><i style={{ width: `${progress}%` }} /></div>}
      <Button block variant={secondary ? 'outline' : undefined} onClick={onAction}>{action}</Button>
    </section>
  );
}

/* ------------------------------------------------------------------ level picker */

function LevelPicker({ ov, onPick, onCancel }: { ov: DevOverview; onPick: (l: DevLevel) => void; onCancel?: () => void }) {
  return (
    <div className="dv-levels">
      <header className="dv-hero rise">
        <div className="eyebrow">Frontend</div>
        <h1 className="dx-title">Darajangizni tanlang</h1>
        <p>Savollar va imtihon tanlangan darajaga qarab tuziladi. Imtihondan kerakli ball to'plasangiz, keyingi darajaga o'tasiz.</p>
      </header>
      <div className="dv-level-grid">
        {ov.levels.map((l, i) => {
          const m = LEVEL_META[l.level];
          return (
            <button
              key={l.level}
              className={`dv-level rise ${ov.level === l.level ? 'on' : ''}`}
              style={{ ['--tone' as string]: m.tone, ['--tone2' as string]: m.tone2, ['--d' as string]: `${0.05 + i * 0.07}s` }}
              onClick={() => onPick(l.level)}
            >
              <span className="dv-level-ico">{m.icon}</span>
              <b>{m.title}</b>
              {!l.ready && <em className="dr-soon-tag">Tez orada</em>}
              <small>{m.about}</small>
              <ul>
                {m.goals.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <span className="dv-level-go">{l.ready ? `${l.lessons} ta dars` : 'Tez orada ochiladi'}</span>
            </button>
          );
        })}
      </div>
      {onCancel && (
        <Button variant="ghost" onClick={onCancel}>
          Bekor qilish
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ today goals */

const GOAL_LABEL: Record<string, { title: string; unit: string }> = {
  "frontend.lessons": { title: "Darslar", unit: "dars" },
  "frontend.labs": { title: "Laboratoriya", unit: "lab" },
};

function DevGoals({ goals, onEdit }: { goals: GoalProgress[]; onEdit: () => void }) {
  const on = goals.filter((g) => g.target > 0 && GOAL_LABEL[g.key]);
  const all = on.length > 0 && on.every((g) => g.done >= g.target);
  return (
    <section className={`dv-goals rise ${all ? "done" : ""}`} aria-label="Bugungi maqsad">
      <div className="dv-goals-head">
        <b>{all ? "✓ Bugungi maqsad bajarildi" : "Bugungi maqsad"}</b>
        <button className="dv-goals-edit" onClick={onEdit}>
          {on.length ? "O'zgartirish" : "Maqsad qo'yish"}
        </button>
      </div>
      {on.length === 0 ? (
        <p className="dv-goals-empty">Frontend uchun kunlik maqsad o'chiq.</p>
      ) : (
        <div className="dv-goals-list">
          {on.map((g) => {
            const meta = GOAL_LABEL[g.key];
            const pct = Math.min(100, (g.done / g.target) * 100);
            return (
              <div key={g.key} className={`dv-goal ${g.done >= g.target ? "hit" : ""}`}>
                <div className="dv-goal-top">
                  <span>{meta.title}</span>
                  <b>
                    {Math.min(g.done, 999)}
                    <i>/{g.target} {meta.unit}</i>
                  </b>
                </div>
                <span className="dv-goal-track">
                  <span style={{ width: `${pct}%` }} />
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ home */

export function DevPage() {
  const navigate = useNavigate();
  const [ov, setOv] = useState<DevOverview | null>(null);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const [goals, setGoals] = useState<GoalProgress[]>([]);

  useEffect(() => {
    goalsApi.today().then((g) => setGoals(g.filter((x) => x.key.startsWith("frontend.")))).catch(() => undefined);
    devApi.overview().then(setOv).catch((e) => setError(errorMessage(e, "Kursni yuklab bo'lmadi")));
  }, []);

  if (!ov) return error ? <Notice>{error}</Notice> : <Spinner />;

  const pick = async (level: DevLevel) => {
    try {
      setOv(await devApi.setLevel(level));
      setPicking(false);
    } catch (e) {
      setError(errorMessage(e, "Darajani saqlab bo'lmadi"));
    }
  };

  if (!ov.level || picking) return <LevelPicker ov={ov} onPick={pick} onCancel={ov.level ? () => setPicking(false) : undefined} />;

  const meta = LEVEL_META[ov.level];
  const ready = ov.levels.find((l) => l.level === ov.level)?.ready ?? false;

  return (
    <div className="dv">
      <header className="dv-hero rise" style={{ ['--tone' as string]: meta.tone, ['--tone2' as string]: meta.tone2 }}>
        <div className="dv-hero-txt">
          <div className="eyebrow">Frontend yo'li</div>
          <h1 className="dx-title">Frontend dasturchi bo'ling</h1>
          <button className="dv-chip" onClick={() => setPicking(true)}>
            <span>{meta.icon}</span>
            <b>{meta.title}</b>
            <em>darajani o'zgartirish</em>
          </button>
        </div>
        {ready && (
          <div className="dv-meter" aria-label={`${ov.percent}%`}>
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="18" className="dr-meter-bg" />
              <circle cx="22" cy="22" r="18" className="dv-meter-fg" style={{ strokeDasharray: `${(ov.percent / 100) * 113.1} 113.1` }} />
            </svg>
            <b>{ov.percent}<small>%</small></b>
          </div>
        )}
      </header>
      {error && <Notice>{error}</Notice>}
      {ready && <DevGoals goals={goals} onEdit={() => navigate("/profile/settings")} />}

      {!ready ? (
        <Card className="dv-soon rise">
          <span className="dv-level-ico">{meta.icon}</span>
          <h2>{meta.title} darajasi tez orada</h2>
          <p>Bu daraja uchun darslar tayyorlanmoqda. Hozircha Junior darajasidan boshlashingiz mumkin.</p>
          <Button onClick={() => pick('JUNIOR')}>Junior darajasiga o'tish</Button>
        </Card>
      ) : (
        <>
          <h2 className="dv-title2">Mavzular</h2>
          {PLAN_GROUPS.map((g) => (
            <section key={g.title} className="dv-group">
              <h3 className="dv-group-t">{g.title}</h3>
              <div className="dv-mods">
            {MODULES.filter((m) => g.keys.includes(m.key)).map((m, i) => {
              const info = ov.modules.find((x) => x.key === m.key);
              const pct = info ? Math.round((info.passed / Math.max(1, info.lessons)) * 100) : 0;
              const open = m.ready && !!info;
              return (
                <button
                  key={m.key}
                  className={`dv-mod rise ${open ? '' : 'soon'}`}
                  style={{ ['--d' as string]: `${0.05 + i * 0.06}s` }}
                  onClick={() => navigate(`/frontend/${m.key}`)}
                >
                  <span className="dv-mod-ico">{m.icon}</span>
                  <b>{m.title}</b>
                  <small>{m.sub}</small>
                  <span className="dr-perks">
                    {m.topics.map((t) => (
                      <i key={t}>{t}</i>
                    ))}
                  </span>
                  {open && info ? (
                    <span className="dv-mod-foot">
                      <ProgressBar pct={pct} color={meta.tone} />
                      <em>{info.passed} / {info.lessons} dars</em>
                    </span>
                  ) : (
                    <em className="dr-soon-tag">Tez orada</em>
                  )}
                </button>
              );
            })}
              </div>
            </section>
          ))}
          <ExamCard ov={ov} onGo={() => navigate('/frontend/exam')} />
          <PracticeTests
            levels={ov.levels.filter((l) => l.ready).map((l) => l.level)}
            current={ov.level}
            base="/frontend/test"
            names={Object.fromEntries(ov.levels.map((l) => [l.level, LEVEL_META[l.level].title]))}
          />
        </>
      )}
    </div>
  );
}

function ExamCard({ ov, onGo }: { ov: DevOverview; onGo: () => void }) {
  const meta = LEVEL_META[ov.level!];
  const next = ov.level === 'JUNIOR' ? 'Middle' : ov.level === 'MIDDLE' ? 'Senior' : null;
  return (
    <button className={`dv-exam rise ${ov.examUnlocked ? '' : 'locked'}`} disabled={!ov.examUnlocked} onClick={onGo} style={{ ['--tone' as string]: meta.tone }}>
      <span className="dv-exam-ico">{ov.examUnlocked ? '🎓' : '🔒'}</span>
      <span className="dv-exam-txt">
        <b>{meta.title} darajasi imtihoni</b>
        <small>
          {ov.examUnlocked
            ? `${ov.examPassMark}% dan yuqori natija ${next ? `sizni ${next} darajaga o'tkazadi` : 'darajani yakunlaydi'}`
            : `Barcha darslarni o'zlashtiring (${ov.passed} / ${ov.total}), keyin imtihon ochiladi`}
          {ov.lastExam && ` · Oxirgi natija: ${ov.lastExam.percent}%`}
        </small>
      </span>
      {ov.examUnlocked && <span className="dv-exam-go">→</span>}
    </button>
  );
}

/* ------------------------------------------------------------------ module page */

export function DevModulePage() {
  const { module = '' } = useParams();
  const navigate = useNavigate();
  const [ov, setOv] = useState<DevOverview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    devApi.overview().then(setOv).catch((e) => setError(errorMessage(e, "Darslarni yuklab bo'lmadi")));
  }, []);

  if (!ov) return error ? <Notice>{error}</Notice> : <Spinner />;
  const meta = MODULES.find((m) => m.key === module);
  const lessons = ov.lessons.filter((l) => l.module === module);
  const level = ov.level ? LEVEL_META[ov.level] : null;
  const plan = PLAN.find((m) => m.key === module);
  if (plan && meta && level && lessons.length === 0) {
    return (
      <div className="dv">
        <header className="dv-hero rise" style={{ ['--tone' as string]: level.tone, ['--tone2' as string]: level.tone2 }}>
          <button className="gp-back" onClick={() => navigate('/frontend')} aria-label="Orqaga">←</button>
          <div className="dv-hero-txt">
            <div className="eyebrow">{level.title} · {plan.days} kunlik reja{plan.star ? ' · ⭐ asosiy' : ''}</div>
            <h1 className="dx-title">{plan.icon} {plan.title}</h1>
            <p>Manba: {plan.src}</p>
          </div>
        </header>
        <Notice kind="info">Darslar tayyorlanmoqda. Mavzular rejasi quyida.</Notice>
        <ol className="dv-lessons">
          {plan.topics.map((t, i) => (
            <li key={t} className="rise" style={{ ['--d' as string]: `${Math.min(i, 10) * 0.03}s` }}>
              <div className="dv-lesson plan">
                <span className="dv-lesson-no">{i + 1}</span>
                <span className="dv-lesson-txt"><b>{t}</b></span>
                <span className="dv-lesson-go">Tez orada</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (!meta || lessons.length === 0 || !level) {
    return (
      <>
        <PageHeader title="Mavzu" back={() => navigate('/frontend')} />
        <Notice kind="info">Bu mavzu uchun darslar hali yo'q.</Notice>
      </>
    );
  }
  // The first lesson not passed yet is the one to continue with.
  const nextLesson = lessons.find((l) => !l.passed);
  const labsLeft = !!nextLesson && onlyLabsLeft(nextLesson, ov.passMark);
  const passed = lessons.filter((l) => l.passed).length;
  const percent = Math.round((passed / lessons.length) * 100);
  const scores = lessons.flatMap((l) => (l.bestScore === null ? [] : [l.bestScore]));
  const average = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null;
  const items = lessons.reduce((n, l) => n + l.itemCount, 0);
  const labs = lessons.reduce((n, l) => n + l.labCount, 0);
  const labsDone = lessons.reduce((n, l) => n + l.labsDone, 0);
  const open = (code: string) => navigate(`/frontend/lesson/${code}`);

  return (
    <div className="dv dm" style={{ ['--tone' as string]: level.tone, ['--tone2' as string]: level.tone2 }}>
      <header className="dm-hero rise">
        <button className="gp-back" onClick={() => navigate('/frontend')} aria-label="Orqaga">←</button>
        <div className="dm-top">
          <span className="dm-ico" aria-hidden="true">{meta.icon}</span>
          <div className="dm-name">
            <div className="eyebrow">{level.title} darajasi</div>
            <h1>{meta.title}</h1>
            <p>{meta.sub}</p>
          </div>
          <div className="dm-ring" style={{ ['--p' as string]: percent }} role="img" aria-label={`${percent}% o'zlashtirildi`}>
            <b>{percent}<small>%</small></b>
          </div>
        </div>

        <dl className="dm-stats">
          <div><dt>Darslar</dt><dd>{passed}<small>/{lessons.length}</small></dd></div>
          <div><dt>O'rtacha natija</dt><dd>{average === null ? '—' : <>{average}<small>%</small></>}</dd></div>
          <div><dt>Mashqlar</dt><dd>{items}</dd></div>
          {labs > 0 && <div><dt>Laboratoriya</dt><dd>{labsDone}<small>/{labs}</small></dd></div>}
        </dl>

        <div className="dm-segments" aria-hidden="true">
          {lessons.map((l) => (
            <i key={l.code} className={l.passed ? 'on' : l.code === nextLesson?.code ? 'now' : ''} />
          ))}
        </div>

        <button className="dm-cta" onClick={() => open((nextLesson ?? lessons[0]).code)}>
          <span>
            <small>{!nextLesson ? "Hammasi o'zlashtirildi" : labsLeft ? 'Laboratoriya qoldi' : passed === 0 ? 'Birinchi dars' : 'Keyingi dars'}</small>
            <b>{nextLesson ? nextLesson.title : 'Boshidan takrorlash'}</b>
          </span>
          <i aria-hidden="true">→</i>
        </button>
      </header>

      {error && <Notice>{error}</Notice>}
      <ol className="dm-grid">
        {lessons.map((l, i) => (
          <LessonCard key={l.code} l={l} passMark={ov.passMark} index={i} next={l.code === nextLesson?.code} onOpen={() => open(l.code)} />
        ))}
      </ol>
      <ExamCard ov={ov} onGo={() => navigate('/frontend/exam')} />
    </div>
  );
}

// The glow on a card follows the cursor.
function trackGlow(e: React.PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
}

/** The questions are passed, but the lesson still waits for its coding labs. */
function onlyLabsLeft(l: DevLessonSummary, passMark: number) {
  return !l.passed && l.bestScore !== null && l.bestScore >= passMark;
}

function LessonCard({ l, passMark, next, index, onOpen }: { l: DevLessonSummary; passMark: number; next: boolean; index: number; onOpen: () => void }) {
  return (
    <li className="rise" style={{ ['--d' as string]: `${Math.min(index, 10) * 0.04}s` }}>
      <button className={`dm-card ${l.passed ? 'passed' : ''} ${next ? 'next' : ''}`} onClick={onOpen} onPointerMove={trackGlow}>
        <span className="dm-card-top">
          <span className="dm-no">{String(index + 1).padStart(2, '0')}</span>
          {l.bestScore !== null ? (
            <em className={`dm-pill ${l.passed ? 'ok' : 'low'}`}>{l.passed ? '✓ ' : ''}{l.bestScore}%{onlyLabsLeft(l, passMark) ? ' · lab qoldi' : ''}</em>
          ) : (
            next && <em className="dm-pill now">Navbatda</em>
          )}
        </span>
        <b>{l.title}</b>
        {l.intro && <small>{l.intro}</small>}
        <span className="dm-card-foot">
          <i>{l.itemCount} mashq</i>
          {l.labCount > 0 && <i>🧪 {l.labsDone}/{l.labCount}</i>}
          <span className="dm-go" aria-hidden="true">→</span>
        </span>
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ lesson */

export function DevLessonPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [loaded, setLesson] = useState<DevLessonDetail | null>(null);
  // Bumped on every retry so the questions come back in a new order.
  const [round, setRound] = useState(0);
  const lesson = useMemo(() => loaded && { ...loaded, items: shuffleLesson(loaded.items) }, [loaded, round]);
  const [error, setError] = useState('');
  const [stage, setStage] = useState<'theory' | 'play' | 'done' | 'lab'>('theory');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ itemId: string; answer: string }[]>([]);
  const [marks, setMarks] = useState<(boolean | undefined)[]>([]);
  const [result, setResult] = useState<DevFinish | null>(null);

  useEffect(() => {
    devApi.lesson(code).then(setLesson).catch((e) => setError(errorMessage(e, "Darsni yuklab bo'lmadi")));
  }, [code]);

  if (!lesson) return error ? <Notice>{error}</Notice> : <Spinner />;
  const exit = () => navigate(`/frontend/${lesson.module}`);
  const labsDone = lesson.labsDone.length;
  const labsLeft = lesson.labs.filter((b) => !lesson.labsDone.includes(b.id)).length;

  const restart = () => {
    setRound((r) => r + 1);
    setIndex(0);
    setAnswers([]);
    setMarks([]);
    setResult(null);
    setStage('play');
  };

  const finishWith = async (next: { itemId: string; answer: string }[]) => {
    setAnswers(next);
    try {
      setResult(await devApi.finish(lesson.code, next));
      setStage('done');
      requestProgressCheck();
    } catch (e) {
      setError(errorMessage(e, "Natijani saqlab bo'lmadi"));
    }
  };

  const done = async (answer: string) => {
    const next = [...answers, { itemId: lesson.items[index].id, answer }];
    if (index + 1 < lesson.items.length) {
      setAnswers(next);
      setIndex(index + 1);
      return;
    }
    await finishWith(next);
  };

  const labCard = lesson.labs.length > 0 && (
    <NextCard
      tone="lab"
      icon="🧪"
      title="Laboratoriya"
      text={`${lesson.labs[0].kind === 'css' ? 'CSS stillarini' : lesson.labs[0].kind === 'html' ? 'HTML belgilashni' : lesson.labs[0].kind === 'git' ? 'Git buyruqlarini' : lesson.labs[0].kind === 'npm' ? 'Terminal buyruqlarini' : lesson.labs[0].kind === 'react' ? 'React komponentlarini' : lesson.labs[0].kind === 'tw' || lesson.labs[0].kind === 'twcss' ? 'Tailwind klasslari va stillarini' : 'JavaScript kodini'} o'zingiz yozasiz, tizim to'g'riligini tekshiradi.`}
      figure={`${labsDone}/${lesson.labs.length}`}
      figureLabel="bajarildi"
      progress={(labsDone / lesson.labs.length) * 100}
      action={labsDone > 0 ? 'Laboratoriyani davom ettirish' : 'Laboratoriyani boshlash'}
      onAction={() => setStage('lab')}
      secondary
    />
  );

  if (stage === 'lab') {
    return (
      <DevLabs
        lessonCode={lesson.code}
        title={lesson.title}
        labs={lesson.labs}
        doneIds={lesson.labsDone}
        onBack={() => {
          devApi.lesson(code).then(setLesson).catch(() => undefined);
          setStage(result ? 'done' : 'theory');
        }}
      />
    );
  }

  if (stage === 'theory') {
    const theory = parseJson<DevTheoryData>(lesson.theory);
    const practice = parseJson<Practice[]>(lesson.practice) ?? [];
    return (
      <div className="dv dv-read">
        <PageHeader title={lesson.title} back={exit} />
        <div className="dv-lesson-head rise">
          <span className="dr-soon-badge" style={{ background: '#6366f126', color: 'var(--primary)' }}>{lesson.level}</span>
          {lesson.intro && <p>{lesson.intro}</p>}
        </div>
        {theory && <TheoryView data={theory} />}
        <PracticeView tasks={practice} />
        <div className="dv-next rise">
          <NextCard
            tone="quiz"
            icon="🎯"
            title="Mashqlar"
            text={lesson.labs.length > 0
              ? "Mavzuni tushundingizmi? Darsni o'zlashtirish uchun mashqlardan kamida 70% olib, barcha laboratoriyalarni yeching."
              : "Mavzuni tushundingizmi? 70% va undan yuqori natija darsni o'zlashtiradi."}
            figure={String(lesson.items.length)}
            figureLabel="ta mashq"
            action="Mashqlarni boshlash"
            onAction={() => setStage('play')}
          />
          {labCard}
        </div>
      </div>
    );
  }

  if (stage === 'done' && result) {
    const wrong = result.results.filter((r) => !r.correct);
    return (
      <>
        <GameResult
          icon={!result.passed ? '📚' : labsLeft > 0 ? '🧪' : '🏆'}
          title={!result.passed ? "Yana urinib ko'ring" : labsLeft > 0 ? 'Test topshirildi, laboratoriya qoldi' : "Dars o'zlashtirildi!"}
          value={result.score}
          valueSuffix="%"
          unit={`${result.total} ta mashqdan ${result.correct} tasi to'g'ri`}
          tone={result.passed ? '#10b981' : '#f59e0b'}
          celebrate={result.passed && labsLeft === 0}
          againLabel="Qayta bajarish"
          exitLabel="Darslarga qaytish"
          stats={[
            { label: "To'g'ri", value: String(result.correct) },
            { label: 'Xato', value: String(result.total - result.correct) },
          ]}
          onAgain={restart}
          onExit={exit}
        />
        {labCard && <div className="dv-done-lab">{labCard}</div>}
        {wrong.length > 0 && (
          <Card className="lr-review">
            <h3>Xatolar ustida ishlang</h3>
            {wrong.map((r) => {
              const it = lesson.items.find((i) => i.id === r.itemId);
              return (
                <div key={r.itemId} className="lr-review-row">
                  <span>{it?.prompt}</span>
                  <b>{r.answer.replace(/ /g, ' ')}</b>
                  {r.explain && <small>{r.explain}</small>}
                </div>
              );
            })}
          </Card>
        )}
      </>
    );
  }

  const item = lesson.items[index];
  return (
    <div className="dv-play">
      <header className="qx-top">
        <button className="gp-back" onClick={exit} aria-label="Orqaga">←</button>
        <div className="qx-title">
          <small>🌐 {lesson.level}</small>
          <b>{lesson.title}</b>
        </div>
        <div className="qx-pills"><span className="qx-pill">{index + 1} / {lesson.items.length}</span></div>
      </header>
      <Steps total={lesson.items.length} index={index} marks={marks} />
      {error && <Notice>{error}</Notice>}
      <ExerciseCard
        key={item.id}
        item={item}
        last={index + 1 === lesson.items.length}
        instant={(answer) => devApi.check(lesson.code, item.id, answer)}
        onDone={done}
        onChecked={(ok) => setMarks((p) => { const n = [...p]; n[index] = ok; return n; })}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ exam */

export function DevExamPage() {
  const navigate = useNavigate();
  const { practice: practiceParam } = useParams();
  // A practice test of any level, or (without the param) the real exam of the learner's own level.
  const upper = practiceParam?.toUpperCase();
  const practice = upper && upper in LEVEL_META ? (upper as DevLevel) : null;
  const practiceName = practice ? LEVEL_META[practice].title : '';
  const [questions, setQuestions] = useState<DevExamQuestion[] | null>(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ ref: string; answer: string }[]>([]);
  const [result, setResult] = useState<DevExamResult | null>(null);

  const start = () => {
    setQuestions(null);
    setIndex(0);
    setAnswers([]);
    setResult(null);
    setError('');
    (practice ? devApi.practice(practice) : devApi.exam())
      .then(setQuestions)
      .catch((e) => setError(errorStatus(e) === 404 ? "Bu daraja uchun savollar hali qo'shilmagan." : errorStatus(e) === 409 ? "Imtihon hali ochilmagan: avval barcha darslarni o'zlashtiring." : errorMessage(e, "Imtihonni yuklab bo'lmadi")));
  };

  useEffect(start, [practice]);
  const exit = () => navigate('/frontend');

  if (error) {
    return (
      <>
        <PageHeader title={practice ? `${practiceName} daraja testi` : 'Daraja imtihoni'} back={exit} />
        <Notice>{error}</Notice>
      </>
    );
  }
  if (!questions) return <Spinner />;

  if (result) {
    const wrong = result.review.filter((r) => !r.correct);
    const levelName = result.newLevel ? LEVEL_META[result.newLevel].title : '';
    return (
      <>
        <GameResult
          icon={result.passed ? '🎓' : '📚'}
          title={practice ? (result.passed ? `${practiceName} darajasini bilasiz!` : `${practiceName} darajasi hali qiyin`) : result.passed ? (result.newLevel ? `Tabriklaymiz! Endi ${levelName} daraja` : "Imtihondan o'tdingiz!") : "Imtihondan o'tolmadingiz"}
          value={result.percent}
          valueSuffix="%"
          unit={practice ? `Sinov testi: darajangiz o'zgarmadi. O'tish mezoni: ${result.passMark}%` : result.passed ? `O'tish balli: ${result.passMark}%` : `O'tish uchun kamida ${result.passMark}% kerak. Darslarni takrorlab, qayta urinib ko'ring`}
          tone={result.passed ? '#10b981' : '#f59e0b'}
          celebrate={result.passed}
          againLabel={practice ? 'Qayta ishlash' : result.passed ? 'Davom etish' : 'Qayta topshirish'}
          exitLabel="Kursga qaytish"
          stats={[{ label: "To'g'ri", value: String(result.correct) }, { label: 'Savol', value: String(result.total) }]}
          onAgain={result.passed && !practice ? exit : start}
          onExit={exit}
        />
        {wrong.length > 0 && (
          <Card className="lr-review">
            <h3>Xatolar ustida ishlang · {wrong.length} ta</h3>
            {wrong.map((r) => {
              const q = questions.find((x) => x.ref === r.ref);
              return (
                <div key={r.ref} className="lr-review-row">
                  <span>{q?.prompt}</span>
                  {r.given !== undefined && (r.given.trim() ? <s className="xm-rev-given">{r.given}</s> : <s className="xm-rev-given empty">Javob berilmagan</s>)}
                  <b>{r.answer.replace(/ /g, ' ')}</b>
                  {r.explain && <small>{r.explain}</small>}
                </div>
              );
            })}
          </Card>
        )}
      </>
    );
  }

  const q = questions[index];
  const finish = async (all: { ref: string; answer: string }[]) => {
    try {
      setResult(await (practice ? devApi.submitPractice(practice, all) : devApi.submitExam(all)));
      if (!practice) requestProgressCheck();
    } catch (e) {
      setError(errorMessage(e, "Natijani yuborib bo'lmadi"));
    }
  };
  const next = (answer: string) => {
    const all = [...answers, { ref: q.ref, answer }];
    setAnswers(all);
    if (index + 1 < questions.length) setIndex(index + 1);
    else finish(all);
  };

  return (
    <div className="dv-play">
      <header className="qx-top">
        <button className="gp-back" onClick={exit} aria-label="Orqaga">←</button>
        <div className="qx-title">
          <small>🎓 Frontend</small>
          <b>{practice ? `${practiceName} daraja testi` : 'Daraja imtihoni'}</b>
        </div>
        <div className="qx-pills"><span className="qx-pill">{index + 1} / {questions.length}</span></div>
      </header>
      <Steps total={questions.length} index={index} />
      <ExerciseCard key={q.ref} item={q} last={index + 1 === questions.length} onDone={next} />
    </div>
  );
}

/* ------------------------------------------------------------------ statistics tab */

/** `load` and `readOnly` let the admin see another learner's progress, without course links. */
export function DevStats({ load = devApi.overview, readOnly = false }: { load?: () => Promise<DevOverview>; readOnly?: boolean } = {}) {
  const navigate = useNavigate();
  const [ov, setOv] = useState<DevOverview | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    load().then((o) => {
      setOv(o);
      setOpen(o.modules.find((m) => m.lessons > 0)?.key ?? null);
    }).catch((e) => setError(errorMessage(e, "Statistikani yuklab bo'lmadi")));
  }, []);

  if (!ov) return error ? <Notice>{error}</Notice> : <Spinner />;
  if (!ov.level) {
    return (
      <Card className="rise lr-es-empty">
        <span className="lr-es-bigicon">💻</span>
        <b>Dasturlash kursi hali boshlanmagan</b>
        {!readOnly && <p>Darajangizni tanlang va birinchi darsni bajaring, shundan keyin bu yerda natijalar paydo bo'ladi.</p>}
        {!readOnly && <Button onClick={() => navigate('/frontend')}>Kursga o'tish</Button>}
      </Card>
    );
  }
  const meta = LEVEL_META[ov.level];
  const scored = ov.lessons.filter((l) => l.bestScore !== null);
  const avgOf = (list: DevLessonSummary[]) => {
    const s = list.filter((l) => l.bestScore !== null);
    return s.length ? Math.round(s.reduce((a, l) => a + (l.bestScore ?? 0), 0) / s.length) : null;
  };
  const avg = avgOf(ov.lessons);
  const best = scored.length ? Math.max(...scored.map((l) => l.bestScore ?? 0)) : null;
  const mods = ov.modules.filter((m) => m.lessons > 0);
  const sel = mods.find((m) => m.key === open) ?? null;

  return (
    <>
      <section className="lr-es-hero rise">
        <Gauge pct={ov.percent} tone={meta.tone} size={112}>
          <b>{ov.percent}%</b>
          <small>daraja</small>
        </Gauge>
        <div className="lr-es-hero-main">
          <div className="lr-es-hero-top">
            <span className="lr-es-lvl">{meta.icon}</span>
            <div>
              <b>{meta.title} darajasi</b>
              <small>{ov.passed} / {ov.total} dars o'zlashtirilgan</small>
            </div>
          </div>
          <div className="lr-es-nums">
            <div><span>✅</span><b>{ov.passed}</b><small>dars</small></div>
            <div><span>🎯</span><b>{avg == null ? '—' : avg + '%'}</b><small>o'rtacha</small></div>
            <div><span>🏆</span><b>{best == null ? '—' : best + '%'}</b><small>eng yaxshi</small></div>
            <div><span>🎓</span><b>{ov.lastExam ? ov.lastExam.percent + '%' : '—'}</b><small>imtihon</small></div>
          </div>
        </div>
      </section>

      <div className="lr-es-gauges rise">
        {mods.map((m) => {
          const p = PLAN.find((x) => x.key === m.key);
          const pct = Math.round((m.passed / Math.max(1, m.lessons)) * 100);
          return (
            <button key={m.key} className={`lr-es-gcard ${open === m.key ? 'on' : ''}`} style={{ ['--tone' as string]: meta.tone }} onClick={() => setOpen(m.key)}>
              <Gauge pct={pct} tone={meta.tone} size={78}><span className="lr-g-ico">{p?.icon}</span></Gauge>
              <b>{p?.title ?? m.key}</b>
              <em>{pct}%</em>
              <small>{m.passed}/{m.lessons} dars</small>
            </button>
          );
        })}
      </div>

      {sel && (() => {
        const p = PLAN.find((x) => x.key === sel.key);
        const lessons = ov.lessons.filter((l) => l.module === sel.key);
        const mAvg = avgOf(lessons);
        const pct = Math.round((sel.passed / Math.max(1, sel.lessons)) * 100);
        const weak = lessons.filter((l) => l.bestScore !== null && (l.bestScore ?? 0) < 85).sort((a, b) => (a.bestScore ?? 0) - (b.bestScore ?? 0));
        return (
          <Card key={sel.key} className="lr-es-detail rise" style={{ ['--tone' as string]: meta.tone }}>
            <header className="lr-es-skill-head">
              <span className="lr-es-skill-ico">{p?.icon}</span>
              <div><b>{p?.title}</b><small>{sel.passed} / {sel.lessons} dars o'zlashtirilgan</small></div>
            </header>
            {mAvg === null ? (
              <div className="lr-es-startbox">
                <p>Bu mavzu bo'yicha hali dars bajarilmagan.</p>
                {!readOnly && <Button onClick={() => navigate(`/frontend/${sel.key}`)}>Boshlash →</Button>}
              </div>
            ) : (
              <>
                <div className="lr-es-triple">
                  <div><Gauge pct={pct} tone={meta.tone} size={74}><b>{pct}%</b></Gauge><small>Darslar</small></div>
                  <div><Gauge pct={mAvg} tone={meta.tone} size={74}><b>{mAvg}%</b></Gauge><small>O'rtacha</small></div>
                </div>
                <div className="lr-es-bars2">
                  <b>Darslar natijasi</b>
                  <div className="lr-es-columns">
                    <span className="lr-es-passline" style={{ bottom: ov.passMark + '%' }}><em>{ov.passMark}%</em></span>
                    {lessons.map((l) => (
                      <span key={l.code} className="lr-es-col" title={l.title}>
                        <i className={l.passed ? 'ok' : 'no'} style={{ height: Math.max(l.bestScore ?? 0, 4) + '%' }} />
                        <small>{l.bestScore ?? '·'}</small>
                      </span>
                    ))}
                  </div>
                </div>
                {weak.length > 0 && (
                  <div className="lr-es-weaklist">
                    <b>⚠️ Qayta ishlash kerak</b>
                    {weak.map((l) => (
                      <button key={l.code} disabled={readOnly} onClick={() => navigate(`/frontend/lesson/${l.code}`)}>
                        <span>{l.title}</span><em>{l.bestScore}%</em>{!readOnly && <i>→</i>}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </Card>
        );
      })()}
    </>
  );
}
