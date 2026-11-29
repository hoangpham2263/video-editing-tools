// Move the newest Flow download from ~/Downloads into the product folder, so nothing is left behind there.
// node scripts/review-take.mjs <mã> still   -> work/<mã>/source/studio/still_raw.png (then: python3 scripts/unsparkle_video.py … start.png)
// node scripts/review-take.mjs <mã> clip    -> work/<mã>/source/main.mp4 (must be the 1080p download)
import {execFileSync} from 'node:child_process';
import {mkdirSync, readdirSync, renameSync, statSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [code, kind] = process.argv.slice(2);
if (!code || !['still', 'clip'].includes(kind)) throw new Error('usage: node scripts/review-take.mjs <mã> still|clip');
const dl = path.join(os.homedir(), 'Downloads');
const want = kind === 'clip' ? /\.mp4$/i : /\.png$/i;
const newest = readdirSync(dl).filter((f) => want.test(f)).map((f) => ({f, t: statSync(path.join(dl, f)).mtimeMs})).sort((a, b) => b.t - a.t)[0];
if (!newest || Date.now() - newest.t > 30 * 60_000) throw new Error(`no ${kind} downloaded in the last 30 minutes`);
const from = path.join(dl, newest.f);
const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', from]).toString().trim().split(',').map(Number);
if (kind === 'clip' && (w !== 1080 || h !== 1920)) throw new Error(`${newest.f} is ${w}x${h}: download the 1080p version`);
if (h <= w) throw new Error(`${newest.f} is not vertical (${w}x${h})`);
const to = path.join(root, 'work', code, 'source', kind === 'clip' ? 'main.mp4' : 'studio/still_raw.png');
mkdirSync(path.dirname(to), {recursive: true});
renameSync(from, to);
console.log(`${newest.f} -> ${path.relative(root, to)}`);
