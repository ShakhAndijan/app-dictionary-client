import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WordSuggestion, wordsApi } from '../api';
import { speakEnglish } from '../util';

/** Splits a paragraph into words and the spaces and punctuation between them. */
const tokens = (paragraph: string) => paragraph.split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/).filter(Boolean);
const isWord = (t: string) => /^[A-Za-z]/.test(t);

/** Forms to try when the dictionary has no entry for the word as written (walked → walk, cities → city). */
function baseForms(word: string): string[] {
  const w = word.toLowerCase().replace(/['’]s$/, '');
  const out = [w];
  const add = (s: string) => s.length > 1 && !out.includes(s) && out.push(s);
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    if (/(.)\1ed$/.test(w)) add(w.slice(0, -3));
  }
  if (w.endsWith('ing')) {
    add(w.slice(0, -3));
    add(w.slice(0, -3) + 'e');
    if (/(.)\1ing$/.test(w)) add(w.slice(0, -4));
  }
  return out;
}

async function lookUp(word: string): Promise<WordSuggestion | null> {
  for (const form of baseForms(word)) {
    try {
      const s = await wordsApi.suggest({ english: form });
      if (s && (s.uzbek || s.definition)) return { ...s, english: s.english || form };
    } catch {
      // try the next form
    }
  }
  return null;
}

/** The learner's own words (english → uzbek), shared by the reading pages and reloaded after a while. */
let known: Promise<Map<string, string>> | null = null;
let knownAt = 0;
const knownKey = (english: string) => english.trim().toLowerCase().replace(/^to /, '');
function loadKnown() {
  if (known && Date.now() - knownAt > 120_000) known = null;
  if (!known) knownAt = Date.now();
  known ??= wordsApi
    .list()
    .then((list) => new Map(list.filter((w) => !/\s/.test(knownKey(w.english))).map((w) => [knownKey(w.english), w.uzbek])))
    .catch(() => {
      known = null;
      return new Map<string, string>();
    });
  return known;
}
/** Adds a word saved from the translation window, so it is marked right away. */
function rememberKnown(english: string, uzbek: string) {
  loadKnown().then((m) => m.set(knownKey(english), uzbek));
}
function useKnownWords() {
  const [map, setMap] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let live = true;
    loadKnown().then((m) => live && setMap(new Map(m)));
    return () => {
      live = false;
    };
  }, []);
  const refresh = () => loadKnown().then((m) => setMap(new Map(m)));
  /** The Uzbek meaning when the word, or its base form (walked → walk), is in the learner's dictionary. */
  const find = (word: string) => {
    if (!map.size) return null;
    for (const f of baseForms(word)) {
      const uz = map.get(f);
      if (uz) return uz;
    }
    return null;
  };
  return { find, refresh };
}

interface Tip {
  text: string;
  key: string;
  x: number;
  top: number;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and pages without clipboard permission.
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

interface Picked {
  word: string;
  key: string;
  x: number;
  top: number;
  bottom: number;
}

/**
 * Reading text whose words open a small menu on a double click or double tap:
 * translate the word (opens the translation window) or copy it.
 */
export function WordText({ text }: { text: string }) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [translate, setTranslate] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const last = useRef<{ key: string; at: number } | null>(null);
  const { find, refresh } = useKnownWords();
  const [tip, setTip] = useState<Tip | null>(null);
  const showTip = (el: HTMLElement, text: string, key: string) => {
    const r = el.getBoundingClientRect();
    setTip({ text, key, x: r.left + r.width / 2, top: r.top });
  };

  // The hint follows the word it belongs to: scrolling hides it.
  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [tip]);

  const tap = (e: React.MouseEvent<HTMLSpanElement>, word: string, key: string) => {
    const now = Date.now();
    const prev = last.current;
    last.current = { key, at: now };
    if (!prev || prev.key !== key || now - prev.at > 400) {
      // Touch screens have no hover: one tap on a dictionary word shows its meaning.
      const uz = find(word);
      if (uz) showTip(e.currentTarget, uz, key);
      return;
    }
    last.current = null;
    setTip(null);
    const r = e.currentTarget.getBoundingClientRect();
    window.getSelection()?.removeAllRanges();
    setCopied(false);
    setPicked({ word, key, x: r.left + r.width / 2, top: r.top, bottom: r.bottom });
  };

  // The menu belongs to the place it was opened at: scrolling or resizing closes it, so does Escape.
  useEffect(() => {
    if (!picked) return;
    const close = () => setPicked(null);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', key);
    };
  }, [picked]);

  const copy = async () => {
    if (!picked) return;
    const ok = await copyText(picked.word);
    setCopied(ok);
    if (ok) window.setTimeout(() => setPicked(null), 700);
  };

  const above = picked ? picked.top > 70 : true;

  return (
    <>
      {text.split(/\n\s*\n/).map((p, i) => (
        <p key={i}>
          {tokens(p).map((t, j) => {
            if (!isWord(t)) return t;
            const key = `${i}-${j}`;
            const on = picked?.key === key || (translate !== null && !picked && t.toLowerCase() === translate.toLowerCase());
            const uz = find(t);
            return (
              <span
                key={j}
                className={`rw-word${uz ? ' known' : ''}${on ? ' on' : ''}`}
                aria-describedby={tip?.key === key ? 'rw-tip' : undefined}
                onMouseEnter={uz ? (e) => showTip(e.currentTarget, uz, key) : undefined}
                onMouseLeave={uz ? () => setTip((v) => (v?.key === key ? null : v)) : undefined}
                // A double click would select the word; the menu replaces that.
                onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
                onClick={(e) => tap(e, t, key)}
              >
                {t}
              </span>
            );
          })}
        </p>
      ))}

      {tip &&
        !picked &&
        createPortal(
          <div id="rw-tip" role="tooltip" className="rw-tip" style={{ left: Math.min(Math.max(tip.x, 90), window.innerWidth - 90), top: tip.top - 8 }}>
            <small>Lug'atingizda</small>
            {tip.text}
          </div>,
          document.body,
        )}

      {picked &&
        createPortal(
          <>
            <div className="rw-veil" onClick={() => setPicked(null)} />
            <div
              className={`rw-menu ${above ? 'up' : 'down'}`}
              role="menu"
              aria-label={`«${picked.word}» so'zi`}
              style={{
                left: Math.min(Math.max(picked.x, 120), window.innerWidth - 120),
                top: above ? picked.top - 10 : picked.bottom + 10,
              }}
            >
              <button
                role="menuitem"
                autoFocus
                onClick={() => {
                  setTranslate(picked.word);
                  setPicked(null);
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 5h9M8.5 3v2M6 5c.6 3.4 2.9 6.2 6 7.6M11 5c-.7 3.7-3.3 6.8-7 8.2M13 21l4-9 4 9M14.5 18h5" />
                </svg>
                Tarjima
              </button>
              <span className="rw-sep" />
              <button role="menuitem" onClick={copy}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {copied ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M9 9h10v11H9zM5 15V4h10" />}
                </svg>
                {copied ? 'Nusxa olindi' : 'Nusxa olish'}
              </button>
            </div>
          </>,
          document.body,
        )}

      <WordModal word={translate} onClose={() => setTranslate(null)} onSaved={refresh} />
    </>
  );
}

/** The translation of one word: its sound, Uzbek meaning, definition and example, and a button to keep it. */
function WordModal({ word, onClose, onSaved }: { word: string | null; onClose: () => void; onSaved: () => void }) {
  const [info, setInfo] = useState<WordSuggestion | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [saved, setSaved] = useState<'no' | 'busy' | 'yes' | 'error'>('no');
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!word) return;
    let live = true;
    setInfo(null);
    setState('loading');
    setSaved('no');
    lookUp(word).then((s) => {
      if (!live) return;
      setInfo(s);
      setState(s ? 'ready' : 'missing');
    });
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', key);
    return () => {
      live = false;
      window.removeEventListener('keydown', key);
    };
  }, [word]);

  if (!word) return null;
  const head = info?.english || word.toLowerCase();

  const save = async () => {
    if (!info?.uzbek || saved === 'busy' || saved === 'yes') return;
    setSaved('busy');
    try {
      await wordsApi.add({ english: head, uzbek: info.uzbek, definition: info.definition ?? undefined });
      setSaved('yes');
      rememberKnown(head, info.uzbek);
      onSaved();
    } catch {
      setSaved('error');
    }
  };

  return createPortal(
    <div className="xm-modal" onClick={onClose}>
      <div className="xm-modal-card rw-card" role="dialog" aria-modal="true" aria-labelledby="rw-title" onClick={(e) => e.stopPropagation()}>
        <div className="rw-head">
          <div>
            <h3 id="rw-title" lang="en">{head}</h3>
            {info?.phonetic && <small>{info.phonetic}</small>}
          </div>
          <button className="rw-sound" onClick={() => speakEnglish(head)} aria-label="Talaffuzni eshitish" title="Talaffuz">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4zM16 9a4.2 4.2 0 0 1 0 6M18.6 6.5a7.8 7.8 0 0 1 0 11" />
            </svg>
          </button>
          <button className="rw-close" onClick={onClose} aria-label="Yopish">×</button>
        </div>

        {state === 'loading' ? (
          <div className="rw-wait" aria-live="polite">Tarjima qidirilmoqda…</div>
        ) : state === 'missing' ? (
          <p className="rw-missing">Bu so'z uchun tarjima topilmadi.</p>
        ) : (
          <div className="rw-info">
            {info?.uzbek && <b className="rw-uz">{info.uzbek}</b>}
            {info?.definition && <p lang="en">{info.definition}</p>}
            {info?.example && <q lang="en">{info.example}</q>}
          </div>
        )}

        {state === 'ready' && info?.uzbek && (
          <button className={`rw-save${saved === 'yes' ? ' done' : ''}`} onClick={save} disabled={saved === 'busy' || saved === 'yes'}>
            {saved === 'busy'
              ? 'Saqlanmoqda…'
              : saved === 'yes'
                ? "Lug'atingizga qo'shildi"
                : saved === 'error'
                  ? "Qo'shilmadi, qayta urinish"
                  : "Lug'atga qo'shish"}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
