import { OnThisPage } from '../components/Jump'
import { Card, PageHead } from '../components/ui'
import { useDefinition } from '../components/Terms'
import { useT } from '../i18n'
import { glossary, type Group } from '../i18n/glossary'

const GROUPS: Group[] = ['results', 'care', 'billing', 'tech']

/** Every term the portal explains, including ones inside links and messages, where a definition button can't go. */
export function Glossary() {
  const { t, tag } = useT()
  const define = useDefinition()
  const x = t.glossary
  return (
    <>
      <PageHead stop="way" title={x.title} lead={x.lead} plain />
      <OnThisPage />
      {GROUPS.map(g => (
        <Card key={g} title={x.groups[g]} plain>
          <dl className="glossary">
            {glossary.filter(e => e.group === g).map(e => ({ id: e.id, ...define(e.id) }))
              .sort((a, b) => a.term.localeCompare(b.term, tag))
              .map(e => <div key={e.id} data-entry={e.id}><dt>{e.term}</dt><dd>{e.def}</dd></div>)}
          </dl>
        </Card>
      ))}
      <p className="muted small">{x.note}</p>
    </>
  )
}
