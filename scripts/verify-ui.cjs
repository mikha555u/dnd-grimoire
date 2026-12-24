const path = require('node:path');
const { chromium } = require('playwright');

const TARGET_URL = 'http://localhost:5179/';
const ARTIFACT_DIR = 'C:/Users/Mikha/.gemini/antigravity/brain/6e4ccf6b-3580-4e9c-880c-90852a3eff66';

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }
  const errors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
    });
    page.on('pageerror', (err) => {
      errors.push(`PAGE ERROR: ${err.message}`);
    });

    await page.goto(TARGET_URL);
    await page.getByRole('heading', { name: 'Отряд и листы приключенцев' }).waitFor();

    // Check empty-state Import JSON button exists (fixes donor bug)
    const importVisible = await page.getByRole('button', { name: /Импорт JSON/i }).isVisible();
    console.log('Empty-state Import JSON button visible:', importVisible);

    // Load 4-hero BG3 demo party
    await page.getByRole('button', { name: /Загрузить демо-отряд/i }).click();
    await page.getByText('Лира Вейл').waitFor();

    // Go to DM Table
    await page.getByRole('button', { name: 'Стол Мастера', exact: true }).click();
    await page.getByRole('heading', { name: /Стол Мастера/i }).waitFor();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dm-table-1440-dark.png'), fullPage: true });

    // Apply Group AoE 14 Fire damage -> check Tiefling resistance & Concentration alert
    await page.getByRole('button', { name: 'Применить ко всем' }).click();
    await page.getByText(/нужен спасбросок ТЕЛ/i).first().waitFor();
    const concAlertsCount = await page.getByText(/нужен спасбросок ТЕЛ/i).count();
    console.log('Concentration alerts triggered after AoE:', concAlertsCount);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dm-table-aoe-1440.png'), fullPage: true });

    // Open Character Wizard & verify Gear Unpacker + Wizard creation without state leakage
    await page.getByRole('button', { name: 'Конструктор', exact: true }).click();
    await page.getByRole('heading', { name: /Выбери расу героя/i }).waitFor();

    // Jump to Gear step
    await page.getByRole('button', { name: /6\.\s*Снаряжение/i }).click();
    await page.getByRole('heading', { name: /Снаряжение и авто-распаковка набора/i }).waitFor();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'wizard-gear-1440.png'), fullPage: true });

    // Verify Wizard Quarterstaff has proficiency "(влад.)" in right summary rail
    const railText = await page.locator('aside').innerText();
    console.log('Wizard weapon proficiency check in rail:', railText.includes('(влад.)'));

    // Finish Wizard -> lands on Character Sheet
    await page.getByRole('button', { name: 'Создать героя сейчас' }).click();
    await page.getByRole('heading', { name: 'Атаки оружием' }).waitFor();

    // Click weapon attack to trigger Dice Tray
    await page.getByRole('button', { name: /Попад\./i }).first().click();
    await page.getByLabel('Лоток бросков кубов').waitFor();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'sheet-1440-dark.png'), fullPage: true });

    // Switch to Light Theme & verify
    await page.getByRole('button', { name: /Включить светлую тему/i }).click();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'sheet-1440-light.png'), fullPage: true });
    await page.getByRole('button', { name: /Включить тёмную тему/i }).click();

    // Check overflow at 1440px
    const overflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    console.log('Horizontal overflow at 1440px:', overflow1440);

    // Tablet 768x1024 check
    const closeDiceEarly = page.getByRole('button', { name: 'Свернуть лоток кубов' });
    if (await closeDiceEarly.isVisible()) await closeDiceEarly.click();
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.getByRole('button', { name: 'Стол Мастера', exact: true }).click();
    const overflow768 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    console.log('Horizontal overflow at 768px:', overflow768);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dm-table-768.png'), fullPage: true });

    // Mobile 390x844 check
    await page.setViewportSize({ width: 390, height: 844 });
    const overflowDm390 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    console.log('Horizontal overflow DM Table at 390px:', overflowDm390);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dm-table-390-mobile.png'), fullPage: false });

    await page.getByRole('button', { name: 'Лист игрока', exact: true }).click();
    // Close dice drawer so mobile view is clean
    const closeDice = page.getByRole('button', { name: 'Свернуть лоток кубов' });
    if (await closeDice.isVisible()) await closeDice.click();
    const overflowSheet390 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    console.log('Horizontal overflow Sheet at 390px:', overflowSheet390);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'sheet-390-mobile.png'), fullPage: false });

    console.log('Total runtime/console errors:', errors.length);
    if (errors.length > 0) console.log(errors);
  } finally {
    await browser.close();
  }
})();
