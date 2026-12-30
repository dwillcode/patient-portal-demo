/**
 * What happens in each clip. `tap` moves the ring to a control and presses it,
 * `say` starts a caption, `point` moves the ring without pressing, `poster`
 * picks the picture shown before the clip plays, and `skip` leaves a stretch out of the clip.
 * Changing this file means recording every clip again.
 */
export const CLIPS = {
  async access({ page, tap, say, rest, show }) {
    say('Jordan opens Settings.')
    await show(page.locator('input[name=text-size]').first())
    say('Text size, 175%.')
    await tap(page.locator('label:has(input[name=text-size][value="1.75"])'))
    await rest(1500)
    say('High contrast, on.')
    await tap(page.locator('label:has(input[name=contrast])'))
    await rest(1500)
    say('The same portal in Spanish.')
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }))
    await rest(700)
    await page.locator('.topbar select').first().selectOption('es')
    await rest(2600)
  },
  async next({ page, tap, say, rest, show, poster }) {
    say('Marcus looks after his mother, Evelyn. Home starts with what matters most.')
    await rest(2800)
    say('Each person has one numbered list. This one is Evelyn’s.')
    const first = page.locator('main ol a').first()
    await show(first)
    await rest(2200)
    poster()
    say('The first is a new result.')
    await tap(first)
    await rest(1000)
    say('It opens in her record, with a note that says what it means.')
    await rest(2800)
  },
  async result({ page, tap, say, rest, show, poster }) {
    say('Jordan has a new A1c result.')
    await show(page.locator('[data-item]').filter({ hasText: 'Hemoglobin A1c' }).first())
    await rest(800)
    say('A note beside it says what the test measures and what the number means.')
    await show(page.locator('main').getByText('What it measures').first())
    poster()
    await rest(2600)
    say('Another result still needs a follow-up.')
    const book = page.getByRole('button', { name: 'Book a follow-up for Triglycerides' })
    await show(book)
    await tap(book)
    await rest(900)
    say('Pick a time, and book it.')
    await tap(page.locator('form label:has(input[name=slot])').first())
    await tap(page.getByRole('button', { name: 'Book visit' }))
    await rest(700)
    say('The follow-up is marked as booked.')
    await rest(2200)
  },
  async family({ page, tap, say, rest, point, skip, signIn, poster }) {
    say('Alicia books a visit for her daughter, Sofia.')
    await rest(1000)
    await tap(page.locator('form label:has(input[name=slot])').first())
    await tap(page.getByRole('button', { name: 'Book visit' }))
    await rest(1500)
    await skip(async () => {
      await page.getByRole('button', { name: 'Sign out' }).first().click()
      await signIn('coparent', '#appointments?for=sofia')
    })
    say('Later, Sofia’s father, Daniel, signs in to his own account.')
    await rest(2200)
    say('Her visit says who booked it.')
    await point(page.locator('.appt').getByText(/Booked by Alicia/).first())
    poster()
    await rest(3000)
  },
  async helper({ page, tap, say, rest, type, poster }) {
    say('Someone types “I have chest pain”.')
    await type(page.locator('input[name=ask]'), 'I have chest pain')
    await tap(page.getByRole('button', { name: 'Ask', exact: true }))
    await rest(700)
    say('The helper stops and shows how to reach 911.')
    poster()
    await rest(3200)
    say('An ordinary question gets an ordinary answer.')
    await tap(page.getByRole('button', { name: 'How do I book a visit?' }))
    await rest(3200)
  },
}
