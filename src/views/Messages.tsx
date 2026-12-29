import { WithStop } from '../guide/Guide'
import { ProviderName, ProviderPhoto, providerById } from '../components/Provider'
import { Terms } from '../components/Terms'
import { Reveal } from '../components/Reveal'
import { NameIn } from '../components/PersonLink'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { providers } from '../data/patient'
import { usePortal } from '../store'
import { Badge, Card, PageHead } from '../components/ui'
import { cx, fmtDateTime, nowStamp } from '../lib'
import { checkAttachment, cleanText, MAX_MESSAGE_LENGTH, validateMessage } from '../security/sanitize'
import { loadDraft, saveDraft } from '../security/vault'
import { td, useT } from '../i18n'
import { link, routeItem, useFocusItem } from '../nav'
import { useConfig } from '../config/live'
import type { FieldError } from '../security/sanitize'

const providerName = (id: string) => td(providers.find(p => p.id === id)?.name ?? id)

/** Messages from 'patient' were sent by the account holder; on someone else's record, say on whose behalf. */
function useSender() {
  const { persona, self, data } = usePortal()
  const { t } = useT()
  return (id: string, by?: string) => (id === 'patient' ? by && by !== persona.user.name ? t.msgs.senderFor(by, data.patient.preferred) : (self ? persona.user.name : t.msgs.senderFor(persona.user.name, data.patient.preferred)) : providerName(id))
}

export function Messages() {
  const { threads, setThreads, log, self, data } = usePortal()
  const { t, lang } = useT()
  const x = t.msgs
  const name = useSender()
  // A deep link (#messages/<id>) opens that conversation; #messages/new opens a new message.
  const [linked] = useState(() => { const id = routeItem(); return threads.some(th => th.id === id) ? id : '' })
  const [openId, setOpenId] = useState<string>(linked)
  const [startNew] = useState(() => /^new(-|$)/.test(routeItem()))
  const [composing, setComposing] = useState(startNew)
  const thread = threads.find(t => t.id === openId)
  useEffect(() => {
    if (!linked) return
    setThreads(ts => ts.map(th => (th.id === linked ? { ...th, unread: false } : th)))
    log('VIEW', `message-thread/${linked}`)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useFocusItem(linked || (startNew ? routeItem() : ''), !!linked || startNew)

  const open = (id: string) => {
    setComposing(false)
    setOpenId(id)
    setThreads(ts => ts.map(th => (th.id === id ? { ...th, unread: false } : th)))
    log('VIEW', `message-thread/${id}`)
  }

  return (
    <>
      <PageHead
        title={x.title}
        lead={<>{self ? x.leadSelf : <NameIn text={x.leadOther(data.patient.preferred)} />}{lang !== 'en' && x.originalLanguage ? <> {x.originalLanguage}</> : null}</>}
        action={<button className="btn primary" onClick={() => { setComposing(true); setOpenId('') }}>{x.new}</button>}
      />
      <div className="inbox">
        <Card className="threads" title={x.inbox}>
          <ul>
            {threads.map(th => (
              <li key={th.id}>
                <button className={cx('thread-btn', th.id === openId && 'on', th.unread && 'unread')} onClick={() => open(th.id)} aria-current={th.id === openId}>
                  <span className="t-from"><span className="prov"><ProviderPhoto id={th.providerId} />{name(th.providerId)}</span> {th.unread && <Badge tone="info">{x.newBadge}</Badge>}</span>
                  <span className="t-sub">{th.subject}</span>
                  <span className="t-when">{fmtDateTime(th.messages.at(-1)!.at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <div className="reader">
          {composing ? <Compose onSent={id => { setComposing(false); setOpenId(id) }} /> : thread ? (
            <Card title={thread.subject} item={thread.id}>
              <ol className="convo">
                {thread.messages.map(m => (
                  <li key={m.id} className={cx('bubble', m.from === 'patient' && 'mine')}>
                    <span className="b-meta">{m.from === 'patient' ? <NameIn text={name(m.from, m.by)} /> : <ProviderName id={m.from} />} · {fmtDateTime(m.at)}</span>
                    {/* Rendered as text, never as HTML */}
                    <p>{m.body}</p>
                  </li>
                ))}
              </ol>
              <Reply threadId={thread.id} />
            </Card>
          ) : (
            <Card><p className="empty">{x.choose}</p></Card>
          )}
        </div>
      </div>
    </>
  )
}

function useEncryptedDraft(key: string) {
  const [value, setValue] = useState('')
  const loaded = useRef(false)
  useEffect(() => {
    loaded.current = false
    let live = true
    loadDraft(key).then(v => { if (live) { setValue(v); loaded.current = true } })
    return () => { live = false }
  }, [key])
  useEffect(() => {
    if (!loaded.current) return
    const t = window.setTimeout(() => { saveDraft(key, value) }, 400)
    return () => window.clearTimeout(t)
  }, [key, value])
  return [value, setValue] as const
}

function Reply({ threadId }: { threadId: string }) {
  const { setThreads, log, toast } = usePortal()
  const { t } = useT()
  const [body, setBody] = useEncryptedDraft(`reply-${threadId}`)
  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = cleanText(body).trim()
    if (text.length < 2) return
    setThreads(ts => ts.map(th => (th.id === threadId ? { ...th, messages: [...th.messages, { id: `m${Date.now()}`, from: 'patient', at: nowStamp(), body: text }] } : th)))
    log('MESSAGE_SENT', `message-thread/${threadId}`)
    setBody('')
    toast(t.msgs.sent)
  }
  return (
    <form className="reply" onSubmit={send}>
      <label htmlFor={`r-${threadId}`} className="sr">{t.msgs.reply}</label>
      <textarea id={`r-${threadId}`} rows={3} placeholder={t.msgs.writeReply} maxLength={MAX_MESSAGE_LENGTH} value={body} onChange={e => setBody(e.target.value)} />
      <div className="row between">
        <span className="muted small">{t.msgs.drafts}</span>
        <button className="btn primary" disabled={cleanText(body).trim().length < 2}>{t.msgs.sendReply}</button>
      </div>
    </form>
  )
}

const TOPICS = ['sick', 'refill', 'results', 'bill', 'form', 'other'] as const
type Topic = (typeof TOPICS)[number]

function Compose({ onSent }: { onSent: (id: string) => void }) {
  const { setThreads, log, toast } = usePortal()
  const { t } = useT()
  const x = t.msgs
  // #messages/new-<provider> starts a message to that provider.
  const [to, setTo] = useState(() => { const id = routeItem().replace(/^new-?/, ''); return providers.some(p => p.id === id) ? id : '' })
  const [subject, setSubject] = useState('')
  const { recordId, data, canSee, savedNeeds } = usePortal()
  const { practice } = useConfig()
  const [topic, setTopic] = useState<Topic | ''>('')
  const suggest: Record<Topic, string> = { sick: 'nurse', refill: 'nurse', results: data.patient.pcpId, bill: 'billing', form: 'nurse', other: '' }
  const chosen = topic && providers.find(p => p.id === suggest[topic])
  const [body, setBody] = useEncryptedDraft(`compose-${recordId}`)
  const [file, setFile] = useState<{ name: string; size: number } | null>(null)
  const [fileErr, setFileErr] = useState('')
  const [errors, setErrors] = useState<FieldError[]>([])
  const bad = (field: FieldError['field']) => errors.some(e => e.field === field) || undefined

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const err = checkAttachment(f.name, f.type, f.size)
    if (err) { setFileErr(err); setFile(null); log('ATTACHMENT_REJECTED', 'attachment'); return }
    setFileErr(''); setFile({ name: f.name, size: f.size })
  }

  const send = (e: FormEvent) => {
    e.preventDefault()
    const errs = validateMessage({ to, subject, body })
    setErrors(errs)
    if (errs.length) return
    const id = `t${Date.now()}`
    const text = cleanText(body).trim() + (file ? `\n\n${x.attached(file.name)}` : '') + (savedNeeds.textOnly ? `\n\n${t.needs.signed}` : '')
    setThreads(ts => [{ id, providerId: to, subject: cleanText(subject, 120).trim(), unread: false, messages: [{ id: `m${Date.now()}`, from: 'patient', at: nowStamp(), body: text }] }, ...ts])
    log('MESSAGE_SENT', `message-thread/${id}`)
    setBody('')
    toast(x.sent)
    onSent(id)
  }

  return (
    <form className="card form" onSubmit={send} noValidate>
      <div className="card-head"><WithStop id="messages"><h2 data-item={/^new-/.test(routeItem()) ? routeItem() : 'new'} tabIndex={-1}>{x.new}</h2></WithStop></div>
      <Reveal>{errors.length > 0 && (
        <div className="error-box" role="alert"><strong>{x.fix}</strong><ul>{errors.map(e => <li key={e.text}>{e.text}</li>)}</ul></div>
      )}</Reveal>
      <p className="note"><strong>{x.first911}</strong> <Terms text={x.nobodyWatches} /></p>
      <label>{x.topic}
        <select name="topic" value={topic} onChange={e => { const k = e.target.value as Topic | ''; setTopic(k); if (k && suggest[k]) setTo(suggest[k]) }}>
          <option value="">{x.chooseTopic}</option>
          {TOPICS.map(k => <option key={k} value={k}>{x.topics[k]}</option>)}
        </select>
      </label>
      <div aria-live="polite" className="suggest">
        {topic === 'sick' && <p><Terms text={x.sickCall(practice.phone)} /></p>}
        {chosen && <p><NameIn text={x.suggested(td(chosen.name))} /></p>}
        {topic === 'other' && <p>{x.anyone}</p>}
        {topic === 'refill' && canSee('medications') && <p><a href={link('medications')}>{x.orRefill}</a></p>}
      </div>
      <label>{x.to}
        <select name="to" value={to} onChange={e => setTo(e.target.value)} aria-invalid={bad('recipient')}>
          <option value="">{x.chooseRecipient}</option>
          {providers.map(p => <option key={p.id} value={p.id}>{td(p.name)} · {td(p.role)}</option>)}
        </select>
      </label>
      <label>{x.subject}<input value={subject} maxLength={120} onChange={e => setSubject(e.target.value)} aria-invalid={bad('subject')} /></label>
      <label>{x.message}
        <textarea rows={6} maxLength={MAX_MESSAGE_LENGTH} value={body} onChange={e => setBody(e.target.value)} aria-invalid={bad('message')} />
        <span className="muted small">{x.counter(body.length, MAX_MESSAGE_LENGTH)}</span>
      </label>
      <div className="attach">
        <label className="btn ghost sm file-btn">{x.attach}<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick} /></label>
        <span className="muted small">{file ? x.fileInfo(file.name, Math.ceil(file.size / 1024)) : <Terms text={x.fileHint} />}</span>
        <Reveal>{fileErr && <p className="error" role="alert">{fileErr}</p>}</Reveal>
      </div>
      {savedNeeds.textOnly && <p className="muted small">{t.needs.sentWith}</p>}
      <div className="row"><button className="btn primary">{x.send}{to && <span className="sr">{t.team.messageTo(td(providerById(to)!.name))}</span>}</button></div>
    </form>
  )
}
