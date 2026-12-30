import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Source } from '../assistant/assistant'
import { ANSWERS, checkPick, screen, type AnswerId, type Reply } from '../assistant/helper'
import type { Urgent } from '../assistant/guard'
import { simulatedAssistant as assistant } from '../assistant/simulated'
import { owedBy, sum } from '../bills'
import { AskPractice } from '../components/AskPractice'
import { ReachPractice } from '../components/Reach'
import { NameIn } from '../components/PersonLink'
import { providerById } from '../components/Provider'
import { Terms, TermScope, useDefinition } from '../components/Terms'
import { Badge, PageHead } from '../components/ui'
import { UrgentNotice } from '../components/UrgentNotice'
import { wholeCare } from '../choices'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { fmtDay, fmtTime, money } from '../lib'
import { link } from '../nav'
import { cleanText } from '../security/sanitize'
import { usePortal } from '../store'

const MAX = 200
export interface Asked { id: string; q: string; reply: Reply }

/** Which answers this account can have on this record: only parts it can open, and features that are on. */
function useOffered(): AnswerId[] {
  const { canSee, access, self } = usePortal()
  const { features } = useConfig()
  const can: Record<AnswerId, boolean> = {
    visit: canSee('appointments'), book: canSee('appointments'), move: canSee('appointments'),
    checkin: features.checkIn && wholeCare(access), results: canSee('results'), refill: canSee('medications'),
    owe: canSee('billing'), pay: canSee('billing') && features.payments, copy: canSee('record'), who: self, write: canSee('messages'), text: true, interpreter: true,
  }
  return ANSWERS.filter(a => can[a])
}

/** Writes an answer from the open record when it's shown, so it's never out of date. */
function Answer({ id }: { id: AnswerId }) {
  const { appointments, statements, who, persona } = usePortal()
  const { practice, features } = useConfig()
  const { t, td } = useT()
  const x = t.helper, a = x.answers
  const next = appointments.filter(v => v.status === 'Upcoming').sort((p, q) => p.start.localeCompare(q.start))[0]
  const due = sum(owedBy(persona.user.id, statements))
  const book = features.booking ? { href: link('appointments', 'new'), cta: t.cta.bookVisit } : { href: link('appointments'), cta: x.go(t.routes.appointments) }
  const page = (r: keyof typeof t.routes & string, item?: string) => ({ href: link(r, item), cta: x.go(t.routes[r]) })
  const say: Record<AnswerId, { text: string; href: string; cta: string }> = {
    visit: next ? { text: a.visit(td(next.type), td(providerById(next.providerId)!.name), fmtDay(next.start), fmtTime(next.start)), href: link('appointments', next.id), cta: t.cta.viewVisit } : { text: a.noVisit(who), ...book },
    book: { text: features.booking ? a.book(practice.phone) : a.callToBook(practice.phone), ...book },
    move: { text: features.booking ? a.move : a.callToBook(practice.phone), ...page('appointments') },
    checkin: { text: a.checkin, ...page('appointments') },
    results: { text: a.results(who), ...page('results') },
    refill: { text: a.refill, ...page('medications') },
    owe: { text: due ? a.owe(money(due)) : a.oweNothing, ...page('billing') },
    pay: { text: a.pay, href: link('billing', 'pay'), cta: t.menu.tasks.pay[0] },
    copy: { text: a.copy, href: link('record', 'download'), cta: t.menu.tasks.download[0] },
    who: { text: a.who, href: link('choices', 'sharing'), cta: t.menu.tasks.who[0] },
    write: { text: a.write, href: link('messages', 'new'), cta: t.menu.tasks.write[0] },
    interpreter: { text: a.interpreter, href: link('choices', 'needs'), cta: t.needs.set },
    text: { text: a.text, ...page('settings') },
  }
  const s = say[id]
  return <><p><NameIn text={s.text} /></p><p><a className="btn primary sm" href={s.href}>{s.cta}</a></p></>
}

function Word({ id }: { id: string }) {
  const { term, def } = useDefinition()(id)
  const { t } = useT()
  return <><p><strong>{term}:</strong> {def}</p><p><a className="btn ghost sm" href={link('glossary')}>{t.helper.go(t.routes.glossary)}</a></p></>
}

/** #helper: a set list of questions about using the portal, behind the same rules as visit preparation. */
export function Helper() {
  const { data, who, canSee, asked: list, setAsked: setList, askText: text, setAskText: setText, log } = usePortal()
  const { t, lang } = useT()
  const { practice } = useConfig()
  const x = t.helper
  const offered = useOffered()
  const pcp = data.patient.pcpId
  const [stop, setStop] = useState<Urgent>(null)
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef<HTMLHeadingElement>(null)
  const move = useRef(false)
  // The new answer takes focus, so it's read out and on screen wherever the question was asked from.
  useEffect(() => { if (move.current) { move.current = false; latest.current?.focus() } }, [list])

  const ask = async (said: string) => {
    const q = cleanText(said, MAX).trim()
    if (!q) return
    const sources: Source[] = canSee('medications') ? data.medications.map(m => ({ id: `medication/${m.id}`, kind: 'medicine' as const, name: m.name })) : []
    const first = screen(q, sources, lang)
    if (first?.kind === 'urgent') { setStop(first.what); log('URGENT_NOTICE_SHOWN', 'helper'); return }
    setStop(null)
    const reply = first ?? checkPick(await assistant.pick(q), offered)
    // What was asked is never logged, only which kind of answer it got.
    log('HELPER_ASKED', `helper/${reply.kind === 'answer' ? reply.id : reply.kind}`)
    move.current = true
    setList(l => [{ id: `${Date.now()}-${l.length}`, q, reply }, ...l].slice(0, 10))
    setText('')
  }
  const again = () => { input.current?.focus() }
  const card = (e: Asked, first: boolean) => (
    <TermScope key={e.id}><section className="card answer" data-reply={e.reply.kind}>
      {first ? <h2 ref={latest} tabIndex={-1}><span className="sr">{x.youAsked} </span><NameIn text={e.q} /></h2> : <h3><span className="sr">{x.youAsked} </span><NameIn text={e.q} /></h3>}
      {e.reply.kind === 'answer' && (offered.includes(e.reply.id) ? <Answer id={e.reply.id} /> : <p>{x.none}</p>)}
      {e.reply.kind === 'word' && <Word id={e.reply.id} />}
      {e.reply.kind === 'practice' && <AskPractice about={e.reply.about} providerId={pcp} />}
      {e.reply.kind === 'none' && <><p>{x.none}</p><p>{x.askPractice}</p><ReachPractice providerId={pcp} /></>}
      {first && <button type="button" className="link-btn" onClick={again}>{x.again}</button>}
    </section></TermScope>
  )
  return (
    <div className="prep helper">
      <PageHead title={x.title} lead={<NameIn text={x.lead(who)} />} action={<Badge tone="info"><Terms text={t.prep.simulated} /></Badge>} />
      <TermScope><section className="prep-notices" aria-label={t.prep.notices}>
        <div className="prep-note warn" data-notice="accuracy"><p><strong><Terms text={t.prep.accuracyH} /></strong> <NameIn text={x.accuracy(who)} /></p></div>
        <div className="prep-note bad" data-notice="emergency"><p><strong>{t.prep.emergencyH}</strong> {t.prep.emergency}</p></div>
        <p className="muted small"><Terms text={x.simulatedNote} /></p>
      </section></TermScope>
      <section className="card">
        <h2>{x.askH}</h2>
        <form className="say" onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(text) }}>
          <label>{x.label}<input ref={input} name="ask" autoComplete="off" maxLength={MAX} value={text} aria-describedby="ask-hint" onChange={e => { setText(e.target.value); setStop(null) }} /></label>
          <button className="btn primary">{x.ask}</button>
        </form>
        <p id="ask-hint" className="muted small">{x.hint}</p>
        {stop && <UrgentNotice kind={stop} body={stop === 'crisis' ? t.video.crisisBody : x.urgentBody} onChange={() => { setStop(null); again() }} />}
      </section>
      {list[0] && card(list[0], true)}
      <section className="card">
        <h2>{x.examplesH}</h2>
        <ul className="ask-list" role="list">
          {offered.map(id => <li key={id}><button type="button" className="btn ghost sm" data-ask={id} onClick={() => { void ask(x.questions[id](who)) }}>{x.questions[id](who)}</button></li>)}
          <li><button type="button" className="btn ghost sm" data-ask="word" onClick={() => { void ask(x.wordQuestion) }}>{x.wordQuestion}</button></li>
        </ul>
        <p className="muted small">{x.cant(practice.phone)}</p>
      </section>
      {list.length > 1 && <section aria-labelledby="earlier"><h2 id="earlier">{x.earlier}</h2>{list.slice(1).map(e => card(e, false))}</section>}
    </div>
  )
}
