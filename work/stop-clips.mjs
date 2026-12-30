/**
 * What happens in the small clip inside each tour popup: the thing its "Try it
 * here" says to do, close up and on repeat. `before` is done off camera.
 * `d` holds words to type, in the clip's language.
 */
const words = { en: { pain: 'chest pain' }, es: { pain: 'dolor de pecho' } }
export const STOP_CLIPS = {
  home: { run: async ({ page, tap, rest }) => { await tap(page.locator('.hero .btn.primary')); await rest(1800) } },
  results: { run: async ({ page, tap, rest, show }) => { await tap(page.locator('main label.switch').first()); await rest(300); await show(page.locator('.explain.easy').first()); await rest(1500) } },
  prep: {
    before: async ({ page }) => { await page.locator('main .btn.primary').first().click(); await page.waitForSelector('#mind', { timeout: 15_000 }); await page.locator('#mind').evaluate(e => e.scrollIntoView({ block: 'center' })) },
    run: async ({ page, tap, type, rest, show, lang }) => { await type(page.locator('#mind'), words[lang].pain); await tap(page.locator('form:has(#mind) .btn.primary')); await show(page.locator('main a[href="tel:911"]').last()); await rest(1500) },
  },
  messages: { run: async ({ page, move, rest }) => { const s = page.locator('select[name=topic]'); await move(s); await s.selectOption('refill'); await rest(900); await move(page.locator('select[name=to]')); await rest(1500) } },
  settings: { run: async ({ page, tap, rest }) => { await tap(page.locator('label:has(input[name=text-size][value="2"])')); await rest(900); await tap(page.locator('label:has(input[name=contrast])')); await rest(1600) } },
  log: { run: async ({ page, tap, rest }) => { await tap(page.locator('main .card-head .btn.ghost').first()); await rest(2200) } },
  terms: { run: async ({ page, rest, show }) => { const w = page.locator('main .card .term-btn').first(); await show(w); await page.keyboard.press('Shift'); await w.focus(); await rest(1000); await page.keyboard.press('Enter'); await rest(2300) } },
  chart: { run: async ({ page, tap, rest, show }) => { await tap(page.locator('[aria-controls=a1c-table]')); await rest(300); await show(page.locator('#a1c-table table')); await rest(1600) } },
  needs: { run: async ({ page, tap, rest, show }) => { await tap(page.locator('label:has(input[name=written][value=only])')); await rest(400); await show(page.locator('footer').last()); await rest(1700) } },
  captions: {
    before: async ({ page }) => { await page.locator('input[name=large]').evaluate(e => e.scrollIntoView({ block: 'center' })) },
    run: async ({ page, tap, rest, show }) => { await tap(page.locator('label:has(input[name=large])')); await tap(page.locator('main .card .btn.primary').last()); await tap(page.locator('main .card .btn.primary').last()); await rest(300); await show(page.locator('.said')); await rest(1900) },
  },
  way: {
    before: async ({ page }) => { await page.evaluate(() => scrollTo(0, 2500)); await page.waitForTimeout(500) },
    run: async ({ page, tap, rest }) => { await rest(500); await tap(page.locator('.to-top')); await rest(1700) },
  },
  sharing: { toasts: true, run: async ({ page, tap, rest }) => { await tap(page.locator('label:has(input[name^=share-])').first()); await rest(2000) } },
  take: { toasts: true, run: async ({ page, tap, rest }) => { await tap(page.locator('[aria-describedby=text-hint]')); await rest(2000) } },
  billing: { run: async ({ page, tap, rest, show }) => { await tap(page.locator('form.pay .btn.primary')); await rest(300); await show(page.locator('form.pay .facts')); await rest(1800) } },
  family: { run: async ({ page, tap, rest }) => { await tap(page.locator('label:has(input[name=family-mode][value=me])')); await rest(1400); await tap(page.locator('label:has(input[name=family-mode][value=all])')); await rest(1500) } },
  accounts: { run: async ({ page, tap, type, rest }) => { await tap(page.locator('[data-persona=single]')); await rest(500); await type(page.locator('#otp'), await page.textContent('.code-demo strong')); await rest(1500) } },
}
