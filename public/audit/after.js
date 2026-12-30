// The "after" clinic site.
const seen = { get: () => { try { return sessionStorage.getItem('lanternwood.notice') } catch { return null } }, set: () => { try { sessionStorage.setItem('lanternwood.notice', 'closed') } catch { /* storage blocked: the notice comes back */ } } }

document.addEventListener('DOMContentLoaded', () => {
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]

  // 1. The notice is part of the page. It never takes the keyboard, and once closed it stays closed.
  const notice = $('.banner')
  if (seen.get()) notice.remove()
  else $('[data-close-banner]').onclick = () => { seen.set(); notice.remove(); $('.brand').focus() }

  // 5 and 6. A real dialog: the browser keeps the keyboard inside, puts it above everything, and closes it on Escape.
  const menu = $('#menu'), opener = $('[data-menu]')
  opener.onclick = () => { menu.showModal(); opener.setAttribute('aria-expanded', 'true') }
  menu.addEventListener('close', () => { opener.setAttribute('aria-expanded', 'false'); opener.focus() })
  $('[data-close-menu]').onclick = () => menu.close()
  menu.onclick = e => { if (e.target === menu) menu.close() }

  // 11. The filter says how many clinics it found.
  const town = $('#town')
  if (town) {
    const items = all('.clinics li')
    const filter = () => {
      items.forEach(li => { li.hidden = Boolean(town.value) && li.dataset.town !== town.value })
      const n = items.filter(li => !li.hidden).length
      const text = town.value ? `Showing ${n} ${n === 1 ? 'clinic' : 'clinics'} in ${town.value}` : `Showing all ${n} clinics`
      if ($('[data-count]').textContent !== text) $('[data-count]').textContent = text
    }
    town.onchange = filter
    filter() // the browser may bring back an earlier choice
  }

  // 12. The appointment form is on the page. It's simulated: nothing typed here is sent or saved.
  const form = $('[data-form]')
  if (!form) return
  const from = new URLSearchParams(location.search)
  for (const name of ['clinic', 'provider']) {
    const field = form.elements[name], value = from.get(name)
    if (value && [...field.options].some(o => o.value === value)) field.value = value
  }
  const checks = [
    ['been', 'Say if you’ve been to Lanternwood before', () => form.elements.been.value],
    ['clinic', 'Choose a clinic', () => form.elements.clinic.value],
    ['reason', 'Say what you need help with', () => form.elements.reason.value.trim()],
    ['name', 'Enter your name', () => form.elements.name.value.trim()],
    ['contact', 'Enter a phone number or email address, such as 555-555-0100', () => /^\S+@\S+\.\S+$/.test(form.elements.contact.value.trim()) || form.elements.contact.value.replace(/\D/g, '').length >= 10],
  ]
  form.addEventListener('submit', e => {
    e.preventDefault()
    all('.error').forEach(x => x.remove())
    all('[aria-invalid]').forEach(x => { x.removeAttribute('aria-invalid'); const rest = (x.getAttribute('aria-describedby') ?? '').split(' ').filter(i => i && !i.endsWith('-e')).join(' '); if (rest) x.setAttribute('aria-describedby', rest); else x.removeAttribute('aria-describedby') })
    const wrong = checks.filter(([, , ok]) => !ok()), box = $('[data-errors]')
    box.hidden = !wrong.length
    if (!wrong.length) return finish()
    const h = Object.assign(document.createElement('p'), { textContent: wrong.length === 1 ? 'One answer needs a change:' : `${wrong.length} answers need a change:` }), list = document.createElement('ul')
    for (const [id, text] of wrong) {
      const link = Object.assign(document.createElement('a'), { href: `#${id}`, textContent: text })
      link.onclick = ev => { ev.preventDefault(); document.getElementById(id).focus() }
      const li = document.createElement('li')
      li.append(link)
      list.append(li)
      const field = document.getElementById(id), note = Object.assign(document.createElement('span'), { className: 'error', id: `${id}-e`, textContent: text })
      const target = id === 'been' ? field.closest('fieldset') : field
      if (id === 'been') target.querySelector('legend').after(note)
      else field.before(note)
      target.setAttribute('aria-describedby', [`${id}-e`, target.getAttribute('aria-describedby')].filter(Boolean).join(' '))
      target.setAttribute('aria-invalid', 'true')
    }
    box.replaceChildren(h, list)
    box.focus()
  })
  const finish = () => {
    const clinic = form.elements.clinic, provider = form.elements.provider, label = f => f.options[f.selectedIndex].text
    $('[data-summary]').textContent = `You asked for an appointment at ${label(clinic).replace(/, [^,]*$/, '')}${provider.value ? ` with ${label(provider).replace(/, [^,]*$/, '')}` : ''}.`
    form.hidden = true
    $('[data-done]').hidden = false
    $('[data-done] h2').focus()
  }
})
