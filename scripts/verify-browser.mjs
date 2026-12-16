import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const SHOT_DIR = path.join(ROOT, '.verify-screenshots');
const BASE_URL = 'http://127.0.0.1:4173';

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Server did not respond at ${url} within ${timeoutMs}ms`);
}

async function main() {
  await fs.mkdir(SHOT_DIR, { recursive: true });

  const server = spawn('pnpm', ['exec', 'vite', 'preview', '--port', '4173', '--strictPort', '--host', '127.0.0.1'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let browser;
  try {
    await waitForServer(BASE_URL);
    browser = await chromium.launch({
      executablePath: '/usr/bin/chromium',
      headless: true,
      args: ['--no-sandbox', '--disable-gpu'],
    });

    const consoleErrors = [];
    const pageErrors = [];
    const failedResponses = [];

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    console.log('1. Loading desktop homepage...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    const heroTitle = await page.locator('.hero-title').textContent();
    assert.ok(heroTitle?.includes('北地初冬'), 'Hero title should include 北地初冬');
    const heroAuthor = await page.locator('.hero-author-badge').textContent();
    assert.ok(heroAuthor?.includes('张三'), 'Hero should include author placeholder 张三');

    // Verify self-hosted CJK variable fonts loaded
    const loadedFontFamilies = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/^["']|["']$/g, ''));
    });
    assert.ok(
      loadedFontFamilies.includes('Noto Serif SC Variable'),
      `Expected Noto Serif SC Variable to be loaded, got: ${[...new Set(loadedFontFamilies)].join(', ')}`
    );
    assert.ok(
      loadedFontFamilies.includes('Noto Sans SC Variable'),
      `Expected Noto Sans SC Variable to be loaded, got: ${[...new Set(loadedFontFamilies)].join(', ')}`
    );

    const heroImgWidth = await page.locator('#hero-img').evaluate((img) => {
      return img.complete ? img.naturalWidth : 0;
    });
    assert.ok(heroImgWidth >= 1200, `Hero image naturalWidth should be >= 1200, got ${heroImgWidth}`);
    await page.screenshot({ path: path.join(SHOT_DIR, '01-desktop-hero.png') });

    console.log('2. Testing Hero switcher...');
    const initialHeroSrc = await page.locator('#hero-img').getAttribute('src');
    await page.locator('[data-hero-id="DSC_0638"]').click();
    await page.waitForTimeout(250);
    const updatedHeroSrc = await page.locator('#hero-img').getAttribute('src');
    assert.notEqual(updatedHeroSrc, initialHeroSrc, 'Hero image src should update on pill click');
    const updatedCaption = await page.locator('#hero-caption-title').textContent();
    assert.ok(updatedCaption?.includes('索菲亚之夜'), 'Hero caption should update to 索菲亚之夜');

    console.log('3. Scrolling through all 51 editorial plates and checking image load...');
    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    await page.evaluate(() => window.scrollTo(0, 860));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, '02-desktop-editorial.png') });
    await page.locator('.telemetry-card').screenshot({ path: path.join(SHOT_DIR, '02c-telemetry-card.png') });

    const desktopBarOverlap = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('.telemetry-card .bar-row')).some((row) => {
        const label = row.querySelector('.bar-label')?.getBoundingClientRect();
        const track = row.querySelector('.bar-track')?.getBoundingClientRect();
        const count = row.querySelector('.bar-count')?.getBoundingClientRect();
        if (!label || !track || !count) return true;
        return label.right + 6 > track.left || track.right > count.left;
      });
    });
    assert.equal(desktopBarOverlap, false, 'Desktop telemetry bar rows should have no overlap');

    for (let y = 0; y <= totalHeight; y += 650) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y);
      await page.waitForTimeout(120);
    }
    await page.waitForLoadState('networkidle');

    // Scroll to panorama DSC_0749 for visual check & verify ch3 active nav
    const panoEl = page.locator('[data-photo-id="DSC_0749"]');
    await panoEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const ch3Current = await page.locator('[data-chapter-link="ch3"]').getAttribute('aria-current');
    assert.equal(ch3Current, 'true', 'Scrolling to DSC_0749 should highlight ch3 in header nav');
    await page.screenshot({ path: path.join(SHOT_DIR, '03-desktop-panorama.png') });

    // Scroll to Chapter 1 grid to verify 12-column full-row layout
    await page.locator('#chapter-ch1').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOT_DIR, '02b-desktop-ch1-grid.png') });

    const plateStats = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('#editorial-view .plate-card'));
      const ids = cards.map((c) => c.getAttribute('data-photo-id'));
      const imgs = Array.from(document.querySelectorAll('#editorial-view .plate-img'));
      const broken = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      return { count: cards.length, uniqueCount: new Set(ids).size, broken, overflow };
    });

    assert.equal(plateStats.count, 51, `Expected 51 editorial plates, got ${plateStats.count}`);
    assert.equal(plateStats.uniqueCount, 51, 'All 51 plates should be unique');
    assert.deepEqual(plateStats.broken, [], `Broken images found: ${plateStats.broken.join(', ')}`);
    assert.equal(plateStats.overflow, false, 'Desktop editorial should have no horizontal overflow');

    console.log('4. Testing Contact Sheet view & filters...');
    await page.locator('[data-view-btn="contact"]').click();
    await page.waitForTimeout(350);
    const contactScrollY = await page.evaluate(() => window.scrollY);
    assert.ok(contactScrollY <= 10, `Switching to contact view should scroll to top, got ${contactScrollY}`);
    await page.screenshot({ path: path.join(SHOT_DIR, '04-desktop-contact-sheet.png') });

    assert.equal(await page.locator('.contact-card').count(), 51, 'Contact sheet should show 51 items');

    await page.locator('[data-orientation="panorama"]').click();
    assert.equal(await page.locator('.contact-card').count(), 2, 'Panorama filter should show 2 items');

    await page.locator('[data-orientation="portrait"]').click();
    assert.equal(await page.locator('.contact-card').count(), 15, 'Portrait filter should show 15 items');

    await page.locator('[data-orientation="landscape"]').click();
    assert.equal(await page.locator('.contact-card').count(), 34, 'Landscape filter should show 34 items');

    await page.locator('[data-orientation="all"]').click();
    await page.locator('[data-chapter="ch1"]').click();
    assert.equal(await page.locator('.contact-card').count(), 8, 'Chapter 1 filter should show 8 items');

    await page.locator('#contact-reset-btn').click();
    assert.equal(await page.locator('.contact-card').count(), 51, 'Reset filter should restore 51 items');

    console.log('5. Testing Lightbox dialog interactions...');
    await page.locator('[data-contact-photo="DSC_0671"]').click();
    await page.waitForTimeout(350);

    const lbOpen = await page.locator('#lightbox-dialog').evaluate((d) => d.open);
    assert.equal(lbOpen, true, 'Lightbox dialog should be open');

    const lbImgWidth = await page.locator('#lb-img').evaluate((img) => (img.complete ? img.naturalWidth : 0));
    assert.ok(lbImgWidth >= 1200, `Lightbox large image naturalWidth should be >= 1200, got ${lbImgWidth}`);

    assert.equal(await page.locator('.lb-swatch').count(), 5, 'Should render 5 palette swatches');
    assert.ok(page.url().includes('#photo=DSC_0671'), 'URL hash should sync to #photo=DSC_0671');

    await page.screenshot({ path: path.join(SHOT_DIR, '05-desktop-lightbox.png') });

    // Keyboard ArrowRight
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);
    assert.ok(page.url().includes('#photo=DSC_0673'), 'ArrowRight should navigate to DSC_0673');

    // Zoom toggle with 'z'
    await page.keyboard.press('z');
    assert.equal(await page.locator('#lb-stage').getAttribute('data-zoomed'), 'true');
    await page.keyboard.press('z');
    assert.equal(await page.locator('#lb-stage').getAttribute('data-zoomed'), 'false');

    // Info toggle with 'i'
    await page.keyboard.press('i');
    assert.equal(await page.locator('#lb-body').getAttribute('data-info'), 'hidden');
    await page.keyboard.press('i');
    assert.equal(await page.locator('#lb-body').getAttribute('data-info'), 'visible');

    // Escape closes dialog
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#lightbox-dialog').evaluate((d) => d.open), false, 'Escape should close lightbox');

    // Backdrop click outside closes dialog (closedby="any")
    await page.locator('[data-contact-photo="DSC_0638"]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#lightbox-dialog').evaluate((d) => d.open), true);
    await page.mouse.click(4, 4);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#lightbox-dialog').evaluate((d) => d.open), false, 'Clicking backdrop should dismiss dialog');

    console.log('6. Testing Theme switch & About dialog...');
    await page.locator('[data-view-btn="editorial"]').click();
    await page.waitForTimeout(250);
    await page.locator('#theme-toggle-btn').click();
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await page.evaluate(() => window.scrollTo(0, 920));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOT_DIR, '06-desktop-light-theme.png') });

    await page.locator('#theme-toggle-btn').click();
    await page.waitForTimeout(200);

    await page.locator('#about-open-btn').click();
    await page.waitForTimeout(250);
    const aboutText = await page.locator('#about-dialog').textContent();
    assert.ok(aboutText?.includes('张三') && aboutText?.includes('51'), 'About dialog should mention 张三 and 51 plates');
    await page.locator('#about-close-btn').click();
    await page.waitForTimeout(250);

    console.log('7. Testing URL hash deep-link...');
    await page.goto(`${BASE_URL}/#photo=DSC_0728`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    assert.equal(await page.locator('#lightbox-dialog').evaluate((d) => d.open), true, 'Deep-link should open lightbox');
    assert.ok((await page.locator('#lb-title').textContent())?.includes('苍茫苇原'), 'Deep-link should load DSC_0728');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    console.log('8. Testing Tablet (834x1194) and Mobile (390x844)...');
    await page.setViewportSize({ width: 834, height: 1194 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      'Tablet should have no horizontal overflow'
    );

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      'Mobile should have no horizontal overflow'
    );
    await page.screenshot({ path: path.join(SHOT_DIR, '07-mobile-hero.png') });

    await page.evaluate(() => window.scrollTo(0, 1450));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, '08-mobile-gallery.png') });

    const mobileBarOverlap = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('.telemetry-card .bar-row')).some((row) => {
        const label = row.querySelector('.bar-label')?.getBoundingClientRect();
        const track = row.querySelector('.bar-track')?.getBoundingClientRect();
        const count = row.querySelector('.bar-count')?.getBoundingClientRect();
        if (!label || !track || !count) return true;
        return label.right + 6 > track.left || track.right > count.left;
      });
    });
    assert.equal(mobileBarOverlap, false, 'Mobile telemetry bar rows should have no overlap');

    // Mobile lightbox check
    await page.locator('#editorial-view [data-open-photo="DSC_0635"]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#lightbox-dialog').evaluate((d) => d.open), true, 'Mobile lightbox should open');
    await page.locator('#lb-close-btn').click();
    await page.waitForTimeout(250);
    assert.equal(await page.locator('#lightbox-dialog').evaluate((d) => d.open), false, 'Mobile lightbox should close');

    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedResponses, [], `HTTP >= 400 responses: ${failedResponses.join('; ')}`);

    console.log('ALL BROWSER CHECKS PASSED SUCCESSFULLY!');
  } finally {
    await browser?.close().catch(() => {});
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
