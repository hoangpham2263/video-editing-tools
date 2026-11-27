#!/usr/bin/env node
// Dựng video từ kịch bản (template mode "motion", composition Remotion "Motion") – không cần source quay.
//   node scripts/motion-build.mjs <mã>                    kiểm → giọng đọc → nhạc → render → ảnh bìa → ảnh QA
//   node scripts/motion-build.mjs <mã> --reuse-voice      dựng lại hình, giữ giọng đã đọc nếu lời không đổi
//   node scripts/motion-build.mjs <mã> --check            chỉ kiểm kịch bản theo template
//   node scripts/motion-build.mjs <mã> --attach <ideaId>  dựng xong gắn video vào ý tưởng ở Personal Socials (app ghi DB)
//   node scripts/motion-build.mjs --templates             liệt kê template motion
// Vào: products/<mã>/script.json  (template, handle, series, scenes[] – xem remotion/src/motion/types.ts)
// Ra:  work/<mã>/out/<mã>.mp4, <mã>_cover.png, <mã>_qa.png (khung đầu/giữa/cuối từng cảnh cho QA xem)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const TEMPLATES = path.join(ROOT, "templates", "motion");
const APP = process.env.HOANGPHAM_APP ?? path.join(os.homedir(), "Startup/hoangpham-local/project");
const FPS = 30;
const KINDS = ["hook", "repo", "grid", "terminal", "compare", "list", "cta"];
const NEED = { hook: ["kicker", "title"], repo: ["owner", "repo", "stars"], grid: ["kicker", "title", "items"], terminal: ["kicker", "title", "lines"], compare: ["kicker", "title", "before", "after"], list: ["kicker", "title", "items"], cta: ["kicker", "title", "items", "button"] };

const args = process.argv.slice(2);
const die = (m) => { console.error(`✕ ${m}`); process.exit(1); };
const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const templates = () => readdirSync(TEMPLATES).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(TEMPLATES, f), "utf8")));

if (args[0] === "--templates") {
  for (const t of templates()) console.log(`${t.slug}  (${t.name})\n  ${t.useFor}\n`);
  process.exit(0);
}
const SLUG = args[0];
if (!SLUG || SLUG.startsWith("--")) die("Dùng: node scripts/motion-build.mjs <mã> [--check] [--attach <ideaId>]");
const P = path.join(ROOT, "products", SLUG);
const W = path.join(ROOT, "work", SLUG, "out");
const scriptFile = path.join(P, "script.json");
if (!existsSync(scriptFile)) die(`Thiếu ${scriptFile}`);
const script = JSON.parse(readFileSync(scriptFile, "utf8"));
const tpl = templates().find((t) => t.slug === script.template);
if (!tpl) die(`script.json: template "${script.template}" không có trong templates/motion (xem --templates)`);

/** Kiểm kịch bản theo template: lỗi = dừng, lưu ý = in ra. */
function check() {
  const errors = [];
  const warns = [];
  const s = script.scenes ?? [];
  const [minN, maxN] = tpl.scenes;
  if (s.length < minN || s.length > maxN) errors.push(`cần ${minN}–${maxN} cảnh, đang có ${s.length}`);
  if (s[0]?.kind !== "hook") errors.push("cảnh đầu phải là hook");
  if (s.at(-1)?.kind !== "cta") errors.push("cảnh cuối phải là cta");
  for (const part of tpl.parts) {
    const kinds = part.kind.split("|");
    const n = s.filter((x) => kinds.includes(x.kind)).length;
    if (n < part.count[0] || n > part.count[1]) errors.push(`phần ${part.kind}: cần ${part.count[0]}–${part.count[1]} cảnh, đang có ${n}`);
  }
  s.forEach((x, i) => {
    const at = `cảnh ${i + 1} (${x.kind})`;
    if (!KINDS.includes(x.kind)) return errors.push(`${at}: kind không hợp lệ`);
    if (!x.label) errors.push(`${at}: thiếu label`);
    if (!x.spoken?.trim()) errors.push(`${at}: thiếu spoken`);
    for (const k of NEED[x.kind]) if (x[k] === undefined || x[k] === "" || (Array.isArray(x[k]) && !x[k].length)) errors.push(`${at}: thiếu ${k}`);
    const n = words(x.spoken ?? "").length;
    const limit = x.kind === "hook" ? 14 : 32;
    if (n > limit) errors.push(`${at}: spoken ${n} từ (tối đa ${limit})`);
    if (/\d/.test(x.spoken ?? "")) errors.push(`${at}: spoken có chữ số – viết số bằng chữ cho giọng đọc`);
    if ((x.accent ?? []).length > 3) errors.push(`${at}: accent tối đa 3 từ`);
    const shown = words(x.display ?? x.spoken ?? "").map((w) => w.toLowerCase().replace(/[,.!?;:—]+$/, ""));
    for (const a of x.accent ?? []) if (!shown.includes(a.toLowerCase())) warns.push(`${at}: accent "${a}" không có trong phụ đề`);
    if (x.highlight && !String(x.title ?? "").includes(x.highlight)) warns.push(`${at}: highlight "${x.highlight}" không nằm trong title`);
  });
  return { errors, warns };
}

/** Số sao lấy lại từ GitHub hôm dựng (luật: không dùng số cũ). */
function refreshStars() {
  for (const s of script.scenes.filter((x) => x.kind === "repo")) {
    try {
      const n = Number(execFileSync("gh", ["api", `repos/${s.owner}/${s.repo}`, "--jq", ".stargazers_count"], { encoding: "utf8" }).trim());
      if (Number.isFinite(n) && n > 0) {
        if (n !== s.stars) console.log(`  số sao ${s.owner}/${s.repo}: ${s.stars} → ${n}`);
        s.stars = n;
      }
    } catch {
      console.warn(`  ! không lấy được số sao ${s.owner}/${s.repo}, giữ ${s.stars}`);
    }
  }
}

/** Phụ đề hiện `display` nhưng giọng đọc `spoken`: rải từ display theo độ dài chữ trên khoảng giọng thật. */
function displayWords(scene, spokenWords) {
  const display = scene.display?.trim();
  if (!display || display === scene.spoken.trim()) {
    // Giọng trả từ không dấu câu: lấy lại chữ (có dấu câu) từ spoken khi số từ khớp 1–1.
    const tokens = words(scene.spoken);
    return tokens.length === spokenWords.length ? spokenWords.map((w, i) => ({ ...w, text: tokens[i] })) : spokenWords;
  }
  const d = words(display);
  const start = spokenWords[0].start;
  const end = spokenWords.at(-1).end;
  const total = d.reduce((n, w) => n + w.length + 1, 0);
  let at = start;
  return d.map((w) => {
    const len = ((w.length + 1) / total) * (end - start);
    const out = { text: w, start: +at.toFixed(3), end: +(at + len).toFixed(3) };
    at += len;
    return out;
  });
}

const probe = (f, entries) => execFileSync("ffprobe", ["-v", "error", "-show_entries", entries, "-of", "default=nw=1:nk=1", f], { encoding: "utf8" }).trim();

const { errors, warns } = check();
warns.forEach((w) => console.warn(`  ! ${w}`));
if (errors.length) die(`Kịch bản chưa đạt template ${tpl.slug}:\n  - ${errors.join("\n  - ")}`);
console.log(`✓ Kịch bản đạt template ${tpl.slug} (${script.scenes.length} cảnh)`);
if (args.includes("--check")) process.exit(0);

const PUB = path.join(ROOT, "remotion", "public", "motion", SLUG);
mkdirSync(PUB, { recursive: true });
mkdirSync(W, { recursive: true });
writeFileSync(path.join(ROOT, "remotion", "public", "motion", ".gitignore"), "*\n");

console.log("1/5 Số liệu");
refreshStars();

console.log("2/5 Giọng đọc");
// Giọng: template.voice (+ script.voice ghi đè). byKind: tốc độ/cao độ riêng theo loại cảnh để có nhấn nhá (hook nhanh, cao; cta chậm, ấm).
const vi = args.indexOf("--voice");
// --voice "vieneu:Hải Đăng" | "vi-VN-HoaiMyNeural" (edge). engine "vieneu" = VieNeu-TTS trên máy (có ngữ điệu, ~/.venvs/vieneu).
const flagVoice = vi >= 0 ? args[vi + 1] : "";
let voice = { ...tpl.voice, ...(script.voice ?? {}), ...(flagVoice ? (flagVoice.startsWith("vieneu:") ? { engine: "vieneu", name: flagVoice.slice(7) } : { engine: "edge", name: flagVoice }) : {}) };
const vieneuPy = path.join(os.homedir(), ".venvs/vieneu/bin/python");
if (voice.engine === "vieneu" && !existsSync(vieneuPy)) {
  // Chưa cài VieNeu: dùng giọng Edge dự phòng của template (cài: python3 -m venv ~/.venvs/vieneu && ~/.venvs/vieneu/bin/pip install vieneu).
  console.log("  chưa cài VieNeu → dùng giọng Edge dự phòng");
  voice = { ...voice, engine: "edge", ...(voice.edgeFallback ?? { name: "vi-VN-NamMinhNeural", rate: "+8%" }) };
}
voice.rate ??= voice.edgeFallback?.rate ?? "+8%";
const lines = script.scenes.map((s, i) => {
  const k = voice.byKind?.[s.kind] ?? {};
  return { id: `s${String(i + 1).padStart(2, "0")}`, text: s.spoken, engine: voice.engine ?? "edge", voice: voice.name, rate: s.rate ?? k.rate ?? voice.rate, pitch: s.pitch ?? k.pitch ?? voice.pitch ?? "+0Hz" };
});
const linesFile = path.join(W, "lines.json");
writeFileSync(linesFile, JSON.stringify(lines));
// --reuse-voice: giữ giọng đã đọc (chỉ khi spoken không đổi) – để dựng lại nhanh sau khi sửa hình.
const voiceCache = path.join(PUB, "lines.json");
const sameLines = existsSync(voiceCache) && readFileSync(voiceCache, "utf8") === JSON.stringify(lines) && lines.every((l) => existsSync(path.join(PUB, `${l.id}.mp3`)));
if (args.includes("--reuse-voice") && sameLines) console.log("  giữ giọng đã đọc");
else {
  const tts = voice.engine === "vieneu"
    ? spawnSync(vieneuPy, [path.join(ROOT, "scripts/extras/tts_vieneu.py"), linesFile, PUB, voice.name, String(voice.temperature ?? 0.5)], { stdio: "inherit" })
    : spawnSync("python3", [path.join(ROOT, "scripts/extras/tts.py"), linesFile, PUB, voice.name, voice.rate], { stdio: "inherit" });
  if (tts.status !== 0) die("Giọng đọc lỗi");
  writeFileSync(voiceCache, JSON.stringify(lines));
}
const props = { ...script, accent: script.accent ?? tpl.accent };
props.scenes = script.scenes.map((s, i) => {
  const id = lines[i].id;
  const spokenWords = JSON.parse(readFileSync(path.join(PUB, `${id}.words.json`), "utf8"));
  const audioSec = Number(probe(path.join(PUB, `${id}.mp3`), "format=duration"));
  // File mp3 có ~0,8 s lặng ở cuối: tính theo từ cuối cùng được đọc, không theo độ dài file.
  const spokenEnd = Math.min(audioSec, spokenWords.at(-1).end);
  const tail = s.kind === "cta" ? 1.4 : 0.35;
  return { ...s, audio: `motion/${SLUG}/${id}.mp3`, words: displayWords(s, spokenWords), duration: +(Math.max(2.6, spokenEnd + tail)).toFixed(2) };
});
const total = props.scenes.reduce((n, s) => n + s.duration, 0);
const [minS, maxS] = tpl.seconds;
console.log(`  tổng ${total.toFixed(1)} s`);
if (total < minS || total > maxS) console.warn(`  ! tổng ${total.toFixed(1)} s ngoài ${minS}–${maxS} s của template`);

console.log("3/5 Nhạc nền");
const music = path.join(PUB, "music.wav");
const m = spawnSync("python3", [path.join(ROOT, "scripts/extras/make_music_trend.py"), String(Math.ceil(total) + 1), music, "112", "5"], { stdio: "ignore" });
if (m.status === 0) props.music = `motion/${SLUG}/music.wav`;
else console.warn("  ! không tạo được nhạc nền, dựng không nhạc");

const propsFile = path.join(W, "props.json");
writeFileSync(propsFile, JSON.stringify(props, null, 2));
const out = path.join(W, `${SLUG}.mp4`);
const cover = path.join(W, `${SLUG}_cover.png`);
const remotion = path.join(ROOT, "remotion");
if (!existsSync(path.join(remotion, "node_modules"))) execFileSync("npm", ["install", "--silent"], { cwd: remotion, stdio: "inherit" });

console.log("4/5 Render");
const r = spawnSync("npx", ["remotion", "render", "src/motion/index.ts", "Motion", out, `--props=${propsFile}`, "--codec=h264", "--crf=18", "--concurrency=4", "--log=error"], { cwd: remotion, stdio: "inherit" });
if (r.status !== 0) die("Render lỗi");
spawnSync("npx", ["remotion", "still", "src/motion/index.ts", "Motion", cover, `--props=${propsFile}`, `--frame=${Math.round(Math.min(props.scenes[0].duration - 0.3, 2.2) * FPS)}`, "--log=error"], { cwd: remotion, stdio: "inherit" });

console.log("5/5 Kiểm thành phẩm");
const [w, h] = probe(out, "stream=width,height").split("\n").map(Number);
const dur = Number(probe(out, "format=duration"));
const streams = probe(out, "stream=codec_type");
const problems = [];
if (w !== 1080 || h !== 1920) problems.push(`khung ${w}x${h}, cần 1080x1920`);
if (!streams.includes("audio")) problems.push("không có tiếng");
if (Math.abs(dur - total) > 0.5) problems.push(`dài ${dur.toFixed(1)} s, kịch bản ${total.toFixed(1)} s`);
// Ảnh QA: mỗi cảnh 3 khung (vừa vào, giữa, sắp hết) – QA xem chữ tràn, che, sai số.
const tiles = path.join(W, "qa");
mkdirSync(tiles, { recursive: true });
let at = 0;
const shots = [];
props.scenes.forEach((s, i) => {
  for (const [k, f] of [["a", 0.45], ["b", s.duration / 2], ["c", s.duration - 0.35]]) {
    const file = path.join(tiles, `${String(i + 1).padStart(2, "0")}${k}.png`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(at + f), "-i", out, "-frames:v", "1", "-vf", "scale=360:-2", file]);
    shots.push(file);
  }
  at += s.duration;
});
const qa = path.join(W, `${SLUG}_qa.png`);
execFileSync("ffmpeg", ["-v", "error", "-y", "-pattern_type", "glob", "-i", path.join(tiles, "*.png"), "-vf", `tile=6x${Math.ceil(shots.length / 6)}:padding=6:color=white`, "-frames:v", "1", qa]);
if (problems.length) die(`Thành phẩm chưa đạt:\n  - ${problems.join("\n  - ")}`);
console.log(`✓ Xong: ${out}\n  ảnh bìa ${cover}\n  ảnh QA  ${qa}`);

const ai = args.indexOf("--attach");
if (ai >= 0) {
  const id = args[ai + 1];
  if (!id) die("--attach cần id ý tưởng (pnpm motion ideas trong app)");
  const a = spawnSync("pnpm", ["--silent", "motion", "attach", id, out, "--script", propsFile], { cwd: APP, stdio: "inherit" });
  if (a.status !== 0) die("Gắn video vào Personal Socials lỗi");
}
