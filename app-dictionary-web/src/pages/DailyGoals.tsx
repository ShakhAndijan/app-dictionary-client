import { ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, errorMessage, GoalProgress, goalsApi } from '../api';
import { useAuth } from '../auth';
import { Notice } from '../ui';
import { ICON } from './Directions';

type Control = { kind: 'chips'; options: number[] } | { kind: 'step'; max: number };

interface GoalRow {
  key: string;
  label: string;
  hint: string;
  unit: string;
  /** Rough minutes one unit takes, for the daily time estimate. */
  minutes: number;
  control: Control;
}

interface GoalModule {
  module: string;
  title: string;
  icon: ReactNode;
  tone: string;
  tone2: string;
  rows: GoalRow[];
}

const MODULES: GoalModule[] = [
  {
    module: 'words',
    title: "So'z yodlash",
    icon: ICON.words,
    tone: '#f59e0b',
    tone2: '#f97316',
    rows: [
      { key: 'words', label: "So'zlar", hint: 'Takrorlangan turli so\'zlar', unit: "so'z", minutes: 0.6, control: { kind: 'chips', options: [5, 10, 15, 20, 30] } },
    ],
  },
  {
    module: 'course',
    title: 'Ingliz tili kursi',
    icon: ICON.english,
    tone: '#6366f1',
    tone2: '#a855f7',
    rows: [
      { key: 'course.GRAMMAR', label: 'Grammar', hint: 'Grammatika darslari', unit: 'dars', minutes: 5, control: { kind: 'step', max: 10 } },
      { key: 'course.READING', label: 'Reading', hint: "O'qish darslari", unit: 'dars', minutes: 7, control: { kind: 'step', max: 10 } },
      { key: 'course.LISTENING', label: 'Listening', hint: 'Tinglash darslari', unit: 'dars', minutes: 7, control: { kind: 'step', max: 10 } },
      { key: 'course.WRITING', label: 'Writing', hint: 'Yozish darslari', unit: 'dars', minutes: 8, control: { kind: 'step', max: 10 } },
    ],
  },
  {
    module: 'frontend',
    title: 'Frontend',
    icon: ICON.frontend,
    tone: '#0ea5e9',
    tone2: '#22d3ee',
    rows: [
      { key: 'frontend.lessons', label: 'Darslar', hint: "Testidan o'tilgan darslar", unit: 'dars', minutes: 15, control: { kind: 'step', max: 10 } },
      { key: 'frontend.labs', label: 'Laboratoriya', hint: 'Yechilgan amaliy topshiriqlar', unit: 'lab', minutes: 3, control: { kind: 'chips', options: [0, 5, 10, 20, 30] } },
    ],
  },
];

const DEFAULTS: Record<string, number> = {
  words: 10,
  'course.GRAMMAR': 3,
  'course.READING': 1,
  'course.LISTENING': 1,
  'course.WRITING': 1,
  'frontend.lessons': 1,
  'frontend.labs': 10,
};

const RING = 2 * Math.PI * 30;

export function DailyGoals() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const chosen = user?.modules ?? ['words'];
  const shown = MODULES.filter((m) => chosen.includes(m.module));
  const missing = MODULES.filter((m) => !chosen.includes(m.module));

  const [targets, setTargets] = useState<Record<string, number>>(() => ({
    ...DEFAULTS,
    ...(user?.studyGoals ?? {}),
    words: user?.dailyGoal ?? DEFAULTS.words,
  }));
  const [done, setDone] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const timers = useRef<Record<string, number>>({});

  useEffect(() => {
    let alive = true;
    goalsApi
      .today()
      .then((list: GoalProgress[]) => {
        if (alive) setDone(Object.fromEntries(list.map((g) => [g.key, g.done])));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      Object.values(timers.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Saved a moment after the last click, so quick +/+/+ taps send one request.
  const change = (key: string, value: number) => {
    setTargets((t) => ({ ...t, [key]: value }));
    setError('');
    window.clearTimeout(timers.current[key]);
    timers.current[key] = window.setTimeout(async () => {
      try {
        const next = key === 'words' ? await authApi.updateProfile({ dailyGoal: value }) : await authApi.updateProfile({ studyGoals: { [key]: value } });
        setUser(next);
        setSaved(key);
        window.setTimeout(() => setSaved((s) => (s === key ? null : s)), 1400);
      } catch (e) {
        setError(errorMessage(e, "Maqsadni saqlab bo'lmadi"));
      }
    }, 450);
  };

  const active = shown.flatMap((m) => m.rows).filter((r) => (targets[r.key] ?? 0) > 0);
  const reached = active.filter((r) => (done[r.key] ?? 0) >= targets[r.key]).length;
  const minutes = Math.round(active.reduce((n, r) => n + targets[r.key] * r.minutes, 0));
  const share = active.length ? reached / active.length : 0;

  return (
    <section className="dg rise" style={{ ['--d' as string]: '0.04s' }}>
      <div className="dg-head">
        <div className="dg-head-txt">
          <h2>Kunlik maqsadlar</h2>
          <p>Har bir yo'nalishga o'z maqsadini qo'ying. Bugungi natija o'zi hisoblanadi.</p>
          <div className="dg-time">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            Kuniga taxminan <b>{minutes} daqiqa</b>
          </div>
        </div>
        <div className="dg-ring" role="img" aria-label={`Bugun ${reached} / ${active.length} maqsad bajarildi`}>
          <svg viewBox="0 0 72 72" aria-hidden="true">
            <defs>
              <linearGradient id="dg-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6366f1" />
                <stop offset="1" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <circle cx="36" cy="36" r="30" className="dg-ring-bg" />
            <circle cx="36" cy="36" r="30" className={`dg-ring-fg ${share === 0 ? 'zero' : ''}`} style={{ strokeDasharray: `${share * RING} ${RING}` }} />
          </svg>
          <b>
            {reached}
            <small>/{active.length}</small>
          </b>
          <span>bugun</span>
        </div>
      </div>

      {error && <Notice>{error}</Notice>}

      <div className="dg-list">
        {shown.map((m, i) => {
          const rows = m.rows;
          const on = rows.filter((r) => targets[r.key] > 0);
          const ok = on.filter((r) => (done[r.key] ?? 0) >= targets[r.key]).length;
          return (
            <article
              key={m.module}
              className="dg-card rise"
              style={{ ['--tone' as string]: m.tone, ['--tone2' as string]: m.tone2, ['--d' as string]: `${0.08 + i * 0.06}s` }}
            >
              <header className="dg-card-head">
                <span className="dg-ico">{m.icon}</span>
                <b>{m.title}</b>
                <span className={`dg-badge ${on.length && ok === on.length ? 'done' : ''}`}>
                  {on.length === 0 ? "O'chiq" : ok === on.length ? 'Bajarildi' : `${ok} / ${on.length}`}
                </span>
              </header>
              <div className="dg-rows">
                {rows.map((r) => {
                  const target = targets[r.key] ?? 0;
                  const today = done[r.key] ?? 0;
                  const pct = target ? Math.min(100, (today / target) * 100) : 0;
                  return (
                    <div key={r.key} className={`dg-row ${r.control.kind === 'chips' ? 'chips' : ''} ${target === 0 ? 'off' : ''} ${target && today >= target ? 'hit' : ''}`}>
                      <div className="dg-row-txt">
                        <b>
                          {r.label}
                          {saved === r.key && <em className="dg-saved">Saqlandi</em>}
                        </b>
                        <small>{r.hint}</small>
                      </div>
                      <div className="dg-bar" aria-label={`${r.label}: bugun ${today} / ${target}`}>
                        <span className="dg-bar-num">
                          {target === 0 ? 'Maqsad yo\'q' : <>{today}<i>/{target} {r.unit}</i></>}
                        </span>
                        <span className="dg-bar-track">
                          <span style={{ width: `${pct}%` }} />
                        </span>
                      </div>
                      {r.control.kind === 'chips' ? (
                        <div className="dg-chips" role="radiogroup" aria-label={r.label}>
                          {r.control.options.map((n) => (
                            <button key={n} role="radio" aria-checked={target === n} className={target === n ? 'on' : ''} onClick={() => change(r.key, n)}>
                              {n === 0 ? "O'chiq" : n}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="dg-step">
                          <button aria-label={`${r.label}: kamaytirish`} disabled={target <= 0} onClick={() => change(r.key, target - 1)}>
                            −
                          </button>
                          <output aria-live="polite">{target === 0 ? "O'chiq" : target}</output>
                          <button aria-label={`${r.label}: oshirish`} disabled={target >= r.control.max} onClick={() => change(r.key, target + 1)}>
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      {missing.length > 0 && (
        <button className="dg-add" onClick={() => nav('/profile/directions')}>
          <span aria-hidden="true">+</span>
          <span>
            <b>Boshqa yo'nalishlar</b>
            <small>{missing.map((m) => m.title).join(', ')} uchun ham maqsad qo'yish uchun avval yo'nalishni yoqing</small>
          </span>
        </button>
      )}
    </section>
  );
}
