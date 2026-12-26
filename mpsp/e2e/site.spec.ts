import { expect, test, type Page } from '@playwright/test';
const next = (page: Page, name: RegExp) => page.getByRole('button', { name });

test('written problem: steps appear one by one, progress survives a reload', async ({ page }) => {
  await page.goto('practice/optics-04/');
  const steps = page.locator('.steps > li');
  await expect(steps.first()).toBeHidden();
  await next(page, /Hint/).click();
  await expect(page.locator('.idea')).toBeVisible();
  await expect(steps.first()).toBeHidden();
  await next(page, /Show first step/).click();
  await expect(steps.nth(0)).toBeVisible(); await expect(steps.nth(1)).toBeHidden(); await expect(page.locator('.answer')).toBeHidden();
  await next(page, /Show all/).click();
  await expect(steps.last()).toBeVisible(); await expect(page.locator('.answer')).toBeVisible();
  await next(page, /Solved it/).click();
  await page.getByText('My note').first().click();
  await page.getByRole('textbox', { name: 'My note' }).fill('two lenses');
  await page.reload();
  await expect(page.locator('.right a[aria-current=page]')).toHaveClass(/st-solved/);
  await page.goto('progress/');
  await expect(page.getByText(/^1 solved, 0 to review, 30 new/)).toBeVisible();
});
test('multiple choice: wrong answer is explained and goes to review', async ({ page }) => {
  await page.goto('practice/optics-x05/');
  await next(page, /Check answer/).click();
  await expect(page.getByText('Choose an option first.')).toBeVisible();
  await page.keyboard.press('1'); await page.keyboard.press('Enter');
  await expect(page.getByText('Not correct.')).toBeVisible();
  await expect(page.locator('.opt.right')).toHaveCount(1); await expect(page.locator('.opt.wrong .why')).toBeVisible();
  await page.goto('progress/');
  await expect(page.getByRole('link', { name: 'Light enters glass' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Refraction and fibres' })).toBeVisible();
});
test('numerical: tolerance, bad input and powers of ten', async ({ page }) => {
  await page.goto('practice/quantum-x01/');
  const box = page.getByLabel('Your answer');
  await box.fill('many'); await box.press('Enter'); await expect(page.getByText('Type a number')).toBeVisible();
  await box.fill('3.2e15'); await box.press('Enter'); await expect(page.getByText('Correct.')).toBeVisible();
  await next(page, /Hide and try again/).click(); await box.fill('3.2'); await box.press('Enter'); await expect(page.getByText('Not correct.')).toBeVisible();
});
test('filters live in the address and Next stays inside the list', async ({ page }) => {
  await page.goto('practice/');
  await expect(page.getByText('142 of 142 questions')).toBeVisible();
  await page.getByRole('checkbox', { name: /Optics and Lens Design/ }).check();
  await page.getByRole('checkbox', { name: /Multiple choice/ }).check();
  await expect(page).toHaveURL(/ch=optics.*type=mcq|type=mcq.*ch=optics/);
  await expect(page.getByText('4 of 142 questions')).toBeVisible();
  await page.reload(); await expect(page.getByText('4 of 142 questions')).toBeVisible();
  await page.locator('.q-list a').first().click();
  await expect(page).toHaveURL(/optics-x05\/\?/);
  await expect(page.locator('.right a[aria-current=page]')).toBeVisible();
  await page.keyboard.press('n'); await expect(page).toHaveURL(/optics-x06\/\?.*mcq/);
});
test('mock test: clock survives a reload, solutions stay hidden until the end', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.clock.install(); await page.goto('mock/1/');
  await expect(page.locator('#mock-body')).toBeHidden();
  await next(page, /Start mock test/).click();
  await expect(page.getByRole('timer')).toHaveText(/1:(30:00|29:5\d)/);
  await next(page, /Problem 1 /).click();
  await page.locator('[data-q="0"] label').nth(1).click();
  await page.clock.fastForward(20 * 60_000); await page.reload();
  await expect(page.getByRole('timer')).toHaveText(/1:09:|1:10:00/);
  await expect(page.getByText('1/10 answered')).toBeVisible();
  await next(page, /Problem 5 /).click();
  await expect(page.locator('[data-panel="5"]')).toBeVisible(); await expect(page.locator('[data-panel="5"] [data-after]')).toBeHidden();
  await next(page, /^Flag$/).click(); await next(page, /All problems/).click(); await expect(page.locator('.m-over .tag.d2')).toHaveCount(1);
  await page.clock.fastForward(71 * 60_000);
  await expect(page.getByText('Finished. Marking')).toBeVisible();
  await expect(page.getByText('1 of 10', { exact: true })).toBeVisible();
  await next(page, /Problem 5 /).click();
  await expect(page.locator('[data-panel="5"] [data-after]')).toBeVisible();
  await page.getByLabel(/My marks for problem 5/).selectOption('4'); await next(page, /^Result$/).click();
  await expect(page.getByText('1 of 12 problems marked')).toBeVisible(); await expect(page.getByText('4 of 11 marks')).toBeVisible();
});
test('backup can be saved, deleted and restored', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('practice/em-04/'); await next(page, /Bookmark/).click(); await next(page, /Show all/).click(); await next(page, /Partly/).click();
  await page.goto('progress/');
  const [d] = await Promise.all([page.waitForEvent('download'), next(page, /Save backup/).click()]);
  const path = await d.path();
  await next(page, /Delete progress/).click(); await expect(page.getByText('Nothing to review.')).toBeVisible();
  await page.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText('This is not a backup file')).toBeVisible();
  await page.getByLabel('Backup file').setInputFiles(path); await expect(page.getByText('Backup restored: 1 questions.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Crossed E and B: full solution' })).toBeVisible();
});
test('demo, calculator, formula search, site search and theme', async ({ page }) => {
  await page.goto('learn/optics/');
  const demo = page.getByRole('region', { name: 'Demo: Two thin lenses' });
  await demo.scrollIntoViewIfNeeded(); await expect(demo).toContainText('250 mm');
  const d = demo.getByRole('slider', { name: /Separation/ }); await d.focus(); await expect(async () => { await page.keyboard.press('ArrowRight'); await expect(demo).not.toContainText('250 mm', { timeout: 300 }); }).toPass();
  await next(page, /^Reset$/).click(); await expect(demo).toContainText('250 mm');
  await page.goto('practice/optics-01/'); await next(page, /^Calculator$/).click();
  await page.getByLabel('Expression').fill('asin(1.46/1.48)'); await page.getByLabel('Expression').press('Enter'); await expect(page.locator('.calc [role=status]')).toHaveText(/^80\.5/);
  await page.goto('formulas/'); await page.getByLabel('Search formulas').fill('laser');
  await expect(page.getByRole('heading', { name: 'Laser formulas' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Fibre formulas' })).toBeHidden();
  await page.goto('search/?q=tunnelling'); await expect(page.locator('#hits a').first()).toBeVisible();
  const href = await page.locator('#hits a').first().getAttribute('href'); expect((await page.request.get(new URL(href!, page.url()).href)).status()).toBe(200);
  const was = await page.locator('html').getAttribute('data-theme'); await page.getByRole('button', { name: /theme/i }).click(); await page.reload(); expect(await page.locator('html').getAttribute('data-theme')).not.toBe(was);
});
test('an MIT question shows its credit and can be found by its source', async ({ page }) => {
  await page.goto('practice/optics-m01/');
  const credit = page.locator('.credit');
  await expect(credit).toContainText('MIT OpenCourseWare'); await expect(credit.getByRole('link', { name: 'CC BY-NC-SA 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-nc-sa/4.0/');
  await page.goto('practice/?origin=mit'); await expect(page.getByText('34 of 142 questions')).toBeVisible();
  await page.goto('learn/optics/'); await expect(page.locator('body')).not.toContainText(/extra question/i);
});
test('every internal link and anchor works, and no page has a script error', async ({ page, request }) => {
  test.setTimeout(60_000);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  const start = new URL('http://localhost:4321/GRAD/mpsp/').href, queue = [start], ids = new Map<string, Set<string>>(), want: [string, string, string][] = [];
  while (queue.length) {
    const batch = queue.splice(0, 12);
    await Promise.all(batch.map(async (u) => {
      if (ids.has(u)) return; ids.set(u, new Set());
      const r = await request.get(u); expect(r.status(), u).toBe(200);
      const html = await r.text(); ids.set(u, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
      expect(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), u).not.toContain('**');
      for (const [, h] of html.matchAll(/href="([^"]+)"/g)) { const v = new URL(h.replace(/&amp;/g, '&'), u); if (v.origin !== new URL(start).origin || /\.\w+$/.test(v.pathname)) continue; const p = v.origin + v.pathname; if (v.hash) want.push([u, p, decodeURIComponent(v.hash.slice(1))]); if (!ids.has(p)) queue.push(p); }
    }));
  }
  expect(want.filter(([, p, a]) => !ids.get(p)?.has(a)).map((x) => x.join(' '))).toEqual([]);
  expect(ids.size).toBeGreaterThan(120);
  for (const p of ['', 'learn/waves/', 'learn/quantum/', 'mock/2/', 'resources/', 'about/']) await page.goto(p);
  expect(errors).toEqual([]);
});

test('the whole site works without internet after one visit', async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.goto('./');
  await expect(page.locator('#offline')).toContainText('Works without internet', { timeout: 60_000 });
  await context.setOffline(true);
  for (const [path, text] of [['learn/quantum/', 'Big picture'], ['practice/em-01/', 'Electron between'], ['practice/?topic=optics/lenses', ''], ['mock/1/', ''], ['formulas/', ''], ['progress/', '']]) {
    await page.goto(path); await expect(page.locator('main h1').first()).toBeVisible(); if (text) await expect(page.locator('main')).toContainText(text);
  }
  await page.goto('practice/em-01/'); await page.getByRole('button', { name: 'Show all' }).click(); await expect(page.locator('.answer')).toBeVisible();
  await page.goto('search/'); await page.locator('main input').first().fill('polariser'); await expect(page.locator('main a').first()).toBeVisible();
});
