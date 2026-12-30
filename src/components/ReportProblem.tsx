import { useEffect, useRef, useState, type FormEvent } from 'react'
import { urgent, type Urgent } from '../assistant/guard'
import { writtenOf, useChoices } from '../choices'
import type { Section } from '../data/households'
import { useT } from '../i18n'
import { useFormFocus } from '../formFocus'
import { cleanText } from '../security/clean'
import { usePortal } from '../store'
import { Reveal } from './Reveal'
import { UrgentNotice } from './UrgentNotice'

const MAX = 500
type Reply = 'text' | 'message' | 'none'

/**
 * "Report an accessibility problem", at the end of every page. It opens in
 * place, so nobody loses what they were doing. It notes the page's name and
 * nothing else about it, and the words typed never reach the access log.
 */
export function ReportProblem({ route, item }: { route: Section; item: string }) {
  const { canSee, persona, log } = usePortal()
  const { t } = useT()
  const x = t.report
  const written = writtenOf(useChoices(), persona.user.id)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<Section>(route)
  const [what, setWhat] = useState(''), [uses, setUses] = useState('')
  const [reply, setReply] = useState<Reply>('text')
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState<Urgent>(null)
  const [sent, setSent] = useState<{ page: Section; reply: Reply } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null), done = useRef<HTMLHeadingElement>(null)

  // The page is the one it was opened on, until something is typed or it's sent.
  const untouched = !what && !uses
  useEffect(() => { if (untouched) setPage(route) }, [route]) // eslint-disable-line react-hooks/exhaustive-deps
  // The menu's search opens it here.
  const asked = route === 'settings' && item === 'report'
  useEffect(() => { if (asked) { setOpen(true); setSent(null) } }, [asked])
  const form = useFormFocus(open && !sent)
  useEffect(() => { if (sent) done.current?.focus() }, [sent])

  const pages = (Object.keys(t.routes) as Section[]).filter(p => p === page || canSee(p))
  const canMessage = canSee('messages')
  const how: Reply = reply === 'message' && !canMessage ? 'text' : reply
  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = cleanText(what, MAX).trim()
    if (!text) { setError(true); box.current?.focus(); return }
    // Someone in danger sees what to do first. Sending again carries on, in case the words meant something else.
    const kind = urgent(`${text} ${uses}`)
    if (kind && !notice) { setNotice(kind); log('URGENT_NOTICE_SHOWN', 'accessibility-report'); return }
    log('ACCESS_PROBLEM_REPORTED', `page/${page}`)
    setSent({ page, reply: how })
    setWhat(''); setUses(''); setNotice(null); setError(false)
  }
  return (
    <div className="report">
      <button type="button" className="btn ghost sm" aria-expanded={open} onClick={() => { setOpen(o => !o); if (sent) { setSent(null); setPage(route) } }}>{x.open}</button>
      <Reveal>{open && (sent ? (
        <div className="report-box">
          <h3 ref={done} tabIndex={-1}>{x.thanks}</h3>
          <p>{x.got(t.routes[sent.page])} {x.next[sent.reply]}</p>
          <p className="muted small"><strong>{x.simulated}</strong> {x.simulatedBody}</p>
          <button type="button" className="btn ghost sm" onClick={() => { setOpen(false); setSent(null); setPage(route) }}>{x.close}</button>
        </div>
      ) : (
        <form ref={form} className="report-box" aria-labelledby="report-h" onSubmit={send} noValidate>
          <h3 id="report-h">{x.title}</h3>
          <p className="muted small"><strong>{x.simulated}</strong> {x.simulatedBody}</p>
          <label>{x.page}
            <select name="report-page" value={page} aria-describedby="report-page-hint" onChange={e => setPage(e.target.value as Section)}>
              {pages.map(p => <option key={p} value={p}>{t.routes[p]}</option>)}
            </select>
          </label>
          <p id="report-page-hint" className="muted small">{x.pageHint}</p>
          <label htmlFor="report-what">{x.what}</label>
          <p id="report-what-hint" className="muted small">{x.whatHint(MAX)}</p>
          <textarea id="report-what" ref={box} name="report-what" rows={4} maxLength={MAX} required value={what} aria-invalid={error || undefined} aria-describedby={error ? 'report-err report-what-hint' : 'report-what-hint'} onChange={e => { setWhat(e.target.value); setError(false); setNotice(null) }} />
          <Reveal>{error && <p id="report-err" className="error" role="alert">{x.need}</p>}</Reveal>
          <label>{x.uses} <span className="muted">{x.optional}</span>
            <input name="report-uses" maxLength={120} value={uses} onChange={e => { setUses(e.target.value); setNotice(null) }} />
          </label>
          <fieldset className="setting">
            <legend>{x.reply}</legend>
            {(['text', 'message', 'none'] as const).filter(k => k !== 'message' || canMessage).map(k => (
              <label key={k} className="checkline"><input type="radio" name="report-reply" value={k} checked={how === k} onChange={() => setReply(k)} /><span>{x.replies[k]}</span></label>
            ))}
            {written && <p className="muted small">{x.noCalls}</p>}
          </fieldset>
          {notice && <UrgentNotice kind={notice} body={notice === 'crisis' ? t.video.crisisBody : x.urgentBody}><p>{x.again}</p></UrgentNotice>}
          <button className="btn primary">{x.send}</button>
        </form>
      ))}</Reveal>
    </div>
  )
}
