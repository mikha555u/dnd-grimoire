import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://dnd-chart-app.website.yandexcloud.net/data/';
const OUT_DIR = 'E:/ANTIGRAVITY/dnd-grimoire/data-raw';

const bundle = fs.readFileSync(path.join(OUT_DIR, 'donor-bundle.js'), 'utf8');
const idxDndData = bundle.indexOf('fileFor');
console.log('--- DndData.fileFor snippet ---');
console.log(bundle.slice(Math.max(0, idxDndData - 300), idxDndData + 500));

const topFiles = [
  'catalog/sources.json',
  'conditions_enrichment.json',
  'damage_types.json',
  'eldritch_invocations.json',
  'feats_engine.json',
  'features_catalog.json',
  'infusions.json',
  'maneuvers.json',
  'normalized/ui_index.json',
  'normalized/spell_index.json',
  'normalized/conditions.json',
  'normalized/effects.json',
  'normalized/pools.json',
  'normalized/languages.json',
  'normalized/magic_items.json',
  'normalized/inventory/armor.json',
  'normalized/inventory/equipment.json',
  'normalized/inventory/tools.json',
  'normalized/inventory/weapons.json'
];

async function download(relPath) {
  const url = BASE + relPath;
  const dest = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) {
    console.log(`MISS [${res.status}]: ${relPath}`);
    return null;
  }
  const text = await res.text();
  fs.writeFileSync(dest, text, 'utf8');
  console.log(`OK   [${(text.length / 1024).toFixed(1)} KB]: ${relPath}`);
  return JSON.parse(text);
}

const uiIndex = await download('normalized/ui_index.json');
for (const f of topFiles) {
  if (f !== 'normalized/ui_index.json') await download(f);
}

if (uiIndex) {
  console.log('\n--- ui_index.json keys ---', Object.keys(uiIndex));
  for (const [k, v] of Object.entries(uiIndex)) {
    console.log(`  ${k}:`, Array.isArray(v) ? `Array(${v.length}) sample=${JSON.stringify(v[0]).slice(0, 140)}` : typeof v);
  }
}
