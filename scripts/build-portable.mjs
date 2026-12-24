import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:/ANTIGRAVITY/dnd-grimoire';
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'dist-standalone');
fs.mkdirSync(OUT_DIR, { recursive: true });

const assetsDir = path.join(DIST, 'assets');
const assetFiles = fs.readdirSync(assetsDir);
const cssFile = assetFiles.find((f) => f.endsWith('.css'));
const jsFile = assetFiles.find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  throw new Error('Run npm run build before build-portable.mjs');
}

const css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
const js = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
const compendium = fs.readFileSync(path.join(ROOT, 'public/data/compendium.json'), 'utf8');
const spells = fs.readFileSync(path.join(ROOT, 'public/data/spells-full.json'), 'utf8');
const monstersPath = path.join(ROOT, 'public/data/monsters.json');
const monsters = fs.existsSync(monstersPath) ? fs.readFileSync(monstersPath, 'utf8') : '[]';

// Wrap base64 at 120 chars/line inside <script type="text/plain"> so IDE editors (Monaco/VS Code)
// never choke or freeze trying to syntax-highlight multi-megabyte single-line JS/JSON!
function toWrappedBase64(utf8Str) {
  const b64 = Buffer.from(utf8Str, 'utf8').toString('base64');
  return b64.match(/.{1,120}/g)?.join('\n') || '';
}

const cssB64 = toWrappedBase64(css);
const compendiumB64 = toWrappedBase64(compendium);
const spellsB64 = toWrappedBase64(spells);
const monstersB64 = toWrappedBase64(monsters);
const jsB64 = toWrappedBase64(js);

const html = `<!DOCTYPE html>
<html lang="ru" data-theme="light">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>Гримуар — Лист персонажа D&D 5e и Стол Мастера (Автономная версия)</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Onest:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="text/plain" id="g-css">
${cssB64}
    </script>
    <script type="text/plain" id="g-comp">
${compendiumB64}
    </script>
    <script type="text/plain" id="g-spells">
${spellsB64}
    </script>
    <script type="text/plain" id="g-monsters">
${monstersB64}
    </script>
    <script type="text/plain" id="g-js">
${jsB64}
    </script>
    <script>
      (function () {
        function decodeUtf8(id) {
          var raw = (document.getElementById(id).textContent || '').replace(/\\s+/g, '');
          var bin = atob(raw);
          var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          return new TextDecoder('utf-8').decode(bytes);
        }
        var st = document.createElement('style');
        st.textContent = decodeUtf8('g-css');
        document.head.appendChild(st);
        window.__GRIMOIRE_COMPENDIUM__ = JSON.parse(decodeUtf8('g-comp'));
        window.__GRIMOIRE_SPELLS__ = JSON.parse(decodeUtf8('g-spells'));
        window.__GRIMOIRE_MONSTERS__ = JSON.parse(decodeUtf8('g-monsters'));
        var blob = new Blob([decodeUtf8('g-js')], { type: 'text/javascript' });
        var mod = document.createElement('script');
        mod.type = 'module';
        mod.src = URL.createObjectURL(blob);
        document.body.appendChild(mod);
      })();
    </script>
  </body>
</html>`;

const outFile = path.join(OUT_DIR, 'grimoire-portable.html');
fs.writeFileSync(outFile, html, 'utf8');
const sizeMb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
console.log(`Built standalone portable HTML: ${outFile} (${sizeMb} MB)`);
