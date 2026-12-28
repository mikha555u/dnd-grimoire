const { chromium } = require('playwright');

const TARGET_URL = 'http://localhost:5179/';
const THEMES = ['light', 'dark', 'bloodborne', 'bg3'];
const VIEWPORTS = [
  { name: 'desktop', width: 1600, height: 920 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'mobile-portrait', width: 390, height: 844 },
  { name: 'mobile-landscape', width: 844, height: 390 }
];

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }

  const errors = [];
  const log = (msg) => console.log(`[E2E] ${msg}`);

  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 920 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('CONSOLE ERROR:', msg.text());
        errors.push(`CONSOLE ERROR: ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      console.error('PAGE ERROR:', err.stack || err.message);
      errors.push(`PAGE ERROR: ${err.message}`);
    });

    const checkOverflow = async (label) => {
      const m = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth
      }));
      if (m.scrollW > m.innerW + 1) {
        errors.push(`OVERFLOW [${label}]: scrollWidth=${m.scrollW} > innerWidth=${m.innerW}`);
      }
    };

    // =========================================================================
    // 1. PWA Assets & Library View
    // =========================================================================
    log('1. Checking PWA assets & LibraryView...');
    await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Отряд и листы приключенцев' }).waitFor();

    for (const asset of [
      'manifest.webmanifest',
      'icons/icon.svg',
      'icons/icon-192.png',
      'icons/icon-512.png',
      'icons/apple-touch-icon.png',
      'sw.js'
    ]) {
      const res = await page.request.get(new URL(asset, TARGET_URL).toString());
      if (res.status() !== 200) errors.push(`PWA ASSET ${asset} -> HTTP ${res.status()}`);
    }

    // Load Demo Party
    await page.getByRole('button', { name: /Загрузить демо-отряд/i }).click();
    await page.getByText('Лира Вейл').waitFor();

    // 2-tap delete safety
    await page.locator('button[aria-label^="Удалить "]').first().click();
    if (!(await page.getByRole('button', { name: /Подтвердить удаление/i }).isVisible())) {
      errors.push('Library: 2-tap delete confirmation missing');
    }
    if ((await page.locator('article').count()) < 4) {
      errors.push('Library: hero deleted on single tap');
    }

    // =========================================================================
    // 2. Character Wizard (Walk all steps & verify no crash)
    // =========================================================================
    log('2. Checking CharacterWizardView...');
    await page.getByRole('button', { name: 'Конструктор', exact: true }).click();
    await page.waitForTimeout(200);
    await checkOverflow('wizard-step-0');
    // Click Next through wizard steps
    for (let s = 0; s < 5; s++) {
      const nextBtn = page.getByRole('button', { name: /Далее|Следующий/i }).first();
      if (await nextBtn.isVisible() && await nextBtn.isEnabled()) {
        await nextBtn.click();
        await page.waitForTimeout(150);
      }
    }

    // =========================================================================
    // 3. Character Sheet (Standard Mode + Modals + Combat Mode on Mobile)
    // =========================================================================
    log('3. Checking CharacterSheetView (Standard, Level-Up, Effects, PDF, Combat)...');
    await page.getByRole('button', { name: 'Лист игрока', exact: true }).click();
    await page.waitForTimeout(200);
    await checkOverflow('sheet-standard-1600');

    // Open Active Effects modal if present
    const effectsBtn = page.getByRole('button', { name: /Эффект|Бафф|Состоян/i }).first();
    if (await effectsBtn.isVisible()) {
      await effectsBtn.click();
      await page.waitForTimeout(150);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }

    // Open Level-Up modal
    const levelUpBtn = page.getByRole('button', { name: /Уровень \+|Повысить|Уровень/i }).first();
    if (await levelUpBtn.isVisible()) {
      await levelUpBtn.click();
      await page.waitForTimeout(150);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }

    // Open PDF Export modal
    const pdfBtn = page.getByRole('button', { name: /PDF|Печать/i }).first();
    if (await pdfBtn.isVisible()) {
      await pdfBtn.click();
      await page.waitForTimeout(200);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }

    // =========================================================================
    // 4. DM Table (ALL 5 tabs + ALL Modals/Drawers + Tablet 3/4 Cols)
    // =========================================================================
    log('4. Checking DmTableView (5 tabs, Notes, Bestiary, Boss, Scenes, Rewards, Screen, Session, Combat)...');
    await page.getByRole('button', { name: 'Стол Мастера', exact: true }).click();
    await page.getByRole('heading', { name: /Стол Мастера/i }).waitFor();

    // Switch all 5 synchronized party tabs
    for (const tabLabel of ['Сводка', 'Статы', 'Рюкзак', 'Умения', 'Бой и магия', 'Сводка']) {
      await page.getByRole('button', { name: tabLabel, exact: true }).click();
      await page.waitForTimeout(100);
      await checkOverflow(`dm-tab-${tabLabel}`);
    }

    // Switch grid columns (Auto / 2 / 3 / 4) on Tablet viewport 1024x768
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(150);
    for (const colLabel of ['3', '4', 'Авто']) {
      await page.getByRole('group', { name: 'Колонок в ряду' }).getByRole('button', { name: colLabel, exact: true }).click();
      await page.waitForTimeout(100);
      await checkOverflow(`dm-tablet-cols-${colLabel}`);
    }
    await page.setViewportSize({ width: 1600, height: 920 });
    await page.waitForTimeout(120);

    // Notes Drawer (open, add chapter, NPC gen, close)
    await page.getByRole('button', { name: /Заметки/i }).click();
    const notesDrawer = page.locator('aside[aria-label="Заметки Мастера"]');
    await notesDrawer.waitFor({ timeout: 3000 });
    await notesDrawer.locator('button[aria-label*="Закрыть"], button[title*="Закрыть"]').first().click();
    await page.waitForTimeout(100);

    // DM Reference Screen modal
    const dmScreenBtn = page.getByRole('button', { name: /Ширма/i }).first();
    if (await dmScreenBtn.isVisible()) {
      await dmScreenBtn.click();
      await page.waitForTimeout(150);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }

    // Roster modal
    await page.getByRole('button', { name: /Состав/i }).click();
    await page.waitForTimeout(150);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);

    // Combat Tracker -> Bestiary -> Custom Boss (Сохранить и в бой) -> Scenes (Сохранить и в бой) -> Rewards
    await page.getByRole('button', { name: /Начать бой/i }).click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: /Бестиарий/i }).click();
    await page.waitForTimeout(150);
    const bestiaryDlg = page.locator('dialog[open]').last();
    await bestiaryDlg.getByRole('button', { name: /Свой монстр|Свой босс|Создать/i }).first().click();
    await page.waitForTimeout(150);
    await page.locator('dialog[open]').last().getByRole('button', { name: /И сразу в бой|Сохранить и в бой/i }).click();
    await page.waitForTimeout(200);

    await page.getByRole('button', { name: /Сцены/i }).click();
    await page.waitForTimeout(150);
    const sceneDlg = page.locator('dialog[open]').last();
    await sceneDlg.getByRole('button', { name: /Подготовить сцену|Новая сцена/i }).click();
    await page.waitForTimeout(150);
    await sceneDlg.getByRole('button', { name: /\+ Добавить|\+/i }).first().click();
    await page.waitForTimeout(150);
    await sceneDlg.getByRole('button', { name: /И сразу в бой|Сохранить и в бой/i }).click();
    await page.waitForTimeout(200);

    // Rewards & Treasure modal
    const rewardBtn = page.getByRole('button', { name: /Награды|Клад|Лут/i }).first();
    if (await rewardBtn.isVisible()) {
      await rewardBtn.click();
      await page.waitForTimeout(150);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }

    // =========================================================================
    // 5. Online Room Sync (DM PIN + Portrait Sync + Anti-Spoiler Player + Member Removal)
    // =========================================================================
    log('5. Checking RoomSyncModal (DM PIN, Portrait Sync, Anti-Spoiler Player, Prune Offline)...');
    const mockDb = {};
    await page.route('https://demo-test-default-rtdb.europe-west1.firebasedatabase.app/**', async (route) => {
      const req = route.request();
      const method = req.method();
      const url = new URL(req.url());
      const pathKey = url.pathname.replace(/\.json$/, '');
      const accept = req.headers()['accept'] || '';
      if (accept.includes('text/event-stream')) {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' },
          body: 'event: keep-alive\ndata: null\n\n'
        });
        return;
      }
      if (method === 'PUT' || method === 'PATCH') {
        const body = req.postDataJSON();
        mockDb[pathKey] = method === 'PATCH' ? { ...(mockDb[pathKey] || {}), ...body } : body;
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
          body: JSON.stringify(mockDb[pathKey])
        });
        return;
      }
      if (method === 'DELETE') {
        delete mockDb[pathKey];
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
          body: 'null'
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify(mockDb[pathKey] ?? null)
      });
    });

    await page.getByRole('button', { name: /Открыть синхронизацию комнаты/i }).click();
    await page.locator('input[type="url"]').fill('https://demo-test-default-rtdb.europe-west1.firebasedatabase.app');
    await page.getByRole('button', { name: 'Сохранить' }).click();
    // Verify Create button is disabled until name is entered
    if (await page.getByRole('button', { name: /Создать онлайн-комнату/i }).isEnabled()) {
      errors.push('Room: Create button should be disabled when member name is empty');
    }
    await page.locator('#room-member-name').fill('Михаил');
    await page.locator('#dm-pin-create').fill('7391');
    await page.getByRole('button', { name: /Создать онлайн-комнату/i }).click();
    await page.getByRole('img', { name: 'QR-код подключения к комнате' }).waitFor({ timeout: 5000 });
    const createdCode = (await page.locator('.font-mono.text-3xl').textContent()).trim();

    // Disconnect & Join as Player -> verify anti-spoiler (0 background cards + Стол Мастера hidden)
    await page.getByRole('button', { name: 'Отключиться' }).click();
    await page.getByRole('button', { name: 'Войти по коду' }).click();
    await page.locator('#room-code-input').fill(createdCode);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await page.getByText(/Ты подключён как Игрок/i).waitFor({ timeout: 5000 });
    if (await page.getByRole('button', { name: 'Стол Мастера', exact: true }).isVisible()) {
      errors.push('Room: Стол Мастера visible for Player!');
    }
    if ((await page.locator('article').count()) !== 0) {
      errors.push('Room: Spoiler leak on LibraryView background for Player!');
    }

    // Elevate back to DM with PIN
    await page.getByRole('button', { name: /Я Мастер/i }).click();
    await page.locator('input[type="password"]').fill('7391');
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await page.getByRole('button', { name: /Открыть Стол Мастера/i }).waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: 'Отключиться' }).click();
    await page.getByRole('button', { name: 'Закрыть окно' }).click();

    // =========================================================================
    // 6. Full Matrix: 4 Themes × 4 Viewports (Desktop, Tablet, Mobile Portrait, Mobile Landscape)
    // =========================================================================
    log('6. Running 4 Themes x 4 Viewports overflow & error matrix...');
    for (const theme of THEMES) {
      await page.evaluate((t) => {
        localStorage.setItem('grimoire-theme-v2', t);
        document.documentElement.setAttribute('data-theme', t);
      }, theme);
      await page.reload({ waitUntil: 'networkidle' });

      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(100);
        await checkOverflow(`${theme}|${vp.name}|library`);

        // Sheet (Combat mode on mobile/tablet, Standard on desktop)
        if (vp.width >= 768) {
          await page.getByRole('button', { name: 'Лист игрока', exact: true }).click();
        } else {
          await page.getByRole('button', { name: 'Открыть меню разделов' }).click();
          await page.getByRole('button', { name: /Лист игрока/i }).click();
        }
        await page.waitForTimeout(120);
        await checkOverflow(`${theme}|${vp.name}|sheet`);

        // DM Table
        if (vp.width >= 768) {
          await page.getByRole('button', { name: 'Стол Мастера', exact: true }).click();
        } else {
          await page.getByRole('button', { name: 'Открыть меню разделов' }).click();
          await page.getByRole('button', { name: /Стол Мастера/i }).click();
        }
        await page.waitForTimeout(120);
        await checkOverflow(`${theme}|${vp.name}|dm-table`);

        // Back to Library
        await page.getByRole('button', { name: 'Гримуар' }).first().click();
        await page.waitForTimeout(80);
      }
    }

    log(`FULL E2E COMPLETE: errors=${errors.length}`);
    if (errors.length > 0) {
      console.error(errors.join('\n'));
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
})();
