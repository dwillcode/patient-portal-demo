import { useRef, useState } from 'react'
import { useRoom } from '../guide/Guide'
import { useGuide } from '../guide/guide'
import { useT } from '../i18n'
import { cx } from '../lib'
import { closeTry, TRIES, useTry } from '../tries'
import { NameIn } from './PersonLink'
import { Terms } from './Terms'

/**
 * The steps from a "Try it yourself" link, in the tour's panel at the bottom of
 * the screen, so they stay in sight. Nothing at all without a link. An open
 * tour stop takes its place until it's closed.
 */
export function TryCard({ signedIn }: { signedIn?: boolean }) {
  const id = useTry(), { t, lang } = useT(), { stop } = useGuide()
  const [small, setSmall] = useState(false)
  const box = useRef<HTMLElement>(null)
  const open = !!id && !stop
  useRoom(box, open)
  if (!open) return null
  const x = t.tryIt, g = t.guide, { title, steps } = TRIES[id]
  // Names link to their pages, which exist only after signing in.
  const Words = signedIn ? NameIn : Terms
  const close = () => {
    ;(document.getElementById('page-title') ?? document.querySelector<HTMLElement>('#otp, .person-card button'))?.focus({ preventScroll: true })
    closeTry()
  }
  return (
    <section ref={box} className={cx('guide try-card no-print', small && 'small')} aria-labelledby="try-title">
      <div className="guide-top">
        <h2 id="try-title">{x.title(title[lang])}</h2>
        <div className="row">
          <button type="button" className="btn ghost sm" aria-expanded={!small} aria-controls="try-steps" onClick={() => setSmall(s => !s)}>{small ? g.bigger : g.smaller}</button>
          <a className="btn ghost sm" href="./work/">{x.back}</a>
          <button type="button" className="btn ghost sm" onClick={close}>{x.close}</button>
        </div>
      </div>
      <ol id="try-steps" hidden={small}>{(signedIn ? steps[lang] : [x.code, ...steps[lang]]).map(s => <li key={s}><Words text={s} /></li>)}</ol>
    </section>
  )
}
