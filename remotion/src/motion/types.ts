/**
 * Props của composition "Motion": video giới thiệu dựng hoàn toàn từ kịch bản (không cần quay).
 * Người viết chỉ soạn products/<mã>/script.json (các trường không có dấu "đo tự động");
 * scripts/motion-build.mjs đọc giọng, đo thời gian rồi điền phần còn lại.
 */

/** Một từ của phụ đề, giây tính từ đầu cảnh (đo tự động). */
export type Word = {text: string; start: number; end: number};

export type Chip = {title: string; sub?: string};
export type TermLine = {type: 'cmd' | 'out' | 'ok'; text: string};
export type CodeItem = {label: string; code: string};

type Base = {
  /** Nhãn nhỏ góc phải, vd "HOOK", "REPO" */
  label: string;
  /** Câu giọng đọc nói (viết số và ký hiệu bằng chữ, vd "hai mươi đô") */
  spoken: string;
  /** Câu hiện thành phụ đề (được dùng ký hiệu, vd "$20/tháng"); bỏ trống = giống spoken */
  display?: string;
  /** Từ trong phụ đề được tô màu nhấn */
  accent?: string[];
  /** đo tự động */
  words?: Word[];
  /** đo tự động: độ dài cảnh (giây) */
  duration?: number;
  /** đo tự động: file giọng trong public/ */
  audio?: string;
};

export type HookScene = Base & {kind: 'hook'; kicker: string; title: string; highlight?: string; big?: string; bigNote?: string; strike?: boolean};
export type RepoScene = Base & {kind: 'repo'; owner: string; repo: string; stars: number; starsNote?: string; chips?: Chip[]};
export type GridScene = Base & {kind: 'grid'; kicker: string; title: string; highlight?: string; items: Chip[]};
export type TerminalScene = Base & {kind: 'terminal'; kicker: string; title: string; highlight?: string; lines: TermLine[]; stats?: {value: string; label: string}[]};
export type CompareScene = Base & {kind: 'compare'; kicker: string; title: string; highlight?: string; before: {label: string; lines: string[]}; after: {label: string; lines: string[]}; note?: string};
export type ListScene = Base & {kind: 'list'; kicker: string; title: string; highlight?: string; items: Chip[]};
export type CtaScene = Base & {kind: 'cta'; kicker: string; title: string; highlight?: string; items: CodeItem[]; button: string};

export type MotionScene = HookScene | RepoScene | GridScene | TerminalScene | CompareScene | ListScene | CtaScene;
export type SceneKind = MotionScene['kind'];

export type MotionProps = {
  /** = slug template trong templates/<slug>.json */
  template: string;
  /** Tên kênh hiện góc trái, vd "@hoangpham" */
  handle: string;
  /** Chuỗi bài, vd "OPEN-SOURCE AI" */
  series: string;
  /** Màu nhấn chính (hex) */
  accent?: string;
  scenes: MotionScene[];
  /** đo tự động: nhạc nền trong public/ */
  music?: string;
};
