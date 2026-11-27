#!/usr/bin/env node
// Kiểm tra cách dựng của sản phẩm theo template DỰNG SOURCE.
// Template dựng source là CODE của skill: templates/<slug>.json (parts + rules, commit vào git) – không nằm trong DB/app.
// Video Studio chỉ giữ template cùng tên (mode "edit", edit.slug, edit.skill = đường dẫn file này) để hiện trong thư viện.
// Template Flow (mode "flow") ở thư viện app không dùng để dựng source.
//   node scripts/check.mjs <mã> [props.json khác]   kiểm 1 sản phẩm (build.sh gọi; lỗi → exit 1)
//   node scripts/check.mjs --all                    kiểm mọi products/*/props*.json
//   node scripts/check.mjs --templates              liệt kê template dựng source đang có
// Lỗi (dừng dựng): thiếu/sai template, template Flow, cảnh thiếu "part" hoặc part không có trong template, sai thứ tự phần,
//   cảnh đầu không phải phần đầu của template hoặc có phụ đề, tiêu đề dòng 2 không phải "Nhà <THƯƠNG HIỆU IN HOA>".
//   phần thiếu cảnh (ít hơn số tối thiểu = bỏ bước), cảnh trùng nhau (2 cảnh lấy cùng đoạn của 1 clip), cảnh dài hơn đoạn cắt,
//   tên-xuất trong cuts.txt không khớp cảnh nào, source.txt thiếu file trong work/<mã>/source hoặc file "chọn" không có cảnh nào.
// Cảnh báo: phần nhiều cảnh hơn template gợi ý, 2 cảnh liền nhau cùng clip sát nhau (< 1.5 s, dễ thấy lặp),
//   cảnh ngắn < 1.8 s hoặc dài > 3.6 s (nhịp đều ~2.4–3.2 s), tổng ngoài 20–60 s.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PROD = path.join(ROOT, "products");
export const LIBRARY = process.env.VIDEO_LIBRARY ?? path.join(os.homedir(), "Startup/hoangpham-local/project/data/video/library/templates");

export const SKILL_TEMPLATES = path.join(ROOT, "templates");

/** Template dựng source (code của skill) + tên template Flow của app (để báo lỗi): { slug, name, mode, parts, rules, studioId, useFor }. */
export function libraryTemplates() {
  const edits = readdirSync(SKILL_TEMPLATES).filter((f) => f.endsWith(".json")).map((f) => {
    const t = JSON.parse(readFileSync(path.join(SKILL_TEMPLATES, f), "utf8"));
    return { slug: t.slug, name: t.name, mode: "edit", parts: t.parts ?? [], rules: t.rules ?? [], useFor: t.useFor ?? "", studioId: t.studioId };
  });
  const flows = !existsSync(LIBRARY) ? [] : readdirSync(LIBRARY).flatMap((id) => {
    const f = path.join(LIBRARY, id, "template.json");
    if (!existsSync(f)) return [];
    const t = JSON.parse(readFileSync(f, "utf8"));
    if ((t.mode ?? "flow") === "edit") return [];
    return [{ slug: t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), name: t.name, mode: "flow", parts: [], rules: [], useFor: "", studioId: id }];
  });
  return [...edits, ...flows];
}
const loadTemplate = (slug) => libraryTemplates().find((t) => t.slug === slug) ?? null;

export function check(propsFile) {
  const errors = [], warnings = [];
  const p = JSON.parse(readFileSync(propsFile, "utf8"));
  const t = loadTemplate(p.template);
  const edits = libraryTemplates().filter((x) => x.mode === "edit").map((x) => x.slug);
  if (!t) {
    errors.push(`"template" = ${JSON.stringify(p.template ?? null)} không có trong templates/ của skill (template dựng source: ${edits.join(", ")})`);
    return { p, t, errors, warnings };
  }
  if (t.mode !== "edit") {
    errors.push(`"${t.name}" là template Flow (AI tạo video), không dùng để dựng source. Chọn 1 template dựng source: ${edits.join(", ")}`);
    return { p, t, errors, warnings };
  }
  const order = t.parts.map((x) => x.id);
  const counts = Object.fromEntries(order.map((id) => [id, 0]));
  let last = -1;
  p.shots.forEach((s, i) => {
    const name = `cảnh ${i + 1} (${path.basename(s.file)})`;
    const at = order.indexOf(s.part);
    if (at < 0) return errors.push(`${name}: part ${JSON.stringify(s.part ?? null)} không có trong template (${order.join(", ")})`);
    if (at < last) errors.push(`${name}: phần "${s.part}" đứng sau "${order[last]}" – sai thứ tự template`);
    const compare = t.parts[at].kind === "compare" || s.part === "so_sanh";
    if (!compare && s.compare) errors.push(`${name}: chỉ phần so sánh mới dùng "compare" (ưu tiên so sánh có sẵn trong source)`);
    last = Math.max(last, at);
    counts[s.part]++;
  });
  if (p.shots[0] && p.shots[0].part !== order[0]) errors.push(`cảnh đầu phải là phần "${order[0]}" (hook)`);
  transitionChecks(p, errors);
  coverCheck(p, errors);
  if (p.shots[0]?.caption) errors.push("cảnh đầu không có phụ đề (đã có tiêu đề)");
  const line2 = p.title?.[1] ?? "";
  const brand = line2.replace(/^Nhà\s+/, "");
  if (!/^Nhà\s+\S/.test(line2) || brand !== brand.toUpperCase()) errors.push(`tiêu đề dòng 2 phải là "Nhà <THƯƠNG HIỆU IN HOA>", đang là "${line2}"`);
  for (const part of t.parts) {
    const [min, max] = part.shots, n = counts[part.id];
    if (n < min) errors.push(`phần "${part.id}" (${part.title ?? part.id}) có ${n} cảnh, cần ít nhất ${min} – không bỏ bước`);
    else if (n > max) warnings.push(`phần "${part.id}" có ${n} cảnh, template gợi ý tối đa ${max}`);
  }
  editorChecks(propsFile, p, errors, warnings);
  return { p, t, errors, warnings };
}

/** Cảnh mặt người – giữ khớp với FACE_PARTS trong remotion/src/timeline.ts */
const FACE_PARTS = new Set(["hook", "thoa", "so_sanh", "ket_qua", "ket"]);

/** Chuyển cảnh theo rules.md "Chuyển cảnh" – sai là lỗi, không phải lưu ý. */
// Ảnh bìa (coverFrame, mặc định 66) phải nằm trong hook, sau khi tiêu đề gõ xong (32 ký tự/s) và trước chuyển cảnh ra.
// Chọn frame mặt nhìn máy, mắt không bị tiêu đề che – QA xem ảnh bìa.
function coverCheck(p, errors) {
  const hook = p.shots[0];
  if (!hook) return;
  const FR = { cut: 0, soft: 3, blur: 8, dip: 12, slider: 36 };
  const next = p.shots[1];
  const outT = !next ? 0 : FR[next.transition ?? (FACE_PARTS.has(next.part) && FACE_PARTS.has(hook.part) ? "cut" : "soft")];
  const cover = p.coverFrame ?? 66;
  const typed = Math.ceil(((p.title ?? []).join("").length / 32) * 30) + 3;
  const end = Math.round(hook.duration * 30) - outT - 1;
  if (end - typed < 15) errors.push(`hook ${hook.duration}s: tiêu đề gõ xong ở frame ${typed} nhưng chuyển cảnh ra ở ${end + 1} – cần đọc trọn ≥ 0.5 s, kéo dài hook`);
  if (cover < typed || cover > end) errors.push(`coverFrame ${cover} phải trong ${typed}–${end} (tiêu đề đã gõ xong, còn trong hook)`);
}

function transitionChecks(p, errors) {
  p.shots.forEach((s, i) => {
    if (i === 0 || !s.transition) return;
    const prev = p.shots[i - 1], label = `cảnh ${i + 1} (${path.basename(s.file, ".mp4")})`;
    const face = FACE_PARTS.has(s.part) && FACE_PARTS.has(prev.part);
    if (face && (s.transition === "soft" || s.transition === "blur")) errors.push(`${label}: mặt → mặt không hoà (${s.transition}) – hiện 2 đôi mắt; để trống (tự cut)`);
    if (s.transition === "dip") errors.push(`${label}: không dùng dip – lắng qua nền kem trông như chớp sáng`);
    if (s.transition === "slider" && !(s.part === "so_sanh" && prev.part === "so_sanh")) errors.push(`${label}: slider chỉ dùng giữa 2 cảnh so sánh trước → sau`);
  });
  // Phụ đề phải gõ xong + đọc trọn ≥ 1 s trong phần cảnh không bị chuyển cảnh che (khớp Caption trong Review.tsx)
  const FRAMES = { cut: 0, soft: 3, blur: 8, dip: 12, slider: 36 }; // khớp TRANSITION_FRAMES trong remotion/src/timeline.ts
  const kind = (i) => i === 0 ? "cut" : p.shots[i].transition ?? (FACE_PARTS.has(p.shots[i].part) && FACE_PARTS.has(p.shots[i - 1].part) ? "cut" : "soft");
  // vị trí cảnh như timeline() trong remotion/src/timeline.ts
  const slots = [];
  p.shots.forEach((s, i) => {
    const inT = FRAMES[kind(i)] ?? 0, from = i === 0 ? 0 : Math.max(0, slots[i - 1].from + slots[i - 1].len - inT);
    if (i > 0) slots[i - 1].outT = inT;
    slots.push({ from, len: Math.round(s.duration * 30), inT, outT: 0 });
  });
  if (slots.length) slots[slots.length - 1].outT = 15; // EndFade
  p.shots.forEach((s, i) => {
    if (!s.caption || i === 0) return;
    const k = s.captionShots ?? 1;
    if (k > 1) {
      for (let j = i + 1; j < i + k; j++) {
        if (!p.shots[j]) { errors.push(`cảnh ${i + 1}: captionShots ${k} vượt quá số cảnh`); return; }
        if (p.shots[j].caption) errors.push(`cảnh ${j + 1}: nằm trong phụ đề kéo dài của cảnh ${i + 1} – bỏ caption riêng`);
        if (kind(j) === "slider" || FACE_PARTS.has(p.shots[j].part) !== FACE_PARTS.has(s.part)) errors.push(`cảnh ${i + 1}: captionShots chỉ kéo qua cảnh cùng loại (đồ vật → đồ vật), không qua slider`);
      }
    }
    const a = slots[i], b = slots[Math.min(slots.length - 1, i + k - 1)];
    const capStart = kind(i) === "slider" ? 9 : a.inT + 2; // khớp capStart trong Review.tsx
    const win = b.from + b.len - b.outT - (a.from + capStart);
    const visible = win / 30;
    const chars = Array.from(s.caption).length;
    const speak = k > 1 ? visible - 0.4 : s.duration - 0.4 - (capStart + a.outT) / 30;
    const typing = chars / Math.max(24, chars / Math.min(0.9, Math.max(0.5, speak * 0.35))); // khớp Caption trong Review.tsx
    const words = s.caption.trim().split(/\s+/).length, maxWords = visible >= 3 ? 12 : 8;
    if (words > maxWords) errors.push(`cảnh ${i + 1}: phụ đề "${s.caption}" ${words} chữ, hiện ${visible.toFixed(1)}s chỉ cho ≤ ${maxWords} chữ – rút câu`);
    if (visible < typing + 1.1) errors.push(`cảnh ${i + 1} (${path.basename(s.file, ".mp4")}): phụ đề "${s.caption}" chỉ hiện ${visible.toFixed(1)}s, cần ${(typing + 1.1).toFixed(1)}s (gõ + đọc trọn câu ≥ 1 s) – kéo dài cảnh, rút câu, kéo qua cảnh kế (captionShots) hoặc bỏ phụ đề`);
  });
  p.shots.forEach((s, i) => {
    if (s.sliderStop !== undefined && (s.sliderStop < 0.3 || s.sliderStop > 0.7)) errors.push(`cảnh ${i + 1}: sliderStop 0.3–0.7`);
    if (s.label && s.part !== "so_sanh") errors.push(`cảnh ${i + 1}: label chỉ dùng ở cảnh so sánh`);
    if (s.transition === "slider" && i > 0) {
      // người xem tự so: TRƯỚC đứng riêng ≥ 1 s trước khi vạch chạy, SAU đứng riêng ≥ 1 s sau khi vạch quét xong (slider 36 frame)
      if (p.shots[i - 1].duration * 30 - 36 < 30) errors.push(`cảnh ${i}: TRƯỚC chỉ đứng riêng ${((p.shots[i - 1].duration * 30 - 36) / 30).toFixed(2)}s trước slider – cần ≥ 1 s (duration ≥ 2.2)`);
      if (s.duration * 30 - 36 < 30) errors.push(`cảnh ${i + 1}: SAU chỉ đứng riêng ${((s.duration * 30 - 36) / 30).toFixed(2)}s sau slider – cần ≥ 1 s (duration ≥ 2.2)`);
    }
    if (s.sideLabels && (s.part !== "so_sanh" || s.sideLabels.length !== 2)) errors.push(`cảnh ${i + 1}: sideLabels = [trái, phải], chỉ ở cảnh so sánh nửa chưa/nửa rồi`);
  });
}

/** cuts.txt: [{file, start, len, out}] */
function readCuts(f) {
  return readFileSync(f, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [file, start, len, out] = l.split(/\s+/); return { file, start: +start, len: +len, out }; });
}

/** Kiểm như 1 editor: đủ source, không trùng cảnh, nhịp đều. */
function editorChecks(propsFile, p, errors, warnings) {
  const dir = path.dirname(propsFile);
  const cutsFile = path.join(dir, "cuts.txt");
  if (!existsSync(cutsFile)) return errors.push("thiếu cuts.txt");
  const cuts = readCuts(cutsFile);
  const byOut = Object.fromEntries(cuts.map((c) => [c.out, c]));
  const name = (f) => path.basename(f ?? "", ".mp4");
  const used = new Set();
  p.shots.forEach((s, i) => {
    const label = `cảnh ${i + 1} (${name(s.file)})`;
    const outs = s.compare ? [name(s.compare.before), name(s.compare.after)] : [name(s.file)];
    for (const o of outs) {
      used.add(o);
      if (!byOut[o]) errors.push(`${label}: "${o}" không có trong cuts.txt`);
    }
    const c = byOut[name(s.file)];
    const rate = s.rate ?? 1;
    if (rate < 1 || rate > 2) errors.push(`${label}: rate ${rate} – chỉ tua 1–2x (tay > 2x sẽ giật)`);
    if (!s.compare && c && s.duration * rate > c.len + 0.05) errors.push(`${label}: cần ${(s.duration * rate).toFixed(2)}s source (duration × rate) nhưng cuts.txt chỉ cắt ${c.len}s`);
    if (s.transition && !["cut", "soft", "blur", "dip", "slider"].includes(s.transition)) errors.push(`${label}: transition phải là cut | soft | blur | dip | slider`);
    if (s.compare && s.part === "so_sanh") warnings.push(`${label}: đang chia đôi màn hình – kiểm source.txt xem có so sánh quay sẵn không (ưu tiên hơn)`);
    const maxLen = s.part === "thoa" || s.part === "so_sanh" ? 5 : 3.6;
    if (i > 0 && (s.duration < 1.2 || s.duration > maxLen)) warnings.push(`${label}: dài ${s.duration}s – cảnh đồ vật 1.2 s tới hết động tác, thoa/so sánh ≤ 5s`);
  });
  for (const c of cuts) if (!used.has(c.out)) warnings.push(`cuts.txt: "${c.out}" cắt ra nhưng không cảnh nào dùng`);
  // trùng đoạn: 2 cảnh lấy chung khoảng thời gian của 1 clip
  const ranges = cuts.filter((c) => used.has(c.out)).sort((a, b) => a.file.localeCompare(b.file) || a.start - b.start);
  for (let i = 1; i < ranges.length; i++) {
    const a = ranges[i - 1], b = ranges[i];
    if (a.file === b.file && b.start < a.start + a.len - 0.05)
      errors.push(`"${a.out}" và "${b.out}" lấy chung đoạn ${b.start}–${(a.start + a.len).toFixed(1)}s của ${a.file} – trùng cảnh`);
  }
  // 2 cảnh liền nhau cùng clip, sát nhau → người xem thấy lặp
  const shotsSeq = p.shots.filter((s) => !s.compare && byOut[name(s.file)]);
  const seq = shotsSeq.map((s) => byOut[name(s.file)]);
  for (let i = 1; i < seq.length; i++) {
    const a = seq[i - 1], b = seq[i];
    if (shotsSeq[i].transition === "slider") continue; // trước → sau cùng góc, cố ý nhảy thời gian
    // Lược thời gian giữa 2 hành động khác nhau của cùng take (đồ vật/tay): hoà blur 8 frame = "thời gian trôi", không bỏ hành động
    if (shotsSeq[i].transition === "blur" && a.file === b.file && b.start > a.start + a.len && !FACE_PARTS.has(shotsSeq[i].part)) continue;
    // cùng clip liền nhau: chỉ được nối tiếp đúng khung (liền mạch); nhảy thời gian trong cùng góc máy = jump cut, giật
    if (a.file === b.file && Math.abs(b.start - (a.start + a.len)) > 0.1)
      errors.push(`"${a.out}" → "${b.out}" cùng ${a.file} nhưng nhảy ${a.start + a.len}s → ${b.start}s – jump cut. Nối liền đúng khung, tua nhanh cả đoạn, chen cảnh clip khác, hoặc (2 hành động khác nhau của cảnh đồ vật/tay) transition "blur" để lược thời gian`);
  }
  const total = p.shots.reduce((t, s) => t + s.duration, 0);
  if (total < 35 || total > 60) warnings.push(`tổng ${total.toFixed(1)}s, thường 35–60s – kiểm lại có thiếu hành động nào trong source.txt không`);
  // kiểm kê source: mọi file phải được xem và ghi lại
  const src = path.join(ROOT, "work", path.basename(dir), "source");
  const invFile = path.join(dir, "source.txt");
  if (!existsSync(src)) return;
  const files = readdirSync(src).filter((f) => !f.startsWith(".") && f !== "note.txt");
  if (!existsSync(invFile)) return errors.push(`thiếu products/${path.basename(dir)}/source.txt – kiểm kê đủ ${files.length} file source trước khi chọn cảnh`);
  const inv = Object.fromEntries(readFileSync(invFile, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [f, part, pick] = l.split(/\s+/); return [f, { part, pick }]; }));
  for (const f of files) if (!inv[f]) errors.push(`source.txt chưa ghi ${f} – xem hết mọi file source`);
  // Bước chưa trọn trong source (vd lấy túi refill ra nhưng không quay cảnh khui) phải ghi ra để báo người dùng quay bổ sung
  if (!/^#\s*THIẾU:/m.test(readFileSync(invFile, "utf8"))) errors.push(`source.txt thiếu dòng "# THIẾU: …" – liệt kê bước source chưa trọn (món lấy ra mà chưa mở, chưa thấy bên trong, chưa thoa vùng nào…) để báo người dùng quay bổ sung; đủ hết thì ghi "# THIẾU: không"`);
  const cutFiles = new Set(cuts.map((c) => c.file));
  for (const [f, v] of Object.entries(inv)) {
    if (!["chọn", "dự", "bỏ"].includes(v.pick)) errors.push(`source.txt ${f}: cột 3 phải là chọn | dự phòng | bỏ`);
    if (v.pick === "chọn" && !cutFiles.has(f)) errors.push(`source.txt ghi "chọn" ${f} nhưng cuts.txt không dùng`);
    if (v.pick !== "chọn" && cutFiles.has(f)) errors.push(`cuts.txt dùng ${f} nhưng source.txt không ghi "chọn"`);
  }
}

function report(label, r) {
  const head = `${label} → ${r.t ? `${r.t.name} (${r.t.slug}, ${r.t.mode === "edit" ? "dựng source" : "Flow"})` : "KHÔNG CÓ TEMPLATE"}`;
  console.log(r.errors.length ? `✗ ${head}` : `✓ ${head}`);
  for (const e of r.errors) console.log(`   lỗi: ${e}`);
  for (const w of r.warnings) console.log(`   lưu ý: ${w}`);
}

const [arg, file] = process.argv.slice(2);
if (!arg) { console.log("Dùng: node scripts/check.mjs <mã> [props.json] | --all | --templates"); process.exit(1); }
if (arg === "--templates") {
  for (const t of libraryTemplates().sort((a, b) => a.mode.localeCompare(b.mode) || a.name.localeCompare(b.name)))
    console.log(`${t.mode === "edit" ? "dựng source" : "Flow       "}  ${t.slug.padEnd(32)} ${t.mode === "edit" ? t.useFor : "(không dùng để dựng source)"}`);
  process.exit(0);
}
if (arg === "--all") {
  let bad = 0;
  for (const slug of readdirSync(PROD, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    for (const f of readdirSync(path.join(PROD, slug)).filter((f) => /^props.*\.json$/.test(f))) {
      const r = check(path.join(PROD, slug, f));
      report(`${slug}/${f}`, r);
      if (r.errors.length) bad++;
    }
  }
  process.exit(bad ? 1 : 0);
}
const propsFile = file ? path.resolve(file) : path.join(PROD, arg, "props.json");
const r = check(propsFile);
report(arg, r);
process.exit(r.errors.length ? 1 : 0);
