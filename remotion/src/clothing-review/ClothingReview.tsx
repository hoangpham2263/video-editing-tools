import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BeVietnamPro';

const font = loadFont('normal', {weights: ['700'], subsets: ['latin', 'vietnamese']}).fontFamily;

/** Camera keyframe: at `beat`, zoom and view centre (x, y in 0..1 of the clip). */
export type Key = [beat: number, zoom: number, x: number, y: number];
export const FPS = 24; // same rate as the generated clip: no duplicated frames
export type ReviewProps = {code: string; bpm: number; beats: number; name: string; nameBeats: [number, number]; music: string | null; camera: Key[]};

export const beatFrames = (bpm: number, fps: number) => (60 / bpm) * fps;
export const reviewDuration = (p: ReviewProps, fps: number) => Math.round(p.beats * beatFrames(p.bpm, fps));

/** One smooth path through all keyframes (monotone cubic): speed never jumps and nothing overshoots. */
const along = (keys: Key[], i: number, beat: number) => {
  const slope = (k: number) => (keys[k + 1][i] - keys[k][i]) / (keys[k + 1][0] - keys[k][0]);
  const tangent = (k: number) => {
    if (k === 0 || k === keys.length - 1) return 0;
    const a = slope(k - 1), b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let k = 0;
  while (k < keys.length - 2 && beat > keys[k + 1][0]) k++;
  const h = keys[k + 1][0] - keys[k][0];
  const t = Math.min(1, Math.max(0, (beat - keys[k][0]) / h));
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * keys[k][i] + (t3 - 2 * t2 + t) * h * tangent(k) + (-2 * t3 + 3 * t2) * keys[k + 1][i] + (t3 - t2) * h * tangent(k + 1);
};

export const ClothingReview: React.FC<ReviewProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const beat = frame / beatFrames(p.bpm, fps);
  const ready = p.camera.length > 1;
  const zoom = ready ? along(p.camera, 1, beat) : 1;
  const edge = 0.5 / zoom;
  const keep = (v: number) => Math.min(1 - edge, Math.max(edge, v));
  const x = keep(ready ? along(p.camera, 2, beat) : 0.5), y = keep(ready ? along(p.camera, 3, beat) : 0.5);
  const [a, b] = p.nameBeats;
  const show = interpolate(beat, [a, a + 1, b - 1, b], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <AbsoluteFill style={{transformOrigin: '0 0', transform: `translate(${(0.5 - x * zoom) * width}px, ${(0.5 - y * zoom) * height}px) scale(${zoom})`, willChange: 'transform'}}>
        {p.code ? <OffthreadVideo muted src={staticFile(`clips/${p.code}/main.mp4`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
      </AbsoluteFill>
      {p.name && show > 0 ? (
        <div style={{position: 'absolute', top: 1190, width: '100%', display: 'flex', justifyContent: 'center', opacity: show, transform: `translateY(${(1 - show) * 18}px)`}}>
          <div style={{background: 'rgba(255,255,255,0.94)', color: '#1d1f22', fontFamily: font, fontWeight: 700, fontSize: 52, padding: '14px 32px', borderRadius: 20}}>{p.name}</div>
        </div>
      ) : null}
      {p.music ? <Audio src={staticFile(`clips/${p.code}/${p.music}`)} /> : null}
    </AbsoluteFill>
  );
};
