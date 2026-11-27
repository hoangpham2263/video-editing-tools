#!/usr/bin/env node
// Bắt "khựng": đoạn hình gần như đứng yên trong cảnh đồ vật/tay (sau khi cắt, trước khi render). build.sh tự gọi.
// Độ chuyển động = trung bình chênh lệch điểm ảnh giữa 2 frame liền nhau (ảnh xám 96px). Cầm tay rung ≈ 2–4, động tác thật ≥ 5.
// Đứng yên = trung bình trượt 0.5 s < STILL (3.5). Chỉ là LƯU Ý cho QA: động tác nhỏ/chậm (bóc màng, ấn phấn, ngón tìm mép)
// đo ra gần giống đứng yên – QA xem khung, khựng thật (không có hành động) mới cắt; không bao giờ cắt cụt hành động để qua lưu ý.
// Cảnh mặt (hook, thoa, so_sanh, ket_qua, ket) và flat lay (san_pham) được phép tĩnh nên bỏ qua.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [slug] = process.argv.slice(2);
if (!slug) { console.error('dùng: node scripts/motion.mjs <mã>'); process.exit(2); }
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const props = JSON.parse(fs.readFileSync(`${ROOT}/products/${slug}/props.json`, 'utf8'));
const SKIP = new Set(['hook', 'thoa', 'so_sanh', 'ket_qua', 'ket', 'san_pham']);
const STILL = 3.5, WIN = 15, FPS = 30;
const errors = [], warnings = [];
for (const [i, s] of props.shots.entries()) {
  if (SKIP.has(s.part)) continue;
  const file = `${ROOT}/remotion/public/${s.file}`;
  const out = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=96:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-an', '-f', 'null', '-'], {encoding: 'utf8', maxBuffer: 1 << 26});
  const v = [...out.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const still = v.map((_, k) => { const a = v.slice(Math.max(0, k - (WIN >> 1)), k + (WIN >> 1) + 1); return a.reduce((x, y) => x + y, 0) / a.length < STILL; });
  for (let k = 0; k < still.length;) {
    if (!still[k]) { k++; continue; }
    let e = k; while (e < still.length && still[e]) e++;
    const sec = (e - k) / FPS / (s.rate ?? 1), at = `${(k / FPS).toFixed(2)}–${(e / FPS).toFixed(2)}s`;
    const msg = `cảnh ${i + 1} (${path.basename(s.file, '.mp4')}): đứng yên ${sec.toFixed(1)}s ở ${at} của clip`;
    if (sec >= 0.5) warnings.push(msg);
    k = e;
  }
}
for (const w of warnings) console.log(`   cần xem (có thể khựng): ${w}`);
for (const e of errors) console.log(`   lỗi khựng: ${e} – cắt bỏ, vào/ra theo hành động`);
console.log(errors.length ? '✗ khựng' : '✓ không khựng');
process.exit(errors.length ? 1 : 0);
