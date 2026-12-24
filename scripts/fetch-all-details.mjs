import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://dnd-chart-app.website.yandexcloud.net/data/normalized/';
const OUT_DIR = 'E:/ANTIGRAVITY/dnd-grimoire/data-raw/normalized';

const uiIndex = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'ui_index.json'), 'utf8'));
const spellIndexRaw = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'spell_index.json'), 'utf8'));
const spellsList = Array.isArray(spellIndexRaw) ? spellIndexRaw : (spellIndexRaw.spells || []);

const fileFor = (slug) => (slug === 'urchin' ? 'urchin-bg' : slug);

const tasks = [];
for (const c of uiIndex.classes) tasks.push(`classes/${c.slug}.json`);
for (const sc of uiIndex.subclasses) tasks.push(`subclasses/${sc.slug}.json`);
for (const r of uiIndex.races) tasks.push(`races/${r.slug}.json`);
for (const bg of uiIndex.backgrounds) tasks.push(`backgrounds/${fileFor(bg.slug)}.json`);
for (const sp of spellsList) {
  const s = sp.slug || sp.id || sp.file;
  if (s) tasks.push(`spells/${String(s).replace(/\.json$/, '')}.json`);
}

console.log(`Total detail files to fetch: ${tasks.length} (spells: ${spellsList.length})`);

let ok = 0;
let miss = 0;
const misses = [];

async function worker(queue) {
  while (queue.length > 0) {
    const rel = queue.shift();
    const dest = path.join(OUT_DIR, rel);
    if (fs.existsSync(dest)) {
      ok++;
      continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const url = BASE + rel.split('/').map(encodeURIComponent).join('/');
    try {
      const res = await fetch(url);
      if (!res.ok) {
        miss++;
        misses.push(`${res.status} ${rel}`);
        continue;
      }
      const txt = await res.text();
      fs.writeFileSync(dest, txt, 'utf8');
      ok++;
    } catch (err) {
      miss++;
      misses.push(`ERR ${rel}: ${err.message}`);
    }
  }
}

const queue = [...tasks];
await Promise.all(Array.from({ length: 16 }, () => worker(queue)));

console.log(`Done! OK=${ok}, MISS=${miss}`);
if (misses.length > 0) {
  console.log('Misses sample:', misses.slice(0, 15));
}
