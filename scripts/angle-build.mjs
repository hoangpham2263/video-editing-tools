// Template "angle-turn-try-on": node scripts/angle-build.mjs <mã>
// In: products/<mã>/angle.json + work/<mã>/source/{<clip>.mp4, product.jpg}
// angle.json "clean": {clip: keepHeight | [keepHeight, anchorX]} = source rows to keep (720x1280); the generator marks sit below, so they are cropped
// off and the frame scaled back (centred). No delogo patch: it shows on fabric and wood.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, existsSync, copyFileSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const code = process.argv[2];
if (!code) throw new Error('usage: node scripts/angle-build.mjs <mã>');
const props = path.join(root, 'products', code, 'angle.json');
const p = JSON.parse(readFileSync(props, 'utf8'));
const pub = path.join(root, 'remotion/public/clips', code);
const src = path.join(root, 'work', code, 'source');
mkdirSync(pub, {recursive: true});
for (const clip of new Set(p.shots.map((s) => s.clip))) {
  const from = path.join(src, `${clip}.mp4`);
  if (!existsSync(from)) throw new Error(`missing ${from}`);
  const [h, ax = 0.5] = [p.clean?.[clip] ?? []].flat(); // number, or [keepHeight, anchorX 0..1]
  const w = h ? Math.round((h * 9) / 32) * 2 : 0;
  const vf = h ? `crop=${w}:${h}:(iw-${w})*${ax}:0,scale=720:1280:flags=lanczos,setsar=1` : '';
  if (!vf) console.warn(`no "clean" height for ${clip}: check the corners for generator marks`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', from, '-an', ...(vf ? ['-vf', vf] : []), '-c:v', 'libx264', '-crf', '16', '-g', '12', '-pix_fmt', 'yuv420p', path.join(pub, `${clip}.mp4`)], {stdio: 'inherit'});
}
copyFileSync(path.join(src, 'product.jpg'), path.join(pub, 'product.jpg'));
const seconds = (p.shots.reduce((s, x) => s + x.beats, 0) + p.end.beats) * (60 / p.bpm);
const out = path.join(root, 'work', code, 'out');
mkdirSync(out, {recursive: true});
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, {cwd, stdio: 'inherit'});
const raw = path.join(out, 'beat_raw.wav');
run(process.env.MUSIC_PYTHON || 'python3', ['scripts/extras/make_music_trend.py', String(seconds), raw, String(p.bpm)]);
run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-t', String(seconds), '-af', `loudnorm=I=-16:TP=-1.5,afade=t=out:st=${seconds - 0.8}:d=0.8`, '-ar', '44100', path.join(pub, p.music)]);
const mp4 = path.join(out, `${code}.mp4`);
run('npx', ['remotion', 'render', 'src/angle/index.ts', 'AngleTurn', mp4, `--props=${props}`, '--crf=18', '--log=error'], path.join(root, 'remotion'));
run('ffmpeg', ['-v', 'error', '-y', '-ss', '1.0', '-i', mp4, '-frames:v', '1', path.join(out, `${code}_cover.png`)]);
run('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', 'fps=2,scale=216:-2,tile=6x5', '-frames:v', '1', path.join(out, `${code}_qa.png`)]);
console.log(mp4);
