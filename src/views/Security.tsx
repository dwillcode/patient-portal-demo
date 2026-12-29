import { OnThisPage } from '../components/Jump'
import { Reveal } from '../components/Reveal'
import { Terms } from '../components/Terms'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { personas } from '../data/households'
import { audit, AuditLog, type AuditEntry } from '../security/audit'
import { encryptString, rawDraft, vaultOpen } from '../security/vault'
import { usePortal } from '../store'
import { Badge, Card, PageHead } from '../components/ui'
import { useT, localeTag } from '../i18n'

const CITES = ['§164.312(a)', '§164.312(b)', '§164.312(c)', '§164.312(d)', '§164.312(e)']

const headers = [
  ['Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"],
  ['Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload'],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'no-referrer'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'],
  ['Cache-Control', ''],
]

export function Security() {
  const { timeoutMin, persona } = usePortal()
  const { t } = useT()
  const x = t.security
  const entries = useSyncExternalStore(cb => audit.subscribe(cb), () => audit.list())
  // What this person did, and what anyone did on their own record. Other people's activity isn't theirs to see.
  const own = `Patient/${persona.access[0].recordId}`
  const mine = entries.filter(e => e.actor === persona.user.id || e.resource === own || e.resource.startsWith(`${own}/`))
  const [check, setCheck] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null)
  const [sample, setSample] = useState(x.sample)
  const [cipher, setCipher] = useState('')
  const draft = rawDraft('compose')

  useEffect(() => {
    if (!vaultOpen()) return
    let live = true
    encryptString(sample).then(c => { if (live) setCipher(c) })
    return () => { live = false }
  }, [sample])

  const verify = async () => {
    const broken = await AuditLog.verify(entries)
    setCheck(broken === null
      ? { kind: 'ok', text: x.intact(entries.length) }
      : { kind: 'bad', text: x.broken(broken) })
  }
  const tamper = async () => {
    if (entries.length < 3) { setCheck({ kind: 'bad', text: x.needEntries }); return }
    const copy: AuditEntry[] = entries.map(e => ({ ...e }))
    const i = Math.floor(copy.length / 2)
    copy[i] = { ...copy[i], resource: 'nothing-to-see-here' }
    const broken = await AuditLog.verify(copy)
    setCheck({ kind: 'bad', text: x.caught(copy[i].seq, broken!) })
  }

  return (
    <>
      <PageHead title={x.title} lead={x.lead} />
      <OnThisPage />

      <div className="grid2">
        <Card title={x.session}>
          <dl className="facts">
            <div><dt>{x.secondFactor}</dt><dd><Badge tone="good">{x.verified}</Badge></dd></div>
            <div><dt>{x.drafts}</dt><dd>{vaultOpen() ? <Badge tone="good">{x.keyInMemory}</Badge> : <Badge tone="bad">{x.closed}</Badge>}</dd></div>
            <div><dt>{x.timeoutLabel}</dt><dd>{x.minutes(timeoutMin)} · <a href="#settings">{t.settings.shortcut}</a></dd></div>
          </dl>
          <p className="muted small">{x.timeoutTip}</p>
        </Card>

        <Card title={x.encryption}>
          <label>{x.typeAnything}
            <input value={sample} onChange={e => setSample(e.target.value)} maxLength={200} />
          </label>
          <p className="tile-k"><Terms text={x.stored} /></p>
          <code className="cipher">{cipher || '…'}</code>
          {draft && <><p className="tile-k">{x.draftStored}</p><code className="cipher">{draft.slice(0, 160)}{draft.length > 160 ? '…' : ''}</code></>}
          <p className="muted small">{x.keyNote}</p>
        </Card>
      </div>

      <Card title={x.log} stop="log" aside={<div className="row"><button className="btn sm primary" onClick={verify}>{x.verify}</button><button className="btn sm ghost" onClick={tamper}>{x.tamper}</button></div>}>
        <Reveal>{check && <p className={`check ${check.kind}`} role="status">{check.text}</p>}</Reveal>
        <div className="scroll log" tabIndex={0} role="region" aria-label={x.logAria}>
          <table>
            <thead><tr>{x.cols.map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {[...mine].reverse().map(e => (
                <tr key={e.seq}>
                  <td>{e.seq}</td>
                  <td className="nowrap">{new Date(e.ts).toLocaleTimeString(localeTag(), { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</td>
                  <td className="nowrap">{e.actor === persona.user.id ? x.you : personas.find(p => p.user.id === e.actor)?.user.name ?? e.actor}</td>
                  <td>{x.events[e.action] ?? e.action}</td>
                  <td className="mono">{e.resource}</td>
                  <td className="mono hash" title={e.hash}>{e.hash.slice(0, 10)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={x.hipaa}>
        <div className="safeguards">
          {x.safeguards.map((s, i) => (
            <article key={s.rule} className="sg">
              <h3>{s.rule} <span className="muted small">{CITES[i]}</span></h3>
              <p><Badge tone="info">{x.inDemo}</Badge> <Terms text={s.demo} /></p>
              <p><Badge>{x.inProd}</Badge> <Terms text={s.prod} /></p>
            </article>
          ))}
        </div>
        <p className="muted small"><Terms text={x.hipaaNote} /></p>
      </Card>

      <Card title={x.headers}>
        <div className="scroll" tabIndex={0} role="region" aria-label={x.headersAria}><table><tbody>{headers.map(([k, v]) => <tr key={k}><th scope="row" className="nowrap">{k}</th><td className="mono">{k === 'Cache-Control' ? x.noStore : v}</td></tr>)}</tbody></table></div>
        <p className="muted small">{x.headersNote}</p>
      </Card>
    </>
  )
}
