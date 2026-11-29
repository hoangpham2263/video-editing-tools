import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BeVietnamPro';

const font = loadFont('normal', {weights: ['500', '700', '800'], subsets: ['latin', 'vietnamese']}).fontFamily;

export type AngleShot = {
  clip: string; from: number; beats: number;
  zoom?: [number, number]; origin?: string; shake?: boolean; rate?: number; flash?: boolean;
  tag?: string; title?: string[];
};
export type AngleProps = {
  code: string; bpm: number; music: string | null; shots: AngleShot[];
  end: {beats: number; name: string; price: string; was?: string; off?: string; cta: string};
};

export const beatFrames = (bpm: number, fps: number) => Math.round((60 / bpm) * fps);
export const angleDuration = (p: AngleProps, fps: number) =>
  (p.shots.reduce((s, x) => s + x.beats, 0) + p.end.beats) * beatFrames(p.bpm, fps);

const INK = '#1d1f22';

const Pop: React.FC<{delay?: number; children: React.ReactNode}> = ({delay = 0, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - delay, fps, config: {damping: 14, stiffness: 170, mass: 0.6}});
  return <div style={{opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 48}px) scale(${0.9 + 0.1 * s})`}}>{children}</div>;
};

const Pill: React.FC<{text: string; size: number; weight?: number}> = ({text, size, weight = 700}) => (
  <div style={{background: 'rgba(255,255,255,0.94)', color: INK, fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.25,
    padding: `${size * 0.26}px ${size * 0.6}px`, borderRadius: size * 0.36, boxShadow: '0 12px 36px rgba(0,0,0,0.16)', whiteSpace: 'nowrap'}}>{text}</div>
);

const Shot: React.FC<{p: AngleProps; s: AngleShot; length: number; first: boolean}> = ({p, s, length, first}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [z0, z1] = s.zoom ?? [1, 1.06];
  const drift = interpolate(f, [0, length], [z0, z1], {extrapolateRight: 'clamp'});
  // punch-in on the beat: starts a bit bigger and settles
  const punch = first ? 0 : interpolate(f, [0, 7], [0.09, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const blur = first ? 0 : interpolate(f, [0, 4], [10, 0], {extrapolateRight: 'clamp'});
  const amp = s.shake ? interpolate(f, [0, 12], [22, 0], {extrapolateRight: 'clamp'}) : 0;
  const x = Math.sin(f * 2.4) * amp;
  const r = Math.sin(f * 1.9) * amp * 0.06;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#e9e7e3'}}>
      <AbsoluteFill style={{transform: `translateX(${x}px) rotate(${r}deg) scale(${drift + punch + amp / 600})`, transformOrigin: s.origin ?? '50% 40%', filter: blur ? `blur(${blur}px)` : undefined}}>
        <OffthreadVideo muted src={staticFile(`clips/${p.code}/${s.clip}.mp4`)} startFrom={Math.round(s.from * fps)} playbackRate={s.rate ?? 1} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      {s.flash ? <AbsoluteFill style={{background: '#fff', opacity: interpolate(f, [0, 8], [0.92, 0], {extrapolateRight: 'clamp'})}} /> : null}
      {s.title ? (
        <div style={{position: 'absolute', top: 1000, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
          {s.title.map((t, i) => <Pop key={t} delay={i * 5}><Pill text={t} size={i === 0 ? 76 : 52} weight={i === 0 ? 800 : 500} /></Pop>)}
        </div>
      ) : null}
      {s.tag ? (
        <div style={{position: 'absolute', top: 1128, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <Pop delay={3}><Pill text={s.tag} size={52} /></Pop>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{p: AngleProps}> = ({p}) => {
  const f = useCurrentFrame();
  const sway = Math.sin(f / 7) * interpolate(f, [0, 70], [3.2, 0.6], {extrapolateRight: 'clamp'});
  const e = p.end;
  return (
    <AbsoluteFill style={{background: '#f3f2ef', alignItems: 'center', fontFamily: font, color: INK}}>
      <div style={{marginTop: 170, width: 860, height: 860, borderRadius: 44, overflow: 'hidden', boxShadow: '0 30px 70px rgba(0,0,0,0.14)'}}>
        <Img src={staticFile(`clips/${p.code}/product.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', transformOrigin: '50% 8%', transform: `rotate(${sway}deg) scale(1.08)`}} />
      </div>
      <div style={{marginTop: 54, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20}}>
        <Pop delay={3}><div style={{fontSize: 52, fontWeight: 700}}>{e.name}</div></Pop>
        <Pop delay={8}>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 28}}>
            <span style={{fontSize: 120, fontWeight: 800, color: '#d9480f'}}>{e.price}</span>
            {e.was ? <span style={{fontSize: 48, fontWeight: 500, color: '#8a8d91', textDecoration: 'line-through'}}>{e.was}</span> : null}
            {e.off ? <span style={{fontSize: 40, fontWeight: 700, background: '#ffe8dc', color: '#d9480f', padding: '6px 18px', borderRadius: 14}}>{e.off}</span> : null}
          </div>
        </Pop>
        <Pop delay={14}><div style={{background: INK, color: '#fff', fontSize: 46, fontWeight: 700, padding: '22px 54px', borderRadius: 999}}>{e.cta}</div></Pop>
      </div>
    </AbsoluteFill>
  );
};

export const AngleTurn: React.FC<AngleProps> = (p) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const beat = beatFrames(p.bpm, fps);
  let at = 0;
  const shots = p.shots.map((s, i) => {
    const from = at, length = s.beats * beat;
    at += length;
    return <Sequence key={i} from={from} durationInFrames={length}><Shot p={p} s={s} length={length} first={i === 0} /></Sequence>;
  });
  const flash = interpolate(frame - at, [-1, 0, 6], [0, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      {shots}
      <Sequence from={at} durationInFrames={p.end.beats * beat}><EndCard p={p} /></Sequence>
      <AbsoluteFill style={{background: '#fff', opacity: flash, pointerEvents: 'none'}} />
      {p.music ? <Audio src={staticFile(`clips/${p.code}/${p.music}`)} /> : null}
    </AbsoluteFill>
  );
};
