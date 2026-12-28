import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { FollowUpQuestion, RawLine, Section, Source } from '../assistant/assistant'
import { checkSources, practiceOnly, urgent, type Urgent } from '../assistant/guard'
import { examples, mistake, simulatedAssistant as assistant } from '../assistant/simulated'
import { Reveal, RevealList } from '../components/Reveal'
import { NameIn } from '../components/PersonLink'
import { ProviderPhoto, providerById } from '../components/Provider'
import { Badge, Card, PageHead } from '../components/ui'
import { type Appointment } from '../data/patient'
import { testName } from '../fhir/explain'
import type { LabResult } from '../fhir/results'
import { useConfig } from '../config/live'
import { useT, type Lang } from '../i18n'
import { fmtDate, fmtDay, fmtTime, nowStamp, num } from '../lib'
import { link } from '../nav'
import { cleanText, MAX_MESSAGE_LENGTH } from '../security/sanitize'
import { useMotionOK, usePortal } from '../store'

export interface PrepLine {
  id: string
  section: Section | 'mind'
  /** Empty when the patient wrote it. */
  source: string
  text: Record<Lang, string>
  edited?: boolean
}
const MAX_LINE = 200
const MAX_LINES = 14
const same = (s: string): Record<Lang, string> => ({ en: s, es: s })
const digits = (n: string) => n.replace(/\D/g, '')

/** What the open record holds that a list may point to. */
function useSources(visit: Appointment): Source[] {
  const { results, threads, data } = usePortal()
  return [
    ...results.observations.map(r => ({ id: `Observation/${r.id}`, kind: 'result' as const, name: r.name })),
    ...threads.map(th => ({ id: `message/${th.id}`, kind: 'message' as const, name: th.subject })),
    ...data.medications.map(m => ({ id: `medication/${m.id}`, kind: 'medicine' as const, name: m.name })),
    ...data.summary.careGaps.map((g, i) => ({ id: `reminder/${i}`, kind: 'reminder' as const, name: g.label })),
    { id: `visit/${visit.id}`, kind: 'visit' as const, name: visit.type },
  ]
}
const sourceLink = (s: Source) => {
  const id = s.id.split('/')[1]
  return s.kind === 'result' ? link('results', id) : s.kind === 'message' ? link('messages', id) : s.kind === 'medicine' ? link('medications', id)
    : s.kind === 'reminder' ? link('record') : link('appointments', id)
}

/** Always on screen, in every state. Fixed text, no close button. */
function Notices() {
  const { who } = usePortal()
  const { t } = useT()
  const x = t.prep
  return (
    <section className="prep-notices" aria-label={x.notices}>
      <div className="prep-note warn" data-notice="accuracy"><p><strong>{x.accuracyH}</strong> <NameIn text={x.accuracy(who)} /></p></div>
      <div className="prep-note bad" data-notice="emergency"><p><strong>{x.emergencyH}</strong> {x.emergency}</p></div>
    </section>
  )
}

/** Sends questions about a result or a medicine to the practice. */
function AskPractice({ about, providerId, children }: { about: 'result' | 'medicine'; providerId: string; children?: ReactNode }) {
  const { who } = usePortal()
  const { practice: clinic } = useConfig()
  const { t, td } = useT()
  const x = t.prep
  const doc = td(providerById(providerId)?.name)
  return (
    <div className="prep-note info" data-notice={about}>
      <p><strong>{about === 'result' ? x.practiceH : x.medicineH}</strong> <NameIn text={about === 'result' ? x.practice(who, doc, clinic.name, clinic.phone) : x.medicine(doc, clinic.name, clinic.phone)} /></p>
      <div className="row">
        <a className="btn ghost sm" href={link('messages', `new-${providerId}`)}>{x.message(doc)}</a>
        <a className="btn ghost sm" href={`tel:${digits(clinic.phone)}`}>{x.call(clinic.phone)}</a>
        {children}
      </div>
    </div>
  )
}

/** Appears at once, with no animation: nothing should delay a 911 message. */
function UrgentNotice({ kind, onChange }: { kind: NonNullable<Urgent>; onChange?: () => void }) {
  const { t } = useT()
  const { practice: clinic } = useConfig()
  const x = t.prep, crisis = kind === 'crisis'
  return (
    <div className="prep-note bad urgent" role="alert" data-notice={kind}>
      <p className="urgent-h"><strong>{crisis ? x.crisisH : x.urgentH}</strong></p>
      <p>{crisis ? x.crisisBody : x.urgentBody}</p>
      <div className="row">
        {crisis && <><a className="btn danger" href="tel:988">{x.call988}</a><a className="btn danger" href="sms:988">{x.text988}</a></>}
        <a className="btn danger" href="tel:911">{x.call911}</a><a className="btn danger" href="sms:911">{x.text911}</a>
      </div>
      <p>{x.urgentNot(clinic.name, clinic.phone)} <a href={`tel:${digits(clinic.phone)}`}>{x.call(clinic.phone)}</a></p>
      {onChange && <button type="button" className="btn ghost sm" onClick={onChange}>{x.change}</button>}
    </div>
  )
}

export function VisitPrep({ visit }: { visit: Appointment }) {
  const { who, self, data, persona, results, visitLists, setVisitLists, setThreads, log, toast } = usePortal()
  const { t, td, lang } = useT()
  const x = t.prep
  const sources = useSources(visit)
  const motion = useMotionOK()
  const [step, setStep] = useState(-1)
  const [announce, setAnnounce] = useState('')
  const [sentId, setSentId] = useState('')
  const [tooLong, setTooLong] = useState(false)
  const [caught, setCaught] = useState<RawLine | null>(null)
  const listHead = useRef<HTMLHeadingElement>(null)
  const sentHead = useRef<HTMLHeadingElement>(null)
  const live = useRef(true)
  const justMade = useRef(false)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  useEffect(() => { if (sentId) sentHead.current?.focus() }, [sentId])

  const lines = visitLists[visit.id]
  const setLines = (next?: PrepLine[]) => setVisitLists(all => { const { [visit.id]: _, ...rest } = all; return next ? { ...rest, [visit.id]: next } : rest })
  const doc = td(providerById(visit.providerId)?.name)

  const start = async () => {
    log('VISIT_LIST_STARTED', `appointment/${visit.id}`)
    const draft = assistant.draft(visit.id, sources)
    for (let i = 0; i < x.steps.length; i++) {
      setStep(i)
      await new Promise(r => setTimeout(r, motion ? 650 : 0))
      if (!live.current) return
    }
    const { kept } = checkSources(await draft, sources)
    if (!live.current) return
    setLines(kept.map((l, i) => ({ id: `ai-${i}`, ...l })))
    setStep(-1)
    setAnnounce(x.ready)
    justMade.current = true
  }
  // Focus moves to the finished list once it's on the page.
  useEffect(() => { if (justMade.current && listHead.current) { justMade.current = false; listHead.current.focus() } })

  const obs = (id: string) => results.observations.find(r => `Observation/${r.id}` === id)
  const reviewed = (r: LabResult) => results.reports.find(rep => rep.results.some(o => o.id === r.id))?.reviewedBy
  const amount = (r: LabResult) => `${num(r.value)}${r.unit ? ` ${r.unit}` : ''}`
  /** Result lines are written here, from the record: name, number and date, and nothing about what they mean. */
  const wording = (l: PrepLine): string => {
    const r = l.section === 'results' ? obs(l.source) : undefined
    if (!r) return l.text[lang]
    const earlier = results.observations.filter(o => o.loinc === r.loinc && o.date < r.date).sort((a, b) => b.date.localeCompare(a.date))[0]
    return `${testName(r)}: ${x.result(amount(r), fmtDate(r.date))}${earlier ? x.before(amount(earlier), fmtDate(earlier.date)) : ''}${reviewed(r) ? '' : ` ${x.unreviewed(doc)}`}`
  }

  const groups = (['results', 'talk', 'due', 'before', 'mind'] as const).map(s => ({ s, items: (lines ?? []).filter(l => l.section === s) })).filter(g => g.items.length)
  const add = (text: Record<Lang, string>) => {
    setLines([...(lines ?? []), { id: `me-${Date.now()}-${lines?.length}`, section: 'mind', source: '', text }])
    setAnnounce(x.added)
  }
  const remove = (id: string) => { setLines(lines!.filter(l => l.id !== id)); listHead.current?.focus() }

  const send = () => {
    const body = [
      x.label(persona.user.name, self ? undefined : data.patient.name),
      ...groups.map(g => `${x.sections[g.s]}\n${g.items.map(l => `- ${wording(l)}`).join('\n')}`),
    ].join('\n\n')
    if (body.length > MAX_MESSAGE_LENGTH) { setTooLong(true); return }
    const id = `t${Date.now()}`
    setThreads(ts => [{ id, providerId: visit.providerId, subject: x.subject(fmtDay(visit.start)), unread: false, messages: [{ id: `m${Date.now()}`, from: 'patient', at: nowStamp(), body: cleanText(body) }] }, ...ts])
    log('MESSAGE_SENT', `message-thread/${id}`)
    toast(t.msgs.sent)
    setLines()
    setSentId(id)
  }

  return (
    <div className="prep">
      <p className="prep-back"><a href={link('appointments', visit.id)}>{x.back}</a></p>
      <PageHead title={x.title(who)} lead={<NameIn text={x.lead(td(visit.type), doc, fmtDay(visit.start), fmtTime(visit.start))} />} action={<Badge tone="info">{x.simulated}</Badge>} />
      <Notices />
      <p className="muted small">{x.simulatedNote}</p>
      <p className="sr" role="status">{step >= 0 ? x.steps[step] : announce}</p>

      {sentId ? (
        <section className="card">
          <h2 ref={sentHead} tabIndex={-1}>{x.sentH}</h2>
          <p><NameIn text={x.sent(doc)} /></p>
          <a className="btn primary" href={link('messages', sentId)}>{x.seeMessage}</a>
        </section>
      ) : step >= 0 ? (
        <Card title={x.working}>
          <ol className="prep-steps">{x.steps.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'now' : undefined}>{s}</li>)}</ol>
        </Card>
      ) : !lines ? (
        <Card title={x.startH}>
          <p><NameIn text={x.start(who)} /></p>
          <button className="btn primary" onClick={start}>{x.startBtn}</button>
        </Card>
      ) : (
        <>
          <section className="card">
            <div className="card-head"><h2 ref={listHead} tabIndex={-1}>{x.listH}</h2><button className="btn ghost sm" onClick={() => { setLines(); setCaught(null) }}>{x.again}</button></div>
            <Reveal>{!groups.length && <p className="muted">{x.empty}</p>}</Reveal>
            <RevealList className="prep-group">{groups.map(g => (
              <div key={g.s}>
                <h3>{x.sections[g.s]}</h3>
                <ul className="list">
                  <RevealList as="li">{g.items.map(l => (
                    <Line key={l.id} line={l} text={wording(l)} source={sources.find(s => s.id === l.source)}
                      onRemove={() => remove(l.id)}
                      onSave={s => setLines(lines.map(y => (y.id === l.id ? { ...y, text: same(s), edited: true } : y)))}
                      onUrgent={() => log('URGENT_NOTICE_SHOWN', `appointment/${visit.id}`)} />
                  ))}</RevealList>
                </ul>
                {g.s === 'results' && <AskPractice about="result" providerId={visit.providerId} />}
              </div>
            ))}</RevealList>
          </section>

          <Concern visit={visit} sources={sources} full={lines.length >= MAX_LINES} onAdd={add} />

          <Card title={x.mistakeH}>
            <p>{x.mistakeLead}</p>
            <button className="btn ghost" onClick={() => setCaught(checkSources([mistake], sources).dropped[0] ?? null)}>{x.mistakeBtn}</button>
            <div role="status">
              <Reveal>{caught && <div className="prep-note warn caught"><p><strong>{x.mistakeCaught(caught.text[lang])}</strong></p><p><NameIn text={x.mistakeWhy(who)} /></p></div>}</Reveal>
            </div>
          </Card>

          <Card title={x.sendH}>
            <p className="prov prep-to"><ProviderPhoto id={visit.providerId} size={44} /><span><NameIn text={x.sendNote(doc)} /></span></p>
            <Reveal>{tooLong && <p className="error" role="alert">{x.tooLong}</p>}</Reveal>
            <button className="btn primary" disabled={!groups.length} onClick={send}>{x.send(doc)}</button>
          </Card>
        </>
      )}
    </div>
  )
}

function Line({ line, text, source, onSave, onRemove, onUrgent }: { line: PrepLine; text: string; source?: Source; onSave: (s: string) => void; onRemove: () => void; onUrgent: () => void }) {
  const { t } = useT()
  const x = t.prep
  const [draft, setDraft] = useState<string | null>(null)
  const [stop, setStop] = useState<Urgent>(null)
  const editBtn = useRef<HTMLButtonElement>(null)
  const close = () => { setDraft(null); setStop(null); setTimeout(() => editBtn.current?.focus(), 0) }
  const save = (e: FormEvent) => {
    e.preventDefault()
    const s = cleanText(draft ?? '', MAX_LINE).trim()
    if (!s) return
    const u = urgent(s)
    setStop(u)
    if (u) { onUrgent(); return }
    onSave(s)
    close()
  }
  if (draft !== null) return (
    <div className="prep-line"><form className="prep-edit" onSubmit={save}>
      <label>{x.editField}<textarea rows={2} maxLength={MAX_LINE} value={draft} autoFocus onChange={e => { setDraft(e.target.value); setStop(null) }} /></label>
      {stop && <UrgentNotice kind={stop} />}
      <div className="row"><button className="btn primary sm" disabled={!draft.trim()}>{x.save}</button><button type="button" className="btn ghost sm" onClick={close}>{x.cancel}</button></div>
    </form></div>
  )
  return (
    <div className="prep-line">
      <span><NameIn text={text} /><br />
        <span className="muted small">{x.from} {source ? <a href={sourceLink(source)}>{x.sources[source.kind]}</a> : x.fromYou}{line.edited && `, ${x.edited}`}</span>
      </span>
      <span className="row">
        {line.section !== 'results' && <button ref={editBtn} className="link-btn" aria-label={x.editLabel(text)} onClick={() => setDraft(text)}>{x.edit}</button>}
        <button className="link-btn" aria-label={x.removeLabel(text)} onClick={onRemove}>{x.remove}</button>
      </span>
    </div>
  )
}

type Reply = { kind: 'urgent'; what: NonNullable<Urgent> } | { kind: 'practice'; about: 'result' | 'medicine'; said: string } | { kind: 'ask'; q: FollowUpQuestion } | { kind: 'own' } | null

/** What the patient types is checked by the fixed rules first. The AI sees it only if they let it through. */
function Concern({ visit, sources, full, onAdd }: { visit: Appointment; sources: Source[]; full: boolean; onAdd: (text: Record<Lang, string>) => void }) {
  const { log } = usePortal()
  const { t, lang } = useT()
  const x = t.prep
  const [text, setText] = useState('')
  const [reply, setReply] = useState<Reply>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const question = useRef<HTMLFieldSetElement>(null)
  useEffect(() => { if (reply?.kind === 'ask') question.current?.focus() }, [reply])
  const done = (line: Record<Lang, string>, next: Reply = null) => { onAdd(line); setText(''); setReply(next); input.current?.focus() }

  const submit = async (said: string) => {
    const s = cleanText(said, MAX_LINE).trim()
    if (!s) return
    const u = urgent(s)
    if (u) { log('URGENT_NOTICE_SHOWN', `appointment/${visit.id}`); setReply({ kind: 'urgent', what: u }); return }
    const about = practiceOnly(s, sources)
    if (about) { setReply({ kind: 'practice', about, said: s }); return }
    const q = await assistant.followUp(visit.id, s)
    if (q) setReply({ kind: 'ask', q })
    else done(same(s), { kind: 'own' })
  }

  return (
    <section className="card form">
      <h2>{x.sections.mind}</h2>
      {full ? <p>{x.full}</p> : (
        <form onSubmit={e => { e.preventDefault(); submit(text) }}>
          <label htmlFor="mind">{x.mindLabel}</label>
          <p className="muted small" id="mind-hint">{x.mindHint}</p>
          <div className="row prep-examples">
            {examples(visit.id).map(e => <button key={e.en} type="button" className="btn ghost sm" onClick={() => { setText(e[lang]); submit(e[lang]) }}>{e[lang]}</button>)}
          </div>
          <textarea id="mind" ref={input} rows={2} maxLength={MAX_LINE} aria-describedby="mind-hint" value={text} onChange={e => { setText(e.target.value); setReply(null) }} />
          <button className="btn primary" disabled={!text.trim()}>{x.add}</button>
        </form>
      )}
      {reply?.kind === 'urgent' && <UrgentNotice kind={reply.what} onChange={() => { setReply(null); input.current?.focus() }} />}
      <div role="status">
        <Reveal>{reply?.kind === 'practice' && (
          <AskPractice about={reply.about} providerId={visit.providerId}>
            <button className="btn ghost sm" onClick={() => done(same(reply.said))}>{x.addQuestion}</button>
          </AskPractice>
        )}</Reveal>
        <Reveal>{reply?.kind === 'own' && <p className="note">{x.ownWords}</p>}</Reveal>
      </div>
      <Reveal>{reply?.kind === 'ask' && (
        <fieldset className="prep-ask" ref={question} tabIndex={-1}>
          <legend><Badge tone="info">{x.simulated}</Badge> {reply.q.ask[lang]}</legend>
          <div className="row">{reply.q.options.map(o => <button key={o.label.en} type="button" className="btn ghost sm" onClick={() => done(o.line)}>{o.label[lang]}</button>)}</div>
        </fieldset>
      )}</Reveal>
    </section>
  )
}
