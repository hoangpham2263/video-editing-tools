// Print the exact prompts for one product, filled from templates/flow/clothing-review.json + products/<mã>/review.json.
// node scripts/review-prompt.mjs <mã> [image|video]   Never write these prompts by hand.
import {readFileSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [code, only] = process.argv.slice(2);
if (!code) throw new Error('usage: node scripts/review-prompt.mjs <mã> [image|video]');
const json = (...f) => JSON.parse(readFileSync(path.join(root, ...f), 'utf8'));
const tpl = json('templates/flow/clothing-review.json');
const item = json('products', code, 'review.json');
const vars = {...item, setting: tpl.settings[item.setting] ?? item.setting};
const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => {
  if (!vars[k]) throw new Error(`review.json misses "${k}"`);
  return vars[k];
});
const image = fill(tpl.image);
const video = fill([tpl.video.head, ...tpl.video.timeline.map((x) => `[${x.t}] ${x.action}`), tpl.video.lock].join(' '));
console.log(only === 'image' ? image : only === 'video' ? video : `IMAGE (${tpl.models.image})\n${image}\n\nVIDEO (${tpl.models.video})\n${video}`);
