import { useEffect, useRef, useState, type FormEvent } from 'react'
import { addPharmacy, editPharmacy, ownPharmacies, PHARMACIES, pharmacyOf, removePharmacy, setPharmacy, useChoices, type Pharmacy } from '../choices'
import { useT } from '../i18n'
import { cleanText } from '../security/sanitize'
import { usePortal } from '../store'
import { Radio } from './Radio'
import { Reveal } from './Reveal'

type Editing = { id?: string } | null

/** Where refills go: the clinic's list, and any the patient added, which they can also edit or remove. */
export function PharmacyPicker() {
  const { recordId, log, toast } = usePortal()
  const { t } = useT()
  const x = t.choices, f = t.pharmacyForm
  const c = useChoices()
  const chosen = pharmacyOf(c, recordId), own = ownPharmacies(c, recordId)
  const [editing, setEditing] = useState<Editing>(null)
  const root = useRef<HTMLDivElement>(null)
  // Names and addresses someone types never reach the log.
  const pick = (p: Pharmacy) => { setPharmacy(recordId, p.id); log('PHARMACY_CHANGED', `pharmacy/${p.id}`); toast(x.savedAs(p.name)) }
  const focus = (sel: string) => setTimeout(() => root.current?.querySelector<HTMLElement>(sel)?.focus(), 0)
  const close = () => { focus(editing?.id ? `[data-edit="${editing.id}"]` : '[data-add]'); setEditing(null) }
  const save = (v: Omit<Pharmacy, 'id'>) => {
    const id = editing?.id ?? addPharmacy(recordId, v)
    if (editing?.id) editPharmacy(recordId, id, v)
    log('PHARMACY_CHANGED', `pharmacy/${id}/${editing?.id ? 'edited' : 'added'}`)
    toast(editing?.id ? x.savedAs(v.name) : f.added(v.name))
    setEditing(null)
    focus(`input[name=pharmacy][value="${id}"]`)
  }
  const remove = (p: Pharmacy) => {
    const next = removePharmacy(recordId, p.id)
    log('PHARMACY_CHANGED', `pharmacy/${p.id}/removed`)
    toast(f.removed(p.name, next.name))
    setEditing(null)
    focus('[data-add]')
  }
  return (
    <div ref={root}>
      <fieldset className="setting">
        <legend>{x.pharmacyQ}</legend>
        {PHARMACIES.map(p => <Radio key={p.id} name="pharmacy" value={p.id} checked={chosen.id === p.id} label={p.name} hint={p.address || x.byMail} onChange={() => pick(p)} />)}
        {own.map(p => (
          <div key={p.id} className="own-pharmacy">
            <Radio name="pharmacy" value={p.id} checked={chosen.id === p.id} label={p.name} hint={[p.address, p.phone].filter(Boolean).join(' · ')} onChange={() => pick(p)} />
            <div className="row">
              <button type="button" className="btn ghost sm" data-edit={p.id} onClick={() => setEditing({ id: p.id })}>{f.edit}<span className="sr">: {p.name}</span></button>
              <button type="button" className="btn ghost sm" onClick={() => remove(p)}>{f.remove}<span className="sr">: {p.name}</span></button>
            </div>
          </div>
        ))}
      </fieldset>
      {!editing && <button type="button" className="btn ghost" data-add onClick={() => setEditing({})}>{f.add}</button>}
      <Reveal>{editing && <PharmacyForm key={editing.id ?? 'new'} at={own.find(p => p.id === editing.id)} onSave={save} onCancel={close} />}</Reveal>
    </div>
  )
}

function PharmacyForm({ at, onSave, onCancel }: { at?: Pharmacy; onSave: (v: Omit<Pharmacy, 'id'>) => void; onCancel: () => void }) {
  const { t } = useT()
  const f = t.pharmacyForm
  const [v, setV] = useState({ name: at?.name ?? '', address: at?.address ?? '', phone: at?.phone ?? '' })
  const [bad, setBad] = useState<{ name?: string; address?: string; phone?: string }>({})
  const head = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null)
  useEffect(() => { head.current?.focus() }, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = { name: v.name.trim(), address: v.address.trim(), phone: v.phone.trim() }
    const digits = clean.phone.replace(/\D/g, '')
    const wrong = {
      ...(!clean.name && { name: f.needName }),
      ...(!clean.address && { address: f.needAddress }),
      ...(clean.phone && !/^1?\d{10}$/.test(digits) && { phone: f.badPhone }),
    }
    setBad(wrong)
    const first = Object.keys(wrong)[0]
    if (first) { form.current?.querySelector<HTMLElement>(`[name="pharmacy-${first}"]`)?.focus(); return }
    onSave(clean)
  }
  const field = (k: 'name' | 'address' | 'phone', label: string, max: number, type = 'text') => (
    <div>
      <label htmlFor={`pharmacy-${k}`}>{label}{k === 'phone' && <span className="muted"> {f.optional}</span>}</label>
      <input id={`pharmacy-${k}`} name={`pharmacy-${k}`} type={type} autoComplete="off" maxLength={max} required={k !== 'phone'} value={v[k]} aria-invalid={!!bad[k] || undefined} aria-describedby={bad[k] ? `pharmacy-${k}-err` : undefined}
        onChange={e => { setV({ ...v, [k]: cleanText(e.target.value, max) }); setBad({ ...bad, [k]: undefined }) }} />
      {bad[k] && <p id={`pharmacy-${k}-err`} className="error" role="alert">{bad[k]}</p>}
    </div>
  )
  return (
    <form ref={form} className="pharmacy-form" onSubmit={submit} noValidate>
      <h3 ref={head} tabIndex={-1}>{at ? f.editTitle(at.name) : f.add}</h3>
      {field('name', f.name, 80)}
      {field('address', f.address, 120)}
      {field('phone', f.phone, 20, 'tel')}
      <p className="muted small"><strong>{t.choices.simulated}</strong> {f.note}</p>
      <div className="row"><button className="btn primary">{at ? f.save : f.saveNew}</button><button type="button" className="btn ghost" onClick={onCancel}>{f.cancel}</button></div>
    </form>
  )
}
