// The "before" clinic site. These behaviors are faults on purpose: see the audit at /audit/.
document.addEventListener('DOMContentLoaded', () => {
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]

  // 1. Two seconds in, a banner appears, takes the keyboard and stays on top. Closing it drops the patient's place, and it's back on every page.
  let banner
  setTimeout(() => {
    banner = document.createElement('div')
    banner.className = 'banner'
    banner.setAttribute('role', 'alertdialog')
    banner.tabIndex = 0
    banner.innerHTML = '<p>Flu shots are free at every clinic. <a href="request.html">Request a flu shot</a></p><button type="button" class="icon" aria-label="Close banner">✕</button>'
    $('.site').prepend(banner)
    banner.querySelector('button').onclick = () => { banner.remove(); banner = undefined }
    banner.focus({ preventScroll: true })
  }, 2000)

  // 5 and 6. The menu claims the page behind it is off limits, but Tab still goes there, and the banner covers part of its Close button.
  const menu = $('#menu'), opener = $('[data-menu]'), parts = all('#menu summary')
  const close = () => { menu.hidden = true; opener.focus() }
  opener.onclick = e => {
    e.preventDefault()
    menu.hidden = false
    menu.style.top = `${Math.max(0, $('.site').getBoundingClientRect().top)}px`
    $('[data-close-menu]').focus()
  }
  $('[data-close-menu]').onclick = e => { e.preventDefault(); close() }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) close() })
  // Only arrow keys reach the other sections, and nothing says so.
  parts.forEach((s, i) => s.addEventListener('keydown', e => {
    const to = e.key === 'ArrowDown' ? parts[i + 1] : e.key === 'ArrowUp' ? parts[i - 1] : undefined
    if (to) { e.preventDefault(); to.focus() }
  }))

  // 8. Slides change every three seconds. Only the arrows and dots stop them, and nothing says so.
  const slides = all('.slide'), dots = all('.dot')
  if (slides.length) {
    let at = 0
    const show = n => {
      at = (n + slides.length) % slides.length
      slides.forEach((s, i) => { s.hidden = i !== at })
      dots.forEach((d, i) => { if (i === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current') })
    }
    show(0)
    const timer = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(() => show(at + 1), 3000)
    all('[data-step]').forEach(b => { b.onclick = () => { clearInterval(timer); show(at + Number(b.dataset.step)) } })
    dots.forEach((d, i) => { d.onclick = () => { clearInterval(timer); show(i) } })
  }

  // 11. The list changes and nothing says so.
  const town = $('#town')
  if (town) town.onchange = () => all('.clinics li').forEach(li => { li.hidden = Boolean(town.value) && li.dataset.town !== town.value })
})
