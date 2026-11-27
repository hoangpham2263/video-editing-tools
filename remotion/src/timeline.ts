import type {Shot, TransitionKind} from './types';

/** Độ dài chuyển cảnh (frame) – ngắn, mềm, không giật. */
export const TRANSITION_FRAMES: Record<TransitionKind, number> = {cut: 0, soft: 3, blur: 8, dip: 12, slider: 36};

/**
 * Chuyển cảnh VÀO cảnh i khi props không ghi rõ (như editor: phần lớn là cắt thẳng, hiệu ứng chỉ ở chỗ đổi ý):
 * mặc định soft 3 frame (cắt trên hành động nhưng không khựng); cut chỉ khi nối liền cùng clip;
 * không tự dùng dip (lắng qua nền kem trông như chớp sáng giữa 2 cảnh tối).
 */
export function transitionInto(shots: Shot[], i: number): TransitionKind {
  if (i === 0) return 'cut';
  const s = shots[i], prev = shots[i - 1];
  if (s.transition) return s.transition;
  if (FACE_PARTS.has(s.part ?? '') && FACE_PARTS.has(prev.part ?? '')) return 'cut';
  return 'soft';
}

/** Cảnh mặt người: mặt → mặt cắt thẳng (hoà sẽ hiện 2 đôi mắt) */
const FACE_PARTS = new Set(['hook', 'thoa', 'so_sanh', 'ket_qua', 'ket']);

export type Slot = {from: number; len: number; inT: number; outT: number; kind: TransitionKind};

/** Vị trí từng cảnh trên trục thời gian: cảnh sau chồng lên cảnh trước đúng bằng độ dài chuyển cảnh. */
export function timeline(shots: Shot[], fps: number) {
  const slots: Slot[] = [];
  let at = 0;
  shots.forEach((s, i) => {
    const kind = transitionInto(shots, i);
    const inT = TRANSITION_FRAMES[kind];
    const from = Math.max(0, at - inT);
    const len = Math.round(s.duration * fps);
    if (i > 0) slots[i - 1].outT = inT;
    slots.push({from, len, inT, outT: 0, kind});
    at = from + len;
  });
  return {slots, total: at};
}
