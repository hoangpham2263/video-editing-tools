import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadBeVietnam} from '@remotion/google-fonts/BeVietnamPro';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';
import type {Chip, MotionProps, MotionScene, Word} from './types';

const sans = loadBeVietnam('normal', {weights: ['500', '700', '800'], subsets: ['latin', 'vietnamese']}).fontFamily;
const mono = loadMono('normal', {weights: ['500', '700'], subsets: ['latin', 'vietnamese']}).fontFamily;

/** Khung 1080×1920. Vùng an toàn TikTok: thẻ nội dung y 230–1180, phụ đề quanh y 1250, dưới 1480 để trống cho chữ của nền tảng. */
const CARD_TOP = 230;
const CARD_H = 950;
const CAPTION_TOP = 1250;
const IN = 9; // frame vào cảnh
const OUT = 6; // frame ra cảnh
const STAR = '#FFD84D';
const TEXT = '#F4F7FB';
const MUTED = 'rgba(226,232,240,0.62)';

export const sceneFrames = (s: MotionScene, fps: number) => Math.max(1, Math.round((s.duration ?? 4) * fps));
export const totalFrames = (p: MotionProps, fps: number) => p.scenes.reduce((n, s) => n + sceneFrames(s, fps), 0);

/** 0→1 theo frame, có độ trễ (giây) và độ dài (giây). */
function useIn(delay = 0, dur = 0.35) {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return interpolate(f, [delay * fps, (delay + dur) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
}

const Pop: React.FC<{delay?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({delay = 0, children, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - delay * fps, fps, config: {damping: 16, stiffness: 140}});
  return <div style={{opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 34}px) scale(${0.96 + s * 0.04})`, ...style}}>{children}</div>;
};

const Kicker: React.FC<{text: string; accent: string}> = ({text, accent}) => (
  <div style={{alignSelf: 'flex-start', fontFamily: mono, fontWeight: 700, fontSize: 25, letterSpacing: 2, color: accent, padding: '10px 20px', borderRadius: 999, background: `${accent}1f`, border: `1.5px solid ${accent}55`, textTransform: 'uppercase'}}>
    {text}
  </div>
);

/** Tiêu đề; phần `highlight` (nếu có trong câu) tô màu nhấn. */
const Title: React.FC<{text: string; highlight?: string; accent: string; size?: number}> = ({text, highlight, accent, size = 66}) => {
  const i = highlight ? text.indexOf(highlight) : -1;
  const style: React.CSSProperties = {fontFamily: sans, fontWeight: 800, fontSize: size, lineHeight: 1.18, color: TEXT, letterSpacing: -0.5};
  if (i < 0) return <div style={style}>{text}</div>;
  return (
    <div style={style}>
      {text.slice(0, i)}
      <span style={{color: accent}}>{highlight}</span>
      {text.slice(i + highlight!.length)}
    </div>
  );
};

const Tile: React.FC<{chip: Chip; accent: string; delay: number; center?: boolean}> = ({chip, accent, delay, center}) => (
  <Pop delay={delay} style={{flex: 1}}>
    <div style={{height: '100%', padding: '26px 24px', borderRadius: 26, background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.09)', textAlign: center ? 'center' : 'left'}}>
      <div style={{fontFamily: mono, fontWeight: 700, fontSize: 36, color: accent}}>{chip.title}</div>
      {chip.sub ? <div style={{fontFamily: sans, fontWeight: 500, fontSize: 26, color: MUTED, marginTop: 8}}>{chip.sub}</div> : null}
    </div>
  </Pop>
);

function SceneBody({s, accent, dur}: {s: MotionScene; accent: string; dur: number}) {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const strike = useIn(0.9, 0.45);
  const count = useIn(0.25, 0.7);
  const later = useIn(dur * 0.42, 0.4);
  const gap = 34;

  switch (s.kind) {
    case 'hook':
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap}}>
          <Kicker text={s.kicker} accent={accent} />
          <Pop delay={0.05}><Title text={s.title} highlight={s.highlight} accent={accent} size={74} /></Pop>
          {s.big ? (
            <Pop delay={0.35}>
              <div style={{padding: '46px 30px', borderRadius: 32, background: 'linear-gradient(160deg, rgba(255,80,110,0.16), rgba(255,80,110,0.04))', border: '1.5px solid rgba(255,90,120,0.35)', textAlign: 'center'}}>
                <div style={{position: 'relative', display: 'inline-block', fontFamily: sans, fontWeight: 800, fontSize: s.big.length > 6 ? 136 : 190, lineHeight: 1, whiteSpace: 'nowrap', color: TEXT}}>
                  {s.big}
                  {s.strike ? <div style={{position: 'absolute', left: -12, top: '52%', height: 16, width: `calc(${strike * 100}% + 24px)`, background: '#FF4D6D', borderRadius: 8, transform: 'rotate(-7deg)', transformOrigin: 'left center', boxShadow: '0 0 30px #FF4D6D88'}} /> : null}
                </div>
                {s.bigNote ? <div style={{fontFamily: sans, fontWeight: 700, fontSize: 34, color: MUTED, marginTop: 22}}>{s.bigNote}</div> : null}
              </div>
            </Pop>
          ) : null}
        </div>
      );
    case 'repo': {
      const n = Math.round(s.stars * count);
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap}}>
          <Pop>
            <div style={{display: 'flex', alignItems: 'center', gap: 26}}>
              <div style={{width: 112, height: 112, borderRadius: 28, background: `linear-gradient(135deg, ${accent}, #7C5CFF)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 800, fontSize: 60, color: '#08101D'}}>
                {s.owner.slice(0, 1).toUpperCase()}
              </div>
              <div style={{minWidth: 0}}>
                <div style={{fontFamily: mono, fontWeight: 500, fontSize: 32, color: MUTED}}>github.com / {s.owner}</div>
                <div style={{fontFamily: mono, fontWeight: 700, fontSize: s.repo.length > 16 ? 56 : 70, color: TEXT, overflowWrap: 'anywhere'}}>{s.repo}</div>
              </div>
            </div>
          </Pop>
          <Pop delay={0.25}>
            <div style={{padding: '40px 20px', borderRadius: 32, textAlign: 'center', background: 'rgba(255,216,77,0.08)', border: '1.5px solid rgba(255,216,77,0.4)', boxShadow: '0 0 60px rgba(255,216,77,0.12) inset'}}>
              <div style={{fontFamily: mono, fontWeight: 700, fontSize: 118, lineHeight: 1, color: STAR}}>★ {n.toLocaleString('en-US')}</div>
              <div style={{fontFamily: sans, fontWeight: 700, fontSize: 30, color: MUTED, marginTop: 18, letterSpacing: 1}}>{s.starsNote ?? 'GITHUB STARS'}</div>
            </div>
          </Pop>
          {s.chips?.length ? (
            <div style={{display: 'flex', gap: 18}}>
              {s.chips.slice(0, 3).map((c, i) => <Tile key={c.title} chip={c} accent={accent} delay={0.6 + i * 0.12} center />)}
            </div>
          ) : null}
        </div>
      );
    }
    case 'grid': {
      const cols = s.items.length <= 4 ? 2 : 3;
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap}}>
          <Kicker text={s.kicker} accent={accent} />
          <Pop delay={0.05}><Title text={s.title} highlight={s.highlight} accent={accent} /></Pop>
          <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 18}}>
            {s.items.map((c, i) => <Tile key={c.title} chip={c} accent={accent} delay={0.3 + i * 0.09} center />)}
          </div>
        </div>
      );
    }
    case 'terminal': {
      const total = s.lines.reduce((n, l) => n + l.text.length, 0);
      const typed = Math.floor(interpolate(t, [0.45, Math.max(0.9, dur * 0.72)], [0, total], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
      let left = typed;
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap}}>
          <Kicker text={s.kicker} accent={accent} />
          <Pop delay={0.05}><Title text={s.title} highlight={s.highlight} accent={accent} size={60} /></Pop>
          <Pop delay={0.2}>
            <div style={{borderRadius: 26, background: '#05080F', border: '1.5px solid rgba(255,255,255,0.1)', overflow: 'hidden'}}>
              <div style={{display: 'flex', gap: 12, padding: '18px 22px', background: 'rgba(255,255,255,0.05)'}}>
                {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 20, height: 20, borderRadius: 10, background: c}} />)}
              </div>
              <div style={{padding: '26px 30px', minHeight: 300, fontFamily: mono, fontSize: 31, lineHeight: 1.55}}>
                {s.lines.map((l, i) => {
                  const shown = l.text.slice(0, Math.max(0, left));
                  left -= l.text.length;
                  if (!shown && i > 0) return null;
                  const color = l.type === 'cmd' ? TEXT : l.type === 'ok' ? '#4ADE80' : MUTED;
                  const prefix = l.type === 'cmd' ? <span style={{color: accent}}>$ </span> : l.type === 'ok' ? '✓ ' : '';
                  const caret = left < 0 && left > -l.text.length - 1 && Math.floor(t * 2.5) % 2 === 0;
                  return <div key={i} style={{color, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{prefix}{shown}{caret ? <span style={{color: accent}}>▋</span> : null}</div>;
                })}
              </div>
            </div>
          </Pop>
          {s.stats?.length ? (
            <div style={{display: 'flex', gap: 18}}>
              {s.stats.slice(0, 3).map((x, i) => <Tile key={x.label} chip={{title: x.value, sub: x.label}} accent={accent} delay={dur * 0.7 + i * 0.1} center />)}
            </div>
          ) : null}
        </div>
      );
    }
    case 'compare': {
      const box = (b: {label: string; lines: string[]}, good: boolean, o: number) => (
        <div style={{opacity: o, transform: `translateY(${(1 - o) * 30}px)`, padding: '26px 28px', borderRadius: 26, background: good ? 'rgba(74,222,128,0.08)' : 'rgba(255,77,109,0.08)', border: `1.5px solid ${good ? 'rgba(74,222,128,0.45)' : 'rgba(255,77,109,0.4)'}`}}>
          <div style={{fontFamily: sans, fontWeight: 800, fontSize: 34, color: good ? '#4ADE80' : '#FF6B85', marginBottom: 14}}>{good ? '✓ ' : '✕ '}{b.label}</div>
          {b.lines.map((l, i) => <div key={i} style={{fontFamily: mono, fontSize: 27, lineHeight: 1.5, color: good ? TEXT : MUTED, overflowWrap: 'anywhere'}}>{l}</div>)}
        </div>
      );
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap: 28}}>
          <Kicker text={s.kicker} accent={accent} />
          <Pop delay={0.05}><Title text={s.title} highlight={s.highlight} accent={accent} size={60} /></Pop>
          <Pop delay={0.25}>{box(s.before, false, 1)}</Pop>
          {box(s.after, true, later)}
          {s.note ? <div style={{opacity: later, fontFamily: sans, fontWeight: 700, fontSize: 30, color: accent, textAlign: 'center'}}>{s.note}</div> : null}
        </div>
      );
    }
    case 'list':
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap}}>
          <Kicker text={s.kicker} accent={accent} />
          <Pop delay={0.05}><Title text={s.title} highlight={s.highlight} accent={accent} /></Pop>
          {s.items.map((c, i) => (
            <Pop key={c.title} delay={0.35 + i * (Math.min(1.1, dur / (s.items.length + 2)))}>
              <div style={{display: 'flex', gap: 24, alignItems: 'center', padding: '24px 26px', borderRadius: 26, background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.09)'}}>
                <div style={{flex: 'none', width: 64, height: 64, borderRadius: 20, background: `${accent}26`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: mono, fontWeight: 700, fontSize: 32}}>{i + 1}</div>
                <div>
                  <div style={{fontFamily: sans, fontWeight: 800, fontSize: 38, color: TEXT}}>{c.title}</div>
                  {c.sub ? <div style={{fontFamily: sans, fontWeight: 500, fontSize: 28, color: MUTED, marginTop: 4}}>{c.sub}</div> : null}
                </div>
              </div>
            </Pop>
          ))}
        </div>
      );
    case 'cta': {
      const pulse = 1 + Math.sin(t * 5) * 0.015;
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
          <Kicker text={s.kicker} accent={accent} />
          <Pop delay={0.05}><Title text={s.title} highlight={s.highlight} accent={accent} size={62} /></Pop>
          {s.items.map((c, i) => (
            <Pop key={c.label} delay={0.3 + i * 0.15}>
              <div style={{padding: '20px 26px', borderRadius: 22, background: '#05080F', border: '1.5px solid rgba(255,255,255,0.1)'}}>
                <div style={{fontFamily: sans, fontWeight: 700, fontSize: 24, color: MUTED, letterSpacing: 1, textTransform: 'uppercase'}}>{i + 1}. {c.label}</div>
                <div style={{fontFamily: mono, fontWeight: 700, fontSize: 31, color: STAR, marginTop: 6, overflowWrap: 'anywhere'}}>{c.code}</div>
              </div>
            </Pop>
          ))}
          <Pop delay={0.4 + s.items.length * 0.15}>
            <div style={{transform: `scale(${pulse})`, padding: '30px 20px', borderRadius: 28, textAlign: 'center', fontFamily: sans, fontWeight: 800, fontSize: 40, color: '#06101C', background: `linear-gradient(90deg, ${accent}, #7CF5C8)`, boxShadow: `0 10px 50px ${accent}55`}}>{s.button}</div>
          </Pop>
        </div>
      );
    }
  }
}

/** Phụ đề: chia cụm ≤ 4 từ (ngắt ở dấu câu), từ đang nói sáng màu nhấn, từ trong `accent` màu vàng. */
export function chunks(words: Word[]): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    cur.push(w);
    // Ngắt ở dấu câu chỉ khi cụm đã ≥ 3 từ, tránh cụm 1–2 từ lẻ ("Bonus:", "trang web,").
    if (cur.length >= 4 || (cur.length >= 3 && /[,.!?;:—]$/.test(w.text))) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  // Không để cụm 1 từ đứng một mình: gộp vào cụm trước (tối đa 6 từ).
  for (let i = out.length - 1; i > 0; i--) {
    if (out[i].length === 1 && out[i - 1].length <= 5) {
      out[i - 1] = [...out[i - 1], ...out[i]];
      out.splice(i, 1);
    }
  }
  return out;
}

const Captions: React.FC<{s: MotionScene; accent: string}> = ({s, accent}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const groups = chunks(s.words ?? []);
  const g = groups.find((c, i) => t < (groups[i + 1]?.[0].start ?? Infinity) && t >= c[0].start - 0.05) ?? (t < (groups[0]?.[0].start ?? 0) ? null : groups[groups.length - 1]);
  if (!g) return null;
  const marks = new Set((s.accent ?? []).map((a) => a.toLowerCase()));
  const pop = spring({frame: f - Math.round(g[0].start * fps), fps, config: {damping: 14, stiffness: 220}});
  return (
    <div style={{position: 'absolute', top: CAPTION_TOP, left: 120, right: 120, display: 'flex', justifyContent: 'center'}}>
      <div style={{transform: `scale(${0.92 + pop * 0.08})`, padding: '16px 28px', borderRadius: 24, background: 'rgba(3,6,12,0.72)', fontFamily: sans, fontWeight: 800, fontSize: 52, lineHeight: 1.25, textAlign: 'center', color: TEXT}}>
        {g.map((w, i) => {
          const now = t >= w.start && t < w.end + 0.08;
          const key = w.text.toLowerCase().replace(/[,.!?;:—]+$/, '');
          const color = marks.has(key) ? STAR : now ? accent : TEXT;
          return <span key={i} style={{color}}>{w.text}{i < g.length - 1 ? ' ' : ''}</span>;
        })}
      </div>
    </div>
  );
};

const Background: React.FC<{accent: string}> = ({accent}) => {
  const f = useCurrentFrame();
  const a = f / 90;
  const blob = (x: number, y: number, c: string, r: number) => (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: `radial-gradient(circle, ${c}55 0%, ${c}00 70%)`}} />
  );
  return (
    <AbsoluteFill style={{background: '#060A13', overflow: 'hidden'}}>
      {blob(260 + Math.sin(a) * 120, 520 + Math.cos(a * 0.8) * 90, accent, 520)}
      {blob(860 + Math.cos(a * 0.7) * 110, 1100 + Math.sin(a * 0.9) * 120, '#7C5CFF', 560)}
      {blob(540 + Math.sin(a * 0.5) * 160, 1700, '#FF4D9A', 420)}
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)', backgroundSize: '60px 60px'}} />
    </AbsoluteFill>
  );
};

const Header: React.FC<{p: MotionProps; index: number; progress: number; accent: string}> = ({p, index, progress, accent}) => (
  <div style={{position: 'absolute', top: 96, left: 60, right: 60}}>
    <div style={{display: 'flex', gap: 10}}>
      {p.scenes.map((_, i) => (
        <div key={i} style={{flex: 1, height: 7, borderRadius: 4, background: 'rgba(255,255,255,0.14)', overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${i < index ? 100 : i === index ? progress * 100 : 0}%`, background: accent}} />
        </div>
      ))}
    </div>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 26}}>
      <div style={{fontFamily: mono, fontWeight: 700, fontSize: 27, color: TEXT}}>
        <span style={{color: accent}}>● </span>{p.handle} <span style={{color: MUTED}}>· {p.series}</span>
      </div>
      <div style={{fontFamily: mono, fontWeight: 700, fontSize: 24, color: accent, padding: '8px 16px', borderRadius: 12, border: `1.5px solid ${accent}55`}}>
        {String(index + 1).padStart(2, '0')} · {p.scenes[index]?.label}
      </div>
    </div>
  </div>
);

const Scene: React.FC<{s: MotionScene; accent: string; frames: number}> = ({s, accent, frames}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = interpolate(f, [0, IN, frames - OUT, frames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const y = interpolate(f, [0, IN], [40, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: CARD_TOP, left: 60, right: 60, height: CARD_H, display: 'flex', alignItems: 'center', opacity: o, transform: `translateY(${y}px)`}}>
        <div style={{width: '100%', padding: '54px 50px', borderRadius: 44, background: 'rgba(12,17,30,0.80)', border: '1.5px solid rgba(255,255,255,0.08)', boxShadow: '0 30px 80px rgba(0,0,0,0.45)'}}>
          <SceneBody s={s} accent={accent} dur={frames / fps} />
        </div>
      </div>
      <Captions s={s} accent={accent} />
      {s.audio ? <Audio src={staticFile(s.audio)} /> : null}
    </AbsoluteFill>
  );
};

export const Motion: React.FC<MotionProps> = (p) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const accent = p.accent ?? '#38D9F5';
  let from = 0;
  const starts = p.scenes.map((s) => {
    const at = from;
    from += sceneFrames(s, fps);
    return at;
  });
  let index = 0;
  starts.forEach((s, i) => {
    if (f >= s) index = i;
  });
  const progress = (f - starts[index]) / sceneFrames(p.scenes[index], fps);
  return (
    <AbsoluteFill style={{fontFamily: sans}}>
      <Background accent={accent} />
      <Header p={p} index={index} progress={Math.min(1, progress)} accent={accent} />
      {p.scenes.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={sceneFrames(s, fps)}>
          <Scene s={s} accent={accent} frames={sceneFrames(s, fps)} />
          {i > 0 ? <Audio src={staticFile('sfx/ting.wav')} volume={0.1} /> : null}
        </Sequence>
      ))}
      {p.music ? <Audio src={staticFile(p.music)} volume={(fr) => interpolate(fr, [0, fps, durationInFrames - fps * 1.5, durationInFrames], [0, 0.1, 0.1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /> : null}
    </AbsoluteFill>
  );
};
