import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoalProgress, goalsApi, Progress, progressApi, reviewApi, ReviewSummary, statsApi, StatsSummary } from '../api';
import { useAuth } from '../auth';

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const I = {
  xp: <svg {...svg}><path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z" /></svg>,
  flame: <svg {...svg}><path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.7-2.7-5.6-3.9-9.3-.4 2.2-1.6 3.5-2.9 4.1.2-2.7-.9-5.4-3.4-6.6.4 3-1.6 4.9-2.9 6.9A7 7 0 0 0 5.5 14.8C5.5 18.4 8.1 21 12 21Z" /></svg>,
  book: <svg {...svg}><path d="M4.5 5.2A1.7 1.7 0 0 1 6.2 3.5H19v15H6.2a1.7 1.7 0 0 0-1.7 1.7V5.2Z" /><path d="M8.5 8h6M8.5 11.5h4" /></svg>,
  trophy: <svg {...svg}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></svg>,
  calendar: <svg {...svg}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  chart: <svg {...svg}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></svg>,
  users: <svg {...svg}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6" /></svg>,
  compass: <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>,
  user: <svg {...svg}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
  lock: <svg {...svg}><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>,
  sliders: <svg {...svg}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>,
  pen: <svg {...svg}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>,
  logout: <svg {...svg}><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 16l-4-4 4-4M6 12h10" /></svg>,
  chevron: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>,
} satisfies Record<string, ReactNode>;

interface Item {
  to: string;
  icon: ReactNode;
  label: string;
  sub: string;
  tone: string;
}

const ACTIVITY: Item[] = [
  { to: '/profile/achievements', icon: I.trophy, label: 'Yutuqlar', sub: 'Nishonlar va mukofotlar', tone: '#f59e0b' },
  { to: '/profile/weekly', icon: I.calendar, label: 'Haftalik hisobot', sub: 'Haftaning natijalari', tone: '#0ea5e9' },
  { to: '/profile/stats', icon: I.chart, label: 'Statistika', sub: "Kunlar va oylar bo'yicha", tone: '#10b981' },
  { to: '/profile/groups', icon: I.users, label: "Do'stlar bilan reyting", sub: 'Guruhlar va musobaqa', tone: '#8b5cf6' },
];

const ACCOUNT: Item[] = [
  { to: '/profile/directions', icon: I.compass, label: "Yo'nalishlarim", sub: 'Ingliz tili, IELTS, dasturlash', tone: '#0ea5e9' },
  { to: '/profile/settings', icon: I.sliders, label: "Maqsad va ko'rinish", sub: 'Kunlik maqsadlar, mavzu', tone: '#ec4899' },
  { to: '/profile/edit', icon: I.user, label: 'Profilni tahrirlash', sub: 'Ism, familiya va email', tone: '#6366f1' },
  { to: '/profile/password', icon: I.lock, label: 'Parolni almashtirish', sub: 'Xavfsizlik', tone: '#f97316' },
];

/** Goal groups shown in "Bugun"; a module appears only when the user studies it. */
const GROUPS = [
  { module: 'words', title: "So'zlar", unit: "so'z", tone: '#f59e0b', tone2: '#f97316', match: (k: string) => k === 'words' },
  { module: 'course', title: 'Ingliz tili', unit: 'dars', tone: '#6366f1', tone2: '#a855f7', match: (k: string) => k.startsWith('course.') },
  { module: 'frontend', title: 'Frontend', unit: 'vazifa', tone: '#0ea5e9', tone2: '#22d3ee', match: (k: string) => k.startsWith('frontend.') },
];

const R = 21;
const C = 2 * Math.PI * R;

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [review, setReview] = useState<ReviewSummary | null>(null);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [goals, setGoals] = useState<GoalProgress[] | null>(null);

  useEffect(() => {
    progressApi.get().then(setProgress).catch(() => undefined);
    reviewApi.summary().then(setReview).catch(() => undefined);
    statsApi.summary().then(setStats).catch(() => undefined);
    goalsApi.today().then(setGoals).catch(() => setGoals([]));
  }, []);

  if (!user) return null;
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || user.username[0].toUpperCase();
  const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.username;
  const levelPct = progress ? Math.min(100, (progress.xpIntoLevel / Math.max(1, progress.xpForLevel)) * 100) : 0;
  const streak = stats?.currentStreak ?? 0;

  const chosen = user.modules ?? ['words'];
  const today = GROUPS.filter((g) => chosen.includes(g.module))
    .map((g) => {
      const rows = (goals ?? []).filter((r) => g.match(r.key) && r.target > 0);
      const target = rows.reduce((n, r) => n + r.target, 0);
      const done = rows.reduce((n, r) => n + Math.min(r.done, r.target), 0);
      return { ...g, target, done, pct: target ? done / target : 0 };
    })
    .filter((g) => g.target > 0);
  const allDone = today.length > 0 && today.every((g) => g.done >= g.target);

  return (
    <div className="pv">
      <section className="pv-hero rise">
        <div className="pv-cover" aria-hidden="true">
          <span className="pv-blob a" />
          <span className="pv-blob b" />
          <span className="pv-grid" />
        </div>

        <div className="pv-id">
          <div className="pv-avatar" style={{ ['--p' as string]: `${levelPct}%` }} aria-label={`${progress?.level ?? ''}-daraja`}>
            <span>{initials}</span>
            {progress && <em>{progress.level}</em>}
          </div>
          <div className="pv-who">
            <h1>{fullName}</h1>
            <div className="pv-meta">
              <span>@{user.username}</span>
              {user.email && <span className="pv-mail">{user.email}</span>}
            </div>
          </div>
          <Link to="/profile/edit" className="pv-edit" aria-label="Profilni tahrirlash">
            {I.pen}
            <span>Tahrirlash</span>
          </Link>
        </div>

        {progress && (
          <div className="pv-level">
            <div className="pv-level-top">
              <span className="pv-rank">{progress.levelTitle}</span>
              <span className="pv-level-xp">
                <b>{progress.xpIntoLevel}</b> / {progress.xpForLevel} XP
              </span>
            </div>
            <div className="pv-track" role="progressbar" aria-valuenow={Math.round(levelPct)} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${levelPct}%` }} />
            </div>
            <small>
              {progress.level + 1}-darajagacha {Math.max(0, progress.xpForLevel - progress.xpIntoLevel)} XP qoldi
            </small>
          </div>
        )}
      </section>

      <section className="pv-stats rise" style={{ ['--d' as string]: '0.06s' }}>
        <Stat icon={I.xp} tone="#818cf8" value={(progress?.totalXp ?? 0).toLocaleString('uz-UZ')} label="Jami XP" note={progress && progress.todayXp > 0 ? `+${progress.todayXp} bugun` : undefined} />
        <Stat icon={I.flame} tone="#f97316" value={String(streak)} label="Kun ketma-ket" note={streak > 0 ? 'Davom eting' : 'Bugun boshlang'} hot={streak > 0} />
        <Stat icon={I.book} tone="#10b981" value={String(review?.totalWords ?? 0)} label="So'zlar" note={review ? `${review.masteredCount} ta yodlangan` : undefined} />
        <Stat
          icon={I.trophy}
          tone="#f59e0b"
          value={
            <>
              {progress?.unlockedCount ?? 0}
              <i>/{progress?.totalAchievements ?? 0}</i>
            </>
          }
          label="Yutuqlar"
        />
      </section>

      {goals && today.length > 0 && (
        <section className={`pv-today rise ${allDone ? 'done' : ''}`} style={{ ['--d' as string]: '0.1s' }}>
          <div className="pv-today-head">
            <div>
              <h2>Bugungi maqsad</h2>
              <p>{allDone ? 'Hammasi bajarildi, zo\'r!' : `${today.filter((g) => g.done >= g.target).length} / ${today.length} yo'nalish bajarildi`}</p>
            </div>
            <Link to="/profile/settings" className="pv-link">
              Sozlash {I.chevron}
            </Link>
          </div>
          <div className="pv-today-list">
            {today.map((g) => (
              <div key={g.module} className={`pv-goal ${g.done >= g.target ? 'hit' : ''}`} style={{ ['--tone' as string]: g.tone, ['--tone2' as string]: g.tone2 }}>
                <svg viewBox="0 0 50 50" aria-hidden="true">
                  <defs>
                    <linearGradient id={`pv-g-${g.module}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor={g.tone} />
                      <stop offset="1" stopColor={g.tone2} />
                    </linearGradient>
                  </defs>
                  <circle cx="25" cy="25" r={R} className="pv-goal-bg" />
                  {g.pct > 0 && <circle cx="25" cy="25" r={R} className="pv-goal-fg" stroke={`url(#pv-g-${g.module})`} style={{ strokeDasharray: `${g.pct * C} ${C}` }} />}
                </svg>
                <span className="pv-goal-pct">{Math.round(g.pct * 100)}%</span>
                <div className="pv-goal-txt">
                  <b>{g.title}</b>
                  <small>
                    {g.done} / {g.target} {g.unit}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rise" style={{ ['--d' as string]: '0.14s' }}>
        <h2 className="pv-sec">Faollik va natijalar</h2>
        <div className="pv-bento">
          {ACTIVITY.map((m) => (
            <Link key={m.to} to={m.to} className="pv-card" style={{ ['--tone' as string]: m.tone }}>
              <span className="pv-ico">{m.icon}</span>
              <b>{m.label}</b>
              <small>{m.sub}</small>
              <span className="pv-card-go" aria-hidden="true">{I.chevron}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rise" style={{ ['--d' as string]: '0.18s' }}>
        <h2 className="pv-sec">Hisob</h2>
        <div className="pv-list">
          {ACCOUNT.map((m) => (
            <Link key={m.to} to={m.to} className="pv-row" style={{ ['--tone' as string]: m.tone }}>
              <span className="pv-ico sm">{m.icon}</span>
              <span className="pv-row-txt">
                <b>{m.label}</b>
                <small>{m.sub}</small>
              </span>
              <span className="pv-row-go" aria-hidden="true">{I.chevron}</span>
            </Link>
          ))}
          <button className="pv-row danger" onClick={logout}>
            <span className="pv-ico sm">{I.logout}</span>
            <span className="pv-row-txt">
              <b>Hisobdan chiqish</b>
              <small>Bu qurilmada</small>
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}

function Stat({ icon, tone, value, label, note, hot }: { icon: ReactNode; tone: string; value: ReactNode; label: string; note?: string; hot?: boolean }) {
  return (
    <div className={`pv-stat ${hot ? 'hot' : ''}`} style={{ ['--tone' as string]: tone }}>
      <span className="pv-ico">{icon}</span>
      <b>{value}</b>
      <span className="pv-stat-label">{label}</span>
      {note && <small>{note}</small>}
    </div>
  );
}
