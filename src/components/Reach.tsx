import type { ReactNode } from 'react'
import { writtenOf, useChoices } from '../choices'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { cx } from '../lib'
import { link } from '../nav'
import { usePortal } from '../store'
import type { Section } from '../data/households'
import { providerById } from './Provider'
import { ReportProblem } from './ReportProblem'

const digits = (n: string) => n.replace(/\D/g, '')

/**
 * Every way to reach the practice, so a phone call is never the only one.
 * Someone who asked not to be called sees the call last. Messaging is left out
 * where this account can't use it. `about` tells screen readers what it's for.
 */
export function ReachPractice({ providerId, about, message = true, children }: { providerId: string; about?: string; message?: boolean; children?: ReactNode }) {
  const { canSee, persona } = usePortal()
  const { practice } = useConfig()
  const { t, td } = useT()
  const written = writtenOf(useChoices(), persona.user.id)
  const sr = about && <span className="sr">: {about}</span>
  const call = <a key="call" className="btn ghost sm" href={`tel:${digits(practice.phone)}`}>{t.prep.call(practice.phone)}{sr}</a>
  const text = <a key="text" className="btn ghost sm" href={`sms:${digits(practice.text)}`}>{t.needs.text(practice.text)}{sr}</a>
  return (
    <div className="row reach">
      {message && canSee('messages') && <a className="btn ghost sm" href={link('messages', `new-${providerId}`)}>{t.prep.message(td(providerById(providerId)?.name))}{sr}</a>}
      {written ? [text, call] : [call, text]}
      {children}
    </div>
  )
}

/** On every page, in the same place: the ways to reach the clinic, for anyone who can't or won't call, and to report a barrier. */
export function ReachFooter({ route, item }: { route: Section; item: string }) {
  const { canSee, persona } = usePortal()
  const { practice } = useConfig()
  const { t } = useT()
  const written = writtenOf(useChoices(), persona.user.id)
  const call = [
    <li key="call"><a href={`tel:${digits(practice.phone)}`}>{t.prep.call(practice.phone)}</a></li>,
    <li key="relay"><a href="tel:711">{t.needs.relay}</a></li>,
  ]
  const text = <li key="text"><a href={`sms:${digits(practice.text)}`}>{t.needs.text(practice.text)}</a></li>
  return (
    <footer className={cx('reach-foot', written && 'written')}>
      <h2 id="reach-h">{t.contact.title}</h2>
      <ul aria-labelledby="reach-h">
        {canSee('messages') && <li><a href={link('messages', 'new')}>{t.needs.messageTeam}</a></li>}
        {written ? [text, ...call] : [...call, text]}
        {canSee('choices') && <li><a href={link('choices', 'needs')}>{t.needs.set}</a></li>}
      </ul>
      <ReportProblem route={route} item={item} />
    </footer>
  )
}

/** The same on the sign-in page, for anyone who can't get in at all. */
export function SignInHelp() {
  const { practice } = useConfig()
  const { t } = useT()
  return (
    <section className="signin-help">
      <h2>{t.report.stuck}</h2>
      <ul>
        <li><a href={`sms:${digits(practice.text)}`}>{t.needs.text(practice.text)}</a></li>
        <li><a href={`tel:${digits(practice.phone)}`}>{t.prep.call(practice.phone)}</a></li>
        <li><a href="tel:711">{t.needs.relay}</a></li>
      </ul>
    </section>
  )
}
