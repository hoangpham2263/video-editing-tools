// The one clothing review template: node scripts/review-build.mjs <mã>
// templates/flow/clothing-review.json (cuts of the one clip) + products/<mã>/review.json (name, optional camera override) + work/<mã>/source/main.mp4
// Music: generated royalty-free beat on the cut grid (scripts/extras/make_music_trend.py).
// Visible marks: the still is cleaned before video (skill remove-watermark); the clip's fixed mark is undone here (unsparkle_video.py).
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const code = process.argv[2];
if (!code) throw new Error('usage: node scripts/review-build.mjs <mã>');
const json = (...f) => JSON.parse(readFileSync(path.join(root, ...f), 'utf8'));
const tpl = json('templates/flow/clothing-review.json');
const item = json('products', code, 'review.json');
const src = path.join(root, 'work', code, 'source');
const pub = path.join(root, 'remotion/public/clips', code);
const out = path.join(root, 'work', code, 'out');
mkdirSync(pub, {recursive: true});
mkdirSync(out, {recursive: true});
const from = path.join(src, 'main.mp4');
if (!existsSync(from)) throw new Error(`missing ${from}`);
const length = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', from]).toString().trim());
const total = tpl.beats * (60 / tpl.bpm);
if (total > length + 0.05) throw new Error(`video (${total}s) runs past the clip (${length}s)`);
// undo the fixed visible mark the video model stamps (never crop or patch it), then real speed at the clip's own 24 fps
const unmarked = path.join(out, 'unmarked.mp4');
execFileSync('python3', ['scripts/unsparkle_video.py', from, unmarked, '--report', path.join(out, 'marks.json')], {cwd: root, stdio: 'inherit'});
if (!JSON.parse(readFileSync(path.join(out, 'marks.json'), 'utf8')).stars.length) console.warn('WARNING: no fixed mark found, check the corner image by eye');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', unmarked, '-vf', 'fps=24,scale=1080:1920:flags=lanczos,unsharp=5:5:0.4,setsar=1', '-an', '-c:v', 'libx264', '-crf', '15', '-g', '12', '-pix_fmt', 'yuv420p', path.join(pub, 'main.mp4')], {stdio: 'inherit'});
const seconds = total;
const raw = path.join(out, 'beat_raw.wav');
execFileSync(process.env.MUSIC_PYTHON || 'python3', ['scripts/extras/make_music_trend.py', String(seconds), raw, String(tpl.bpm)], {cwd: root, stdio: 'inherit'});
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-t', String(seconds), '-af', `loudnorm=I=-16:TP=-1.5,afade=t=out:st=${seconds - 0.8}:d=0.8`, '-ar', '44100', path.join(pub, 'beat.wav')]);
const props = path.join(out, 'props.json');
writeFileSync(props, JSON.stringify({code, bpm: tpl.bpm, name: item.name, music: 'beat.wav', beats: tpl.beats, nameBeats: tpl.nameBeats, camera: item.camera ?? tpl.camera}, null, 2));
const mp4 = path.join(out, `${code}.mp4`);
execFileSync('npx', ['remotion', 'render', 'src/clothing-review/index.ts', 'ClothingReview', mp4, `--props=${props}`, '--crf=18', '--log=error'], {cwd: path.join(root, 'remotion'), stdio: 'inherit'});
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '1.0', '-i', mp4, '-frames:v', '1', path.join(out, `${code}_cover.png`)]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', 'fps=2,scale=216:-2,tile=6x5', '-frames:v', '1', path.join(out, `${code}_qa.png`)]);
console.log(mp4);
// corner check: bottom right of the finished video with contrast raised, so a leftover mark shows
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', 'fps=1,crop=480:560:600:1360,eq=contrast=1.8,scale=240:-2,tile=5x3', '-frames:v', '1', path.join(out, `${code}_corner.png`)]);
