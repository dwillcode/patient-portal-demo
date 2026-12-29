import { useEffect, useRef, useState, type ReactNode } from 'react'
import { check, DAY_NAMES, DAYS, DEFAULT_CONFIG, FEATURES, MAX_NAME, MAX_NOTICE, noticeShows, PALETTES, sameConfig, tidyPhone, today, type Day, type Hours, type PortalConfig } from '../config/schema'
import { Reveal } from '../components/Reveal'
import { changes, FEATURE_INFO, PALETTE_NAMES } from './changes'
import { staffName, type Staff } from './staff'
import { canPublish, discard, edit, MAX_REASON, publish, resetDemo, restore, send, sendBack, useAdmin } from './store'

function Head({ title, children }: { title: string; children: ReactNode }) {
  return <header className="page-head"><div><h1 id="page-title" tabIndex={-1}>{title}</h1><p className="lead">{children}</p></div></header>
}

/** The settings on screen (the draft if there is one) and a way to change them. */
function useSettings(user: Staff) {
  const { published, draft } = useAdmin()
  const [failed, setFailed] = useState('')
  const config = draft?.config ?? published
  const problems = check(config)
  const save = (fn: (c: PortalConfig) => PortalConfig) => setFailed(edit(user, fn))
  const error = (field: string) => problems.find(p => p.field === field)?.text ?? ''
  return { config, save, error, failed: failed && <p className="error" role="alert">{failed}</p> }
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error: string; children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const by = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="muted small" id={`${id}-hint`}>{hint}</p>}
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': by || undefined })}
      <Reveal>{error && <p className="error" id={`${id}-err`}>{error}</p>}</Reveal>
    </div>
  )
}

export function Practice({ user }: { user: Staff }) {
  const { config, save, error, failed } = useSettings(user)
  const p = config.practice
  const set = (v: Partial<PortalConfig['practice']>) => save(c => ({ ...c, practice: { ...c.practice, ...v } }))
  const setDay = (d: Day, h: Hours | null) => save(c => ({ ...c, practice: { ...c.practice, hours: { ...c.practice.hours, [d]: h } } }))
  return (
    <>
      <Head title="Practice details">What patients see when they sign in and when they need to reach you.</Head>
      <Reveal>{failed}</Reveal>
      <section className="card">
        <h2>Name and contact</h2>
        <Field id="name" label="Practice name" error={error('name')}>{a => <input {...a} maxLength={MAX_NAME} value={p.name} onChange={e => set({ name: e.target.value })} />}</Field>
        <div className="fields">
          <Field id="phone" label="Main phone" error={error('phone')}>{a => <input {...a} type="tel" maxLength={30} value={p.phone} onChange={e => set({ phone: e.target.value })} onBlur={() => { if (tidyPhone(p.phone) !== p.phone) set({ phone: tidyPhone(p.phone) }) }} />}</Field>
          <Field id="text" label="Text number" error={error('text')}>{a => <input {...a} type="tel" maxLength={30} value={p.text} onChange={e => set({ text: e.target.value })} onBlur={() => { if (tidyPhone(p.text) !== p.text) set({ text: tidyPhone(p.text) }) }} />}</Field>
        </div>
      </section>
      <section className="card">
        <h2 id="hours-h">Phone hours</h2>
        <p className="muted small">When someone answers the phone. Shown with your phone number.</p>
        <Reveal>{error('hours') && <p className="error">{error('hours')}</p>}</Reveal>
        <ul className="hours" aria-labelledby="hours-h">
          {DAYS.map(d => {
            const h = p.hours[d], err = error(`hours-${d}`)
            return (
              <li key={d}>
                <label className="checkline"><input type="checkbox" name={`open-${d}`} checked={!!h} onChange={e => setDay(d, e.target.checked ? { open: '08:00', close: '17:00' } : null)} /><span>{DAY_NAMES[d]}</span></label>
                {h ? (
                  <span className="times">
                    <input type="time" aria-label={`${DAY_NAMES[d]}, opens`} aria-invalid={!!err} aria-describedby={err ? `hours-${d}-err` : undefined} value={h.open} onChange={e => setDay(d, { ...h, open: e.target.value })} />
                    <span>to</span>
                    <input type="time" aria-label={`${DAY_NAMES[d]}, closes`} aria-invalid={!!err} aria-describedby={err ? `hours-${d}-err` : undefined} value={h.close} onChange={e => setDay(d, { ...h, close: e.target.value })} />
                  </span>
                ) : <span className="muted">Closed</span>}
                <Reveal>{err && <p className="error" id={`hours-${d}-err`}>{err}</p>}</Reveal>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="card">
        <fieldset className="swatches">
          <legend><h2>Color set</h2></legend>
          <p className="muted small">Each set is tested to be easy to read, in light, dark and high contrast.</p>
          <div className="swatch-grid">
            {PALETTES.map(k => (
              <label key={k} className="persona">
                <input type="radio" name="palette" value={k} checked={p.palette === k} onChange={() => set({ palette: k })} />
                <span className="swatch"><span className={`chips ${k}`} aria-hidden="true"><i /><i /><i /></span>{PALETTE_NAMES[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>
    </>
  )
}

export function Features({ user }: { user: Staff }) {
  const { config, save, failed } = useSettings(user)
  return (
    <>
      <Head title="Features">Turn parts of the portal on or off for every patient.</Head>
      <Reveal>{failed}</Reveal>
      <section className="card">
        <ul className="list switches">
          {FEATURES.map(k => (
            <li key={k}>
              <span><strong id={`f-${k}`}>{FEATURE_INFO[k].name}</strong><br /><span className="muted small" id={`f-${k}-d`}>When off: {FEATURE_INFO[k].off}</span></span>
              <label className="switch"><input type="checkbox" role="switch" name={k} aria-labelledby={`f-${k}`} aria-describedby={`f-${k}-d`} checked={config.features[k]} onChange={e => save(c => ({ ...c, features: { ...c.features, [k]: e.target.checked } }))} /><span aria-hidden="true">{config.features[k] ? 'On' : 'Off'}</span></label>
            </li>
          ))}
        </ul>
        <p className="muted small">If a patient is using a page when you turn it off, it stays open until they leave it, so they don't lose what they're typing.</p>
      </section>
    </>
  )
}

export function Notices({ user }: { user: Staff }) {
  const { config, save, error, failed } = useSettings(user)
  const n = config.notice
  const set = (v: Partial<PortalConfig['notice']>) => save(c => ({ ...c, notice: { ...c.notice, ...v } }))
  const ok = n.on && !check(config).some(p => p.section === 'notices')
  return (
    <>
      <Head title="Notices">One short message at the top of the portal, such as a holiday closure.</Head>
      <Reveal>{failed}</Reveal>
      <section className="card">
        <label className="checkline"><input type="checkbox" name="notice-on" checked={n.on} onChange={e => set({ on: e.target.checked })} /><span>Show a notice</span></label>
        <Field id="en" label="Notice in English" hint={`Up to ${MAX_NOTICE} characters. Don't include anything about a patient.`} error={error('en')}>{a => <textarea {...a} rows={3} maxLength={MAX_NOTICE} value={n.en} onChange={e => set({ en: e.target.value })} />}</Field>
        <Field id="es" label="Notice in Spanish" hint={config.features.spanish ? 'Needed while Spanish is on. Have a qualified translator check it.' : 'Not needed while Spanish is off.'} error={error('es')}>{a => <textarea {...a} rows={3} maxLength={MAX_NOTICE} lang="es" value={n.es} onChange={e => set({ es: e.target.value })} />}</Field>
        <div className="fields">
          <Field id="from" label="First day" error={error('from')}>{a => <input {...a} type="date" value={n.from} onChange={e => set({ from: e.target.value })} />}</Field>
          <Field id="to" label="Last day" error={error('to')}>{a => <input {...a} type="date" value={n.to} onChange={e => set({ to: e.target.value })} />}</Field>
        </div>
        <Reveal>{ok && <p className="prep-note info">{noticeShows(n) ? 'Once published, patients see this today.' : n.to < today() ? 'The last day has passed, so patients won\'t see this.' : 'Once published, patients see this starting on the first day.'}</p>}</Reveal>
        <p className="muted small">The 911 notice always stays on screen, whatever you write here.</p>
      </section>
    </>
  )
}

function ChangeList({ before, after }: { before: PortalConfig; after: PortalConfig }) {
  return (
    <dl className="changes">
      {changes(before, after).map(c => (
        <div key={c.label}><dt>{c.label}</dt><dd><span className="was"><span className="k">Before</span> {c.before}</span><span className="now"><span className="k">After</span> {c.after}</span></dd></div>
      ))}
    </dl>
  )
}

function Reason({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (s: string) => void }) {
  return <div className="field"><label htmlFor={id}>{label}</label><textarea id={id} rows={2} maxLength={MAX_REASON} required value={value} onChange={e => onChange(e.target.value)} /></div>
}

/** A button that asks once more before it does something that can't be undone. */
function Confirm({ label, ask, yes, onYes }: { label: string; ask: string; yes: string; onYes: () => void }) {
  const [asking, setAsking] = useState(false)
  const first = useRef<HTMLButtonElement>(null), no = useRef<HTMLButtonElement>(null)
  const used = useRef(false)
  useEffect(() => { if (asking) { used.current = true; no.current?.focus() } else if (used.current) first.current?.focus() }, [asking])
  return asking
    ? <div className="confirm" role="group" aria-label={ask}><span>{ask}</span><button className="btn danger sm" onClick={() => { setAsking(false); onYes() }}>{yes}</button><button ref={no} className="btn ghost sm" onClick={() => setAsking(false)}>Keep it</button></div>
    : <button ref={first} className="btn ghost sm" onClick={() => setAsking(true)}>{label}</button>
}

export function Review({ user }: { user: Staff }) {
  const { published, draft } = useAdmin()
  const [reason, setReason] = useState(draft?.reason ?? '')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const act = (result: string, message: string) => {
    setError(result); setDone(result ? '' : message)
    if (!result) { setNote(''); document.getElementById('page-title')?.focus() }
  }
  const problems = draft ? check(draft.config) : []
  const sent = draft?.status === 'submitted'
  const mine = !!draft && user.role === 'Approver' && draft.editors.includes(user.id)
  return (
    <>
      <Head title="Review and publish">Patients see changes only after an approver publishes them.</Head>
      <p role="status" className={done ? 'notice' : 'sr'}>{done}</p>
      <Reveal>{error && <p className="error" role="alert">{error}</p>}</Reveal>
      {!draft ? <section className="card"><p>There's nothing to review. The live settings match what you see on the other pages.</p></section> : (
        <>
          {draft.note && <section className="prep-note warn"><p><strong>Sent back by an approver:</strong> {draft.note}</p></section>}
          <section className="card">
            <div className="card-head"><h2>What changes</h2><span className={`badge ${sent ? 'warn' : 'info'}`}>{sent ? 'Waiting for approval' : 'Draft'}</span></div>
            <ChangeList before={published} after={draft.config} />
            <p className="muted small">Changed by {draft.editors.map(staffName).join(' and ')}.{sent && ` Sent by ${staffName(draft.sentBy)}.`}</p>
          </section>
          {problems.length > 0 ? (
            <section className="error-box"><h2>Fix these first</h2><ul>{problems.map(p => <li key={p.field}><a href={`#${p.section}`}>{p.text}</a></li>)}</ul></section>
          ) : (
            <section className="card">
              {sent ? <><h2>Reason</h2><p>{draft.reason}</p></> : <Reason id="reason" label="Why are you making these changes?" value={reason} onChange={setReason} />}
              {canPublish(user, draft) && (
                <>
                  <p>{mine ? "You made some of these changes yourself. History will show that no second person checked them." : draft.sentBy === user.id ? 'Check the changes above before you publish them.' : `${staffName(draft.sentBy)} is asking you to approve this.`}</p>
                  <button className="btn primary" onClick={() => act(publish(user, draft.id, reason), 'Published. Patients see the new settings now.')}>Publish to patients</button>
                </>
              )}
              {!sent && !canPublish(user, draft) && <button className="btn primary" onClick={() => act(send(user, draft.id, reason), 'Sent for approval.')}>Send for approval</button>}
              {sent && user.role === 'Editor' && <p>An approver needs to publish this. You can still change it, which takes it back to a draft.</p>}
            </section>
          )}
          {sent && user.role === 'Approver' && (
            <section className="card">
              <Reason id="note" label="Or send it back. What needs to change?" value={note} onChange={setNote} />
              <button className="btn ghost" onClick={() => act(sendBack(user, draft.id, note), 'Sent back.')}>Send back</button>
            </section>
          )}
          <Confirm label="Discard these changes" ask="Discard every change in this draft?" yes="Yes, discard" onYes={() => act(discard(), 'Draft discarded.')} />
        </>
      )}
    </>
  )
}

export function History({ user }: { user: Staff }) {
  const { published, draft, history } = useAdmin()
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const bring = (rev: number) => { const r = restore(user, rev); setError(r); if (!r) location.hash = 'review' }
  const versions = [...history].reverse()
  const button = (rev: number, config: PortalConfig, label: string) => sameConfig(config, published) ? <span className="badge good">Same as live</span>
    : draft ? <Confirm label={`Restore ${label}`} ask="This replaces the draft you have now. Continue?" yes="Yes, replace it" onYes={() => bring(rev)} />
      : <button className="btn ghost sm" onClick={() => bring(rev)}>Restore {label}</button>
  return (
    <>
      <Head title="History">Every version patients have seen. Restoring one makes a new draft, so nothing is erased.</Head>
      <p role="status" className={done ? 'notice' : 'sr'}>{done}</p>
      <Reveal>{error && <p className="error" role="alert">{error}</p>}</Reveal>
      {versions.map((v, i) => (
        <section className="card" key={v.rev}>
          <div className="card-head"><h2>Version {v.rev}</h2>{button(v.rev, v.config, `version ${v.rev}`)}</div>
          <p>Published by <strong>{staffName(v.by)}</strong> on {new Date(v.at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.{v.sentBy && v.sentBy !== v.by && ` Sent by ${staffName(v.sentBy)}.`}</p>
          {v.noSecondCheck && <p><span className="badge warn">Published without a second person</span></p>}
          <p><strong>Reason:</strong> {v.reason}</p>
          <ChangeList before={versions[i + 1]?.config ?? DEFAULT_CONFIG} after={v.config} />
        </section>
      ))}
      <section className="card"><div className="card-head"><h2>Original settings</h2>{button(0, DEFAULT_CONFIG, 'the original settings')}</div><p className="muted">What the portal used before any changes.</p></section>
      <section className="card">
        <h2>Reset the demo</h2>
        <p>Puts the original settings back right away, and clears the draft and this history. A real portal wouldn't have this.</p>
        <Confirm label="Reset the demo" ask="Clear all settings, the draft and the history?" yes="Yes, reset" onYes={() => { const r = resetDemo(); setError(r); setDone(r ? '' : 'The demo is back to its original settings.') }} />
      </section>
    </>
  )
}

const FIXED: [string, string][] = [
  ['911 notices', 'Patients must always see what to do in an emergency.'],
  ['AI accuracy notice and urgent word check', 'Patients need to know AI can be wrong, and urgent words must always stop it.'],
  ['Two-step sign-in and automatic sign-out', 'They protect health records if a password is stolen or a device is left open.'],
  ['Activity log', 'It records who opened which record. Turning it off would hide misuse.'],
  ['Secure messages and the main phone number', 'Patients always need a way to reach you. You can change the number but not remove it.'],
  ['Report an accessibility problem', 'Someone the portal shuts out always needs a way to say so.'],
  ['Teen privacy rules', 'These depend on state law. A later version could offer reviewed choices.'],
]
export function AlwaysOn(_: { user: Staff }) {
  return (
    <>
      <Head title="Always on">These protect patients, so nobody can turn them off here.</Head>
      <section className="card"><dl className="fixed">{FIXED.map(([k, why]) => <div key={k}><dt>{k}</dt><dd>{why}</dd></div>)}</dl></section>
    </>
  )
}
