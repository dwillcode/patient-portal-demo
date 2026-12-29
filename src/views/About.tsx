import { OnThisPage } from '../components/Jump'
import { GuideSwitch } from '../guide/Guide'
import { Terms } from '../components/Terms'
import { Card, PageHead } from '../components/ui'
import { useT } from '../i18n'

export function About() {
  const { t } = useT()
  const x = t.about
  return (
    <>
      <PageHead title={x.title} lead={x.lead} />
      <OnThisPage />
      <Card title={t.guide.title}><GuideSwitch /></Card>
      <Card title={x.workflow}>
        <ol className="steps">{x.steps.map((s, i) => <li key={s.t}><span className="step-n" aria-hidden="true">{i + 1}</span><div><strong>{s.t}</strong><p><Terms text={s.d} /></p></div></li>)}</ol>
      </Card>
      <div className="grid2">
        <Card title={x.stack}>
          <ul className="plain">{x.stackItems.map(s => <li key={s}><Terms text={s} /></li>)}</ul>
        </Card>
        <Card title={x.next}>
          <ul className="plain">{x.roadmap.map(r => <li key={r}><Terms text={r} /></li>)}</ul>
        </Card>
      </div>
      <Card title={x.a11y}>
        <p><Terms text={x.a11yIntro} /></p>
        <ul className="plain">{x.a11yItems.map(s => <li key={s}><Terms text={s} /></li>)}</ul>
        <p className="muted small">{x.a11yNot}</p>
      </Card>
      <Card title={x.real}>
        <table className="stack">
          <thead><tr>{x.realCols.map(c => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{x.realRows.map(([a, b, c]) => <tr key={a}><td><Terms text={a} /></td><td><Terms text={b} /></td><td><Terms text={c} /></td></tr>)}</tbody>
        </table>
      </Card>
    </>
  )
}
