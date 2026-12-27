import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { providers } from '../data/patient'
import { usePortal } from '../store'
import { Badge, Card, PageHead } from '../components/ui'
import { cx, fmtDateTime, nowStamp } from '../lib'
import { checkAttachment, cleanText, MAX_MESSAGE_LENGTH, validateMessage } from '../security/sanitize'
import { loadDraft, saveDraft } from '../security/vault'

const providerName = (id: string) => providers.find(p => p.id === id)?.name ?? id

/** Messages from 'patient' were sent by the account holder; on someone else's record, say on whose behalf. */
function useSender() {
  const { persona, self, data } = usePortal()
  return (id: string) => (id === 'patient' ? (self ? persona.user.name : `${persona.user.name} for ${data.patient.preferred}`) : providerName(id))
}

export function Messages() {
  const { threads, setThreads, log, self, data } = usePortal()
  const name = useSender()
  const [openId, setOpenId] = useState<string>('')
  const [composing, setComposing] = useState(false)
  const thread = threads.find(t => t.id === openId)

  const open = (id: string) => {
    setComposing(false)
    setOpenId(id)
    setThreads(ts => ts.map(t => (t.id === id ? { ...t, unread: false } : t)))
    log('VIEW', `message-thread/${id}`)
  }

  return (
    <>
      <PageHead
        title="Messages"
        lead={self
          ? 'Secure messages with your care team. For an emergency, call 911. For anything urgent, call the clinic.'
          : `Secure messages with ${data.patient.preferred}'s care team. What you send is signed with your name, on ${data.patient.preferred}'s behalf. For an emergency, call 911.`}
        action={<button className="btn primary" onClick={() => { setComposing(true); setOpenId('') }}>New message</button>}
      />
      <div className="inbox">
        <Card className="threads" title="Inbox">
          <ul>
            {threads.map(t => (
              <li key={t.id}>
                <button className={cx('thread-btn', t.id === openId && 'on', t.unread && 'unread')} onClick={() => open(t.id)} aria-current={t.id === openId}>
                  <span className="t-from">{name(t.providerId)} {t.unread && <Badge tone="info">New</Badge>}</span>
                  <span className="t-sub">{t.subject}</span>
                  <span className="t-when">{fmtDateTime(t.messages.at(-1)!.at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <div className="reader">
          {composing ? <Compose onSent={id => { setComposing(false); setOpenId(id) }} /> : thread ? (
            <Card title={thread.subject}>
              <ol className="convo">
                {thread.messages.map(m => (
                  <li key={m.id} className={cx('bubble', m.from === 'patient' && 'mine')}>
                    <span className="b-meta">{name(m.from)} · {fmtDateTime(m.at)}</span>
                    {/* Rendered as text, never as HTML */}
                    <p>{m.body}</p>
                  </li>
                ))}
              </ol>
              <Reply threadId={thread.id} />
            </Card>
          ) : (
            <Card><p className="empty">Choose a conversation, or start a new message.</p></Card>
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
  const [body, setBody] = useEncryptedDraft(`reply-${threadId}`)
  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = cleanText(body).trim()
    if (text.length < 2) return
    setThreads(ts => ts.map(t => (t.id === threadId ? { ...t, messages: [...t.messages, { id: `m${Date.now()}`, from: 'patient', at: nowStamp(), body: text }] } : t)))
    log('MESSAGE_SENT', `message-thread/${threadId}`)
    setBody('')
    toast('Sent. Your care team usually replies within 1 business day.')
  }
  return (
    <form className="reply" onSubmit={send}>
      <label htmlFor={`r-${threadId}`} className="sr">Reply</label>
      <textarea id={`r-${threadId}`} rows={3} placeholder="Write a reply" maxLength={MAX_MESSAGE_LENGTH} value={body} onChange={e => setBody(e.target.value)} />
      <div className="row between">
        <span className="muted small">Drafts are saved encrypted on this device until you sign out.</span>
        <button className="btn primary" disabled={cleanText(body).trim().length < 2}>Send reply</button>
      </div>
    </form>
  )
}

function Compose({ onSent }: { onSent: (id: string) => void }) {
  const { setThreads, log, toast } = usePortal()
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState('')
  const { recordId } = usePortal()
  const [body, setBody] = useEncryptedDraft(`compose-${recordId}`)
  const [file, setFile] = useState<{ name: string; size: number } | null>(null)
  const [fileErr, setFileErr] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const FIELD_ERRORS: Record<string, string[]> = { recipient: ['Choose who'], subject: ['Add a subject'], message: ['Write a message', 'Keep the message'] }
  const bad = (field: string) => errors.some(e => FIELD_ERRORS[field].some(p => e.startsWith(p))) || undefined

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
    const text = cleanText(body).trim() + (file ? `\n\n[Attached: ${file.name}]` : '')
    setThreads(ts => [{ id, providerId: to, subject: cleanText(subject, 120).trim(), unread: false, messages: [{ id: `m${Date.now()}`, from: 'patient', at: nowStamp(), body: text }] }, ...ts])
    log('MESSAGE_SENT', `message-thread/${id}`)
    setBody('')
    toast('Sent. Your care team usually replies within 1 business day.')
    onSent(id)
  }

  return (
    <form className="card form" onSubmit={send} noValidate>
      <div className="card-head"><h2>New message</h2></div>
      {errors.length > 0 && (
        <div className="error-box" role="alert"><strong>Please fix these:</strong><ul>{errors.map(e => <li key={e}>{e}</li>)}</ul></div>
      )}
      <label>To
        <select value={to} onChange={e => setTo(e.target.value)} aria-invalid={bad('recipient')}>
          <option value="">Choose a recipient</option>
          {providers.map(p => <option key={p.id} value={p.id}>{p.name} · {p.role}</option>)}
        </select>
      </label>
      <label>Subject<input value={subject} maxLength={120} onChange={e => setSubject(e.target.value)} aria-invalid={bad('subject')} /></label>
      <label>Message
        <textarea rows={6} maxLength={MAX_MESSAGE_LENGTH} value={body} onChange={e => setBody(e.target.value)} aria-invalid={bad('message')} />
        <span className="muted small">{body.length}/{MAX_MESSAGE_LENGTH} · saved encrypted on this device until you sign out</span>
      </label>
      <div className="attach">
        <label className="btn ghost sm file-btn">Attach a file<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick} /></label>
        <span className="muted small">{file ? `${file.name} (${Math.ceil(file.size / 1024)} KB). Demo files never leave your browser.` : 'PDF, JPG or PNG, up to 5 MB'}</span>
        {fileErr && <p className="error" role="alert">{fileErr}</p>}
      </div>
      <div className="row"><button className="btn primary">Send message</button></div>
    </form>
  )
}
