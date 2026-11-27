import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Freeze,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {ReviewProps, TransitionKind} from './types';
import {timeline, type Slot} from './timeline';
import {captionFont, titleFont} from './fonts';
import {Flower, Heart, Sparkle} from './Stickers';

/**
 * Gõ từng ký tự như mẫu CapCut: ký tự mới hiện nhỏ, thấp, mờ rồi nảy lên đúng chỗ (~4 khung).
 * Trả về các từ (giữ nguyên từ không bị ngắt dòng giữa chừng). Ký tự chưa tới lượt thì không render
 * để khung nền dài ra theo chữ.
 */
const PopText: React.FC<{
  text: string;
  charsPerSec: number;
  startIndex?: number;
  /** Giữ chỗ cho chữ chưa hiện (ẩn) để dòng không nhảy khi đang gõ */
  reserve?: boolean;
}> = ({text, charsPerSec, startIndex = 0, reserve = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const chars = Array.from(text);
  const words: {ch: string; idx: number}[][] = [[]];
  chars.forEach((ch, i) => {
    if (ch === ' ') words.push([]);
    else words[words.length - 1].push({ch, idx: startIndex + i});
  });
  const appearAt = (idx: number) => (idx * fps) / charsPerSec;
  return (
    <>
      {words.map((w, wi) => {
        const visible = reserve ? w : w.filter((c) => frame >= appearAt(c.idx));
        if (visible.length === 0) return null;
        return (
          <React.Fragment key={wi}>
            {wi > 0 && ' '}
            <span style={{whiteSpace: 'nowrap'}}>
              {visible.map((c) => {
                const shownYet = frame >= appearAt(c.idx);
                const p = interpolate(frame - appearAt(c.idx), [0, 4], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <span
                    key={c.idx}
                    style={{
                      display: 'inline-block',
                      transform: `translateY(${(1 - p) * 0.35}em) scale(${0.45 + 0.55 * p})`,
                      transformOrigin: '50% 100%',
                      opacity: shownYet ? 0.3 + 0.7 * p : 0,
                    }}
                  >
                    {c.ch}
                  </span>
                );
              })}
            </span>
          </React.Fragment>
        );
      })}
    </>
  );
};

const countChars = (s: string) => Array.from(s).length;

const TITLE_SPEED = 32; // ký tự/giây: đọc đủ 2 dòng trong ~0.9 s (hook phải đọc được ngay)

/** Âm thanh tiêu đề: chỉ 1 tiếng "ting" nhẹ lúc mở đầu (không lạm dụng tiếng tách từng chữ) */
const TitleSfx: React.FC = () => <Audio src={staticFile('sfx/ting.wav')} volume={0.3} />;

/** Mép giấy xé: đa giác răng cưa cố định theo độ dài dòng */
const tornClip = (seed: number) => {
  const pts: string[] = [];
  const n = 14;
  const r = (i: number) => ((Math.sin(seed * 12.9 + i * 78.2) * 43758.5) % 1 + 1) % 1;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${r(i) * 9}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${100 - r(i + 40) * 9}%`);
  return `polygon(${pts.join(',')})`;
};

/** Tiêu đề kiểu mẫu: chữ hồng trên mảnh giấy kem mép xé, gõ từng chữ */
const Title: React.FC<{lines: string[]}> = ({lines}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const SPEED = TITLE_SPEED;
  const starts = lines.map((_, i) =>
    lines.slice(0, i).reduce((sum, l) => sum + countChars(l) + 1, 0),
  );

  return (
    <AbsoluteFill style={{alignItems: 'center', top: '15.5%'}}>{/* mép trên giấy xé nằm dưới vùng cấm 14% */}
      <div style={{position: 'relative', textAlign: 'center'}}>
        {lines.map((line, i) => {
          const started = frame >= (starts[i] * fps) / SPEED;
          return (
            <div key={i} style={{height: 104, display: 'flex', justifyContent: 'center'}}>
              {started && (
                <span
                  style={{
                    fontFamily: titleFont,
                    fontSize: 76,
                    lineHeight: '96px',
                    color: '#e8478c',
                    background: 'rgba(251,242,228,0.93)',
                    padding: '0 26px',
                    clipPath: tornClip(i + 1),
                    whiteSpace: 'pre',
                  }}
                >
                  <PopText text={line} charsPerSec={SPEED} startIndex={starts[i]} />
                </span>
              )}
            </div>
          );
        })}
        <Flower size={52} style={{right: -46, top: -18}} />
        <Heart size={46} style={{left: -42, bottom: 6}} />
      </div>
    </AbsoluteFill>
  );
};

/** Phụ đề kiểu mẫu: chữ có chân vàng nhạt viền nâu, sao hồng nhỏ 2 bên */
const Caption: React.FC<{text: string; speakSeconds: number}> = ({text, speakSeconds}) => {
  const frame = useCurrentFrame();
  // Gõ xong nhanh (≤ 0.9 s, ≤ 35% thời gian cảnh) để câu đầy đủ đọc được ≥ 1 s – khớp captionTyping trong scripts/check.mjs
  const speed = Math.max(24, countChars(text) / Math.min(0.9, Math.max(0.5, speakSeconds * 0.35)));
  const opacity = interpolate(frame, [0, 3], [0, 1], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{alignItems: 'center', top: '23%', padding: '0 110px'}}>
      <div style={{position: 'relative', textAlign: 'center', opacity, textWrap: 'balance'}}>
        <span
          style={{
            fontFamily: captionFont,
            fontSize: 46,
            lineHeight: 1.35,
            color: '#fff5b0',
            WebkitTextStroke: '6px #4b3527',
            paintOrder: 'stroke fill',
            textShadow: '0 3px 6px rgba(0,0,0,0.25)',
          }}
        >
          <PopText text={text} charsPerSec={speed} reserve />
        </span>
        <Sparkle size={34} color="#ffb3d1" style={{left: -40, top: -14}} />
        <Sparkle size={40} color="#ff8fbd" style={{right: -46, top: -22}} delay={4} />
      </div>
    </AbsoluteFill>
  );
};

/** Nhãn TRƯỚC / SAU: viên giấy kem chữ hồng như tiêu đề, hiện nhẹ */
const CompareLabel: React.FC<{text: string; side: 'left' | 'right'; delay: number}> = ({text, side, delay}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame - delay, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 250,
        [side]: 0,
        width: 540,
        display: 'flex',
        justifyContent: 'center',
        opacity: t,
        transform: `translateY(${(1 - t) * 14}px)`,
      }}
    >
      <div
        style={{
          fontFamily: titleFont,
          fontSize: 44,
          letterSpacing: 4,
          color: '#e8478c',
          background: '#fff8ef',
          padding: '10px 34px',
          borderRadius: 999,
          boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** Cảnh so sánh chia đôi: 2 nửa 540x1920 cắt từ clip gốc (không phóng to), bên "sau" lộ dần từ vạch giữa */
const CompareShot: React.FC<{c: NonNullable<ReviewProps['shots'][number]['compare']>; fps: number}> = ({c, fps}) => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [0, 9], [0, 1], {extrapolateRight: 'clamp'});
  const half = (src: string, x: number, freeze?: number) => {
    const video = (
      <OffthreadVideo
        src={staticFile(src)}
        muted
        style={{width: 1080, height: 1920, position: 'absolute', left: -Math.max(0, Math.min(540, 1080 * x - 270)), top: 0}}
      />
    );
    return freeze === undefined ? video : <Freeze frame={Math.round(freeze * fps)}>{video}</Freeze>;
  };
  const [l, r] = c.labels ?? ['TRƯỚC', 'SAU'];
  return (
    <AbsoluteFill style={{backgroundColor: '#fff'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 1920, overflow: 'hidden'}}>{half(c.before, c.beforeX ?? 0.5, c.beforeFreeze)}</div>
      <div style={{position: 'absolute', left: 540, top: 0, width: 540, height: 1920, overflow: 'hidden', clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`}}>
        {half(c.after, c.afterX ?? 0.5)}
      </div>
      <div style={{position: 'absolute', left: 537, top: 0, width: 6, height: 1920, background: '#fff', boxShadow: '0 0 12px rgba(0,0,0,0.25)'}} />
      <CompareLabel text={l} side="left" delay={2} />
      <CompareLabel text={r} side="right" delay={8} />
    </AbsoluteFill>
  );
};

/** Kết video: nền kem phủ dần 0.5 s cuối, không giật. */
const EndFade: React.FC = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{backgroundColor: '#f4f1fa', opacity: interpolate(frame, [0, 15], [0, 1], {extrapolateRight: 'clamp'})}} />;
};

const PILL: React.CSSProperties = {fontFamily: titleFont, fontSize: 58, letterSpacing: 4, color: '#e8478c', background: '#fff8ef', padding: '12px 40px', borderRadius: 999, boxShadow: '0 6px 18px rgba(0,0,0,0.18)', whiteSpace: 'nowrap'};
const LABEL_TOP = 1150; // ~60% chiều cao: cạnh má/cằm, trên vùng cấm 35% dưới

/** Nhãn đặt giữa tại x (dùng trong lúc vạch so sánh quét) */
const Pill: React.FC<{text: string; x: number}> = ({text, x}) => (
  <div style={{position: 'absolute', top: LABEL_TOP, left: x, transform: 'translateX(-50%)'}}>
    <div style={PILL}>{text}</div>
  </div>
);

/** 2 nhãn trái/phải cho khung nửa chưa/nửa rồi: hiện lần lượt, đứng yên tới hết cảnh */
const SideLabels: React.FC<{labels: [string, string]}> = ({labels}) => {
  const frame = useCurrentFrame();
  const t = (d: number) => interpolate(frame - d, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      {labels.map((text, k) => (
        <div key={k} style={{position: 'absolute', top: LABEL_TOP, left: k === 0 ? 270 : 810, transform: `translate(-50%, ${(1 - t(k * 8)) * 12}px)`, opacity: t(k * 8)}}>
          <div style={{...PILL, fontSize: 46, padding: '10px 30px'}}>{text}</div>
        </div>
      ))}
    </>
  );
};

/** Nhãn TRƯỚC / SAU của cảnh so sánh */
const ShotLabel: React.FC<{text: string; instant?: boolean}> = ({text, instant}) => {
  const frame = useCurrentFrame();
  // sau slider nhãn đã nằm sẵn giữa khung (Pill trượt về) → hiện ngay, không tắt/bật lại
  const t = instant ? 1 : interpolate(frame, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: LABEL_TOP, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: t, transform: `translateY(${(1 - t) * 12}px)`}}>
      <div style={PILL}>{text}</div>
    </div>
  );
};

/** Phụ đề bắt đầu khi chuyển cảnh xong; riêng slider: ngay khi vạch dừng (9f) – khớp scripts/check.mjs */
const capStart = (slot: Slot) => (slot.kind === 'slider' ? 9 : slot.inT + 2);

/** Lớp 1 cảnh: tự làm chuyển cảnh vào (inT) và ra (outT) theo kiểu đã chọn. Cảnh sau nằm trên cảnh trước. */
const ShotLayer: React.FC<{slot: Slot; outKind: TransitionKind | null; sliderStop?: number; children: React.ReactNode}> = ({slot, outKind, sliderStop = 0.5, children}) => {
  const frame = useCurrentFrame();
  const ease = Easing.inOut(Easing.cubic);
  const p = slot.inT ? interpolate(frame, [0, slot.inT], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease}) : 1;
  const style: React.CSSProperties = {};
  const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease} as const;
  if (slot.kind === 'soft') style.opacity = p;
  // slider: cảnh sau lộ dần từ trái sang phải sau 1 vạch trắng (kiểu so sánh trước/sau), không chồng 2 lớp
  // vạch đi tới sliderStop (9f, chọn sao cho má nằm ở cả 2 nửa) → dừng ~0.6 s cho 2 nửa TRƯỚC/SAU đứng cạnh nhau → đi hết (9f)
  const sliderX =
    slot.kind === 'slider' && slot.inT > 16 && frame < slot.inT
      ? interpolate(frame, [0, 9, slot.inT - 9, slot.inT], [0, sliderStop, sliderStop, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease}) * 1080
      : null;
  if (sliderX !== null) style.clipPath = `inset(0 ${1080 - sliderX}px 0 0)`;
  if (slot.kind === 'blur') {
    style.opacity = p;
    if (p < 1) style.filter = `blur(${(1 - p) * 16}px)`;
  }
  if (slot.kind === 'dip') style.opacity = interpolate(frame, [slot.inT / 2, slot.inT], [0, 1], clamp);
  // cảnh trước: nhoè dần (blur) hoặc lắng về nền kem (dip) trong lúc cảnh sau hiện lên
  const outStart = slot.len - slot.outT;
  if (outKind === 'blur' && frame > outStart) style.filter = `blur(${interpolate(frame, [outStart, slot.len], [0, 16], clamp)}px)`;
  const dipOut = outKind === 'dip' ? interpolate(frame, [outStart, slot.len - slot.outT / 2], [0, 1], clamp) : 0;
  return (
    <>
    <AbsoluteFill style={style}>
      {children}
      {dipOut > 0 && <AbsoluteFill style={{backgroundColor: '#f4f1fa', opacity: dipOut}} />}
    </AbsoluteFill>
    {sliderX !== null && (
      <AbsoluteFill>
        <div style={{position: 'absolute', top: 0, left: sliderX - 3, width: 6, height: 1920, background: '#fff', boxShadow: '0 0 14px rgba(0,0,0,0.3)'}} />
        {/* mỗi nửa giữ nhãn riêng trong lúc quét: trái = SAU (cảnh mới), phải = TRƯỚC */}
        {sliderX > 200 && <Pill text="SAU" x={sliderX / 2} />}
        {sliderX < 880 && <Pill text="TRƯỚC" x={(sliderX + 1080) / 2} />}
      </AbsoluteFill>
    )}
    </>
  );
};

export const Review: React.FC<ReviewProps> = ({title, shots, music, sfx}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const f = (s: number) => Math.round(s * fps);
  const {slots} = timeline(shots, fps);

  return (
    <AbsoluteFill style={{backgroundColor: '#f4f1fa'}}>
      {music && (
        <Audio
          src={staticFile(music.file)}
          startFrom={f(music.start ?? 0)}
          loop
          volume={(fr) =>
            (music.volume ?? 0.25) *
            interpolate(fr, [0, 10, durationInFrames - 20, durationInFrames], [0, 1, 1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      )}

      {shots.map((s, i) => {
        const slot = slots[i];
        const audioIn = Math.max(3, slot.inT), audioOut = Math.max(3, slot.outT);
        return (
          <Sequence key={i} from={slot.from} durationInFrames={slot.len}>
            <ShotLayer slot={slot} outKind={slots[i + 1]?.kind ?? null} sliderStop={s.sliderStop}>
              {s.compare ? (
                <CompareShot c={s.compare} fps={fps} />
              ) : (
                <OffthreadVideo
                  src={staticFile(s.file)}
                  startFrom={f(s.start ?? 0)}
                  playbackRate={s.rate ?? 1}
                  muted={(s.rate ?? 1) !== 1}
                  volume={(fr) =>
                    (s.volume ?? 0) * // tiếng gốc tắt mặc định – chỉ giữ tiếng tự thêm (ting, nhạc, giọng đọc)
                    
                    interpolate(fr, [0, audioIn, slot.len - audioOut, slot.len], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
                  }
                  style={{width: '100%', height: '100%', objectFit: 'cover'}}
                />
              )}
              {s.voice && (
                <Sequence from={4}>
                  <Audio src={staticFile(s.voice)} volume={1} />
                </Sequence>
              )}
              {s.label && (
                <Sequence from={slot.inT} durationInFrames={Math.max(1, slot.len - slot.inT - slot.outT)}>
                  <ShotLabel text={s.label} instant={slot.kind === 'slider'} />
                </Sequence>
              )}
              {s.sideLabels && (
                <Sequence from={slot.inT + 4} durationInFrames={Math.max(1, slot.len - slot.inT - 4 - slot.outT)}>
                  <SideLabels labels={s.sideLabels} />
                </Sequence>
              )}
              {i === 0 && <Title lines={title} />}
              {i === 0 && sfx && <TitleSfx />}
              {i > 0 && s.caption && (s.captionShots ?? 1) === 1 && slot.kind !== 'slider' && (
                <Sequence from={capStart(slot)} durationInFrames={Math.max(1, slot.len - capStart(slot) - slot.outT)}>
                  <Caption text={s.caption} speakSeconds={s.duration - 0.4 - (capStart(slot) + slot.outT) / fps} />
                </Sequence>
              )}
            </ShotLayer>
          </Sequence>
        );
      })}
      {shots.map((s, i) => {
        // Phụ đề lớp trên cùng: câu kéo qua nhiều cảnh (captionShots) và phụ đề cảnh slider – khớp check.mjs
        const k = s.captionShots ?? 1;
        // cảnh slider: phụ đề nằm ngoài lớp bị cắt theo vạch (không bị vạch che chữ)
        if (i === 0 || !s.caption || (k === 1 && slots[i].kind !== 'slider')) return null;
        const first = slots[i], last = slots[Math.min(slots.length - 1, i + k - 1)];
        const start = first.from + capStart(first), end = last.from + last.len - last.outT;
        return (
          <Sequence key={`cap${i}`} from={start} durationInFrames={Math.max(1, end - start)}>
            <Caption text={s.caption} speakSeconds={(end - start) / fps - 0.4} />
          </Sequence>
        );
      })}
      <Sequence from={durationInFrames - 15}>
        <EndFade />
      </Sequence>
    </AbsoluteFill>
  );
};
