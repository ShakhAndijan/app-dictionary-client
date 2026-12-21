import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WordSuggestion, wordsApi } from '../api';
import { speakEnglish } from '../util';
import { grow, isWord, knownKey, lookUpForms, markKnown, MAX_WORDS, rangeAt, rangeText, tokens, WordRange } from './phrases';

async function lookUp(word: string): Promise<WordSuggestion | null> {
  for (const form of lookUpForms(word)) {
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
function loadKnown() {
  if (known && Date.now() - knownAt > 120_000) known = null;
  if (!known) knownAt = Date.now();
  known ??= wordsApi
    .list()
    .then((list) => new Map(list.map((w) => [knownKey(w.english), w.uzbek])))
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
  return { map, refresh };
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
  range: WordRange;
  x: number;
  top: number;
  bottom: number;
}

/** Characters between the start of a paragraph and a point of the browser's selection. */
function offsetIn(p: HTMLElement, node: Node, offset: number) {
  const r = document.createRange();
  r.selectNodeContents(p);
  r.setEnd(node, offset);
  return r.toString().length;
}

/**
 * Reading text whose words open a small menu: translate (opens the translation window) or copy.
 * A double click or double tap picks one word, which the menu can extend to its neighbours;
 * with a mouse several words can be selected at once.
 */
export function WordText({ text }: { text: string }) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [translate, setTranslate] = useState<{ text: string; range: WordRange } | null>(null);
  const [copied, setCopied] = useState(false);
  const last = useRef<{ key: string; at: number } | null>(null);
  const { map, refresh } = useKnownWords();
  const paragraphs = useMemo(() => text.split(/\n\s*\n/).map(tokens), [text]);
  const marks = useMemo(() => paragraphs.map((toks) => markKnown(toks, map)), [paragraphs, map]);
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

  const open = (range: WordRange, r: DOMRect) => {
    last.current = null;
    setTip(null);
    window.getSelection()?.removeAllRanges();
    setCopied(false);
    setPicked({ range, x: r.left + r.width / 2, top: r.top, bottom: r.bottom });
  };

  const tap = (e: React.MouseEvent<HTMLSpanElement>, p: number, j: number) => {
    const key = `${p}-${j}`;
    const now = Date.now();
    const prev = last.current;
    last.current = { key, at: now };
    if (!prev || prev.key !== key || now - prev.at > 400) {
      // Touch screens have no hover: one tap on a dictionary word shows its meaning.
      const mark = marks[p][j];
      if (mark) showTip(e.currentTarget, mark.uz, key);
      return;
    }
    open({ p, from: j, to: j }, e.currentTarget.getBoundingClientRect());
  };

  // Words selected with the mouse open the same menu. A long passage stays an ordinary selection.
  const selectWords = () => {
    const pick = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const r = sel.getRangeAt(0);
      const el = r.startContainer instanceof Element ? r.startContainer : r.startContainer.parentElement;
      const p = el?.closest<HTMLElement>('[data-rw]');
      if (!p || !p.contains(r.endContainer)) return;
      const n = Number(p.dataset.rw);
      const range = rangeAt(paragraphs[n], n, offsetIn(p, r.startContainer, r.startOffset), offsetIn(p, r.endContainer, r.endOffset));
      if (range) open(range, r.getClientRects()[0] ?? r.getBoundingClientRect());
    };
    // The browser settles the selection just after the button is released.
    window.addEventListener('mouseup', () => window.setTimeout(pick, 0), { once: true });
  };

  const pickedText = picked ? rangeText(paragraphs[picked.range.p], picked.range) : '';
  const wider = (side: -1 | 1) => (picked ? grow(paragraphs[picked.range.p], picked.range, side) : null);
  const widen = (side: -1 | 1) => {
    const range = wider(side);
    if (!picked || !range) return;
    setCopied(false);
    setPicked({ ...picked, range });
  };
  const active = picked?.range ?? translate?.range;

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
    const ok = await copyText(pickedText);
    setCopied(ok);
    if (ok) window.setTimeout(() => setPicked(null), 700);
  };

  const above = picked ? picked.top > 120 : true;

  return (
    <>
      {paragraphs.map((toks, i) => (
        <p key={i} data-rw={i} onMouseDown={selectWords}>
          {toks.map((t, j) => {
            const on = !!active && active.p === i && j >= active.from && j <= active.to;
            const mark = marks[i][j];
            const cls = `${mark ? ' known' : ''}${on ? ' on' : ''}`;
            // The gaps inside a word group are painted too, so it reads as one piece.
            if (!isWord(t)) return cls ? <span key={j} className={`rw-gap${cls}`}>{t}</span> : t;
            const key = `${i}-${j}`;
            return (
              <span
                key={j}
                className={`rw-word${cls}`}
                aria-describedby={tip?.key === key ? 'rw-tip' : undefined}
                onMouseEnter={mark ? (e) => showTip(e.currentTarget, mark.uz, key) : undefined}
                onMouseLeave={mark ? () => setTip((v) => (v?.key === key ? null : v)) : undefined}
                // A double click would select the word; the menu replaces that.
                onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
                onClick={(e) => tap(e, i, j)}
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
              aria-label={`«${pickedText}»`}
              style={{
                left: Math.min(Math.max(picked.x, 150), window.innerWidth - 150),
                top: above ? picked.top - 10 : picked.bottom + 10,
              }}
            >
              <div className="rw-pick">
                <button role="menuitem" onClick={() => widen(-1)} disabled={!wider(-1)} aria-label="Chapdagi so'zni qo'shish" title="Chapdagi so'zni qo'shish">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M10 6l-6 6 6 6M13 12h8M17 8v8" />
                  </svg>
                </button>
                <b lang="en" aria-live="polite">{pickedText}</b>
                <button
                  role="menuitem"
                  onClick={() => widen(1)}
                  disabled={!wider(1)}
                  aria-label="O'ngdagi so'zni qo'shish"
                  title={`O'ngdagi so'zni qo'shish (${MAX_WORDS} tagacha)`}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14 6l6 6-6 6M11 12H3M7 8v8" />
                  </svg>
                </button>
              </div>
              <button
                role="menuitem"
                autoFocus
                onClick={() => {
                  setTranslate({ text: pickedText, range: picked.range });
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

      <WordModal word={translate?.text ?? null} onClose={() => setTranslate(null)} onSaved={refresh} />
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
          <p className="rw-missing">Tarjima topilmadi.</p>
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
