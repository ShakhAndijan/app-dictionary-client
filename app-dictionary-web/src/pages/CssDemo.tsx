import { useEffect, useRef, useState } from 'react';

/** A piece of real CSS shown together with what it does. Lives in the lesson JSON next to the text it explains. */
export interface Demo {
  /** What to look at, or what to do (hover, scroll). */
  say?: string;
  /** The page the CSS is applied to. */
  html: string;
  /** The CSS the learner reads. Left out when the text beside the demo already shows it. */
  css?: string;
  /** Extra CSS that is applied but not shown. */
  base?: string;
  /** Also show the HTML: needed where the point is which elements a selector matches. */
  src?: boolean;
  /** Fixed height in px, for demos about scrolling or viewport height; otherwise the frame fits its content. */
  h?: number;
  /** Render at these widths instead of the available one, to show how a layout responds. */
  w?: number[];
}

/**
 * Shared look of every demo: a teal parent (.ota) with cream children (.bola), so "container" and "item" are
 * recognisable in any lesson. It sits in the first cascade layer, so whatever the demo's own CSS says wins, layered or not.
 */
const BASE = `
@layer qadam {
  html{color-scheme:light}
  body{margin:0;padding:12px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2b33;background:#f3f7f7}
  h1,h2,h3,h4,p,ul,ol{margin:0}
  h1,h2,h3,h4{line-height:1.25}
  ul,ol{padding-left:22px}
  .ota{padding:8px;border-radius:8px;background:#0f5257}
  .bola{box-sizing:border-box;padding:8px 12px;border-radius:6px;background:#ffe9d0;color:#4a2b17;font-weight:700;text-align:center}
  .izoh{font-size:12px;color:#55666f}
  button{font:inherit}
  .rasm{display:block;background:linear-gradient(160deg,#8fd3f4 0 55%,#4caf7a 55% 78%,#2f7d57 78%)}
}
`;

function demoDocument(d: Demo): string {
  const css = `${BASE}${d.base ?? ''}\n${d.css ?? ''}`.replace(/<\/style/gi, '<\\/style');
  return `<!doctype html><html lang="uz"><head><meta charset="utf-8"><style>${css}</style></head><body>${d.html}</body></html>`;
}

/** The narrowest page the demos are drawn for. In less room (a phone) the whole frame is scaled down, not cut off. */
const MIN_WIDTH = 332;

/** The demo runs in a sandboxed frame: scripts are off, and its CSS cannot leak into the site or the other way round. */
function Frame({ d, width }: { d: Demo; width?: number }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const [height, setHeight] = useState(d.h ?? 72);

  useEffect(() => {
    const frame = ref.current;
    if (!frame || d.h) return;
    const fit = () => {
      const doc = frame.contentDocument;
      if (!doc?.body?.childNodes.length) return;
      // A demo that overflows on purpose gets a scrollbar, which must not cover its last line.
      const bar = frame.clientHeight - doc.documentElement.clientHeight;
      setHeight(Math.ceil(doc.body.getBoundingClientRect().height + bar));
    };
    frame.addEventListener('load', fit);
    const watch = new ResizeObserver(fit);
    watch.observe(frame);
    fit();
    return () => {
      frame.removeEventListener('load', fit);
      watch.disconnect();
    };
  }, [d]);

  useEffect(() => {
    const el = box.current;
    if (!el || width) return;
    const measure = () => setRoom(el.clientWidth);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, [width]);

  const scale = !width && room > 0 && room < MIN_WIDTH ? room / MIN_WIDTH : 1;

  const frame = (
    <iframe
      ref={ref}
      title="Natija"
      loading="lazy"
      sandbox="allow-same-origin"
      srcDoc={demoDocument(d)}
      style={{ height, width: width ?? (scale < 1 ? MIN_WIDTH : '100%'), transform: scale < 1 ? `scale(${scale})` : undefined }}
    />
  );
  if (width) return frame;
  return (
    <div ref={box} className="cd-frame" style={{ height: height * scale }}>
      {frame}
    </div>
  );
}

/** Just the outcome, for table rows and wrong/right pairs whose code is already on screen. */
export function DemoResult({ d }: { d: Demo }) {
  return (
    <figure className="cd-result">
      {d.w ? (
        <div className="cd-widths">
          {d.w.map((w) => (
            <div key={w}>
              <small>{w}px</small>
              <Frame d={d} width={w} />
            </div>
          ))}
        </div>
      ) : (
        <Frame d={d} />
      )}
      {d.say && <figcaption>{d.say}</figcaption>}
    </figure>
  );
}

/** Code on the left, what the browser makes of it on the right. */
export function DemoView({ d }: { d: Demo }) {
  if (!d.css && !d.src) return <DemoResult d={d} />;
  return (
    <div className={d.w ? 'cd wide' : 'cd'}>
      <div className="cd-code">
        {d.src && <pre data-lang="HTML">{d.html}</pre>}
        {d.css && <pre data-lang="CSS">{d.css}</pre>}
      </div>
      <DemoResult d={d} />
    </div>
  );
}
