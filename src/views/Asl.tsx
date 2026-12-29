import { Terms } from '../components/Terms'
import { Card, PageHead } from '../components/ui'
import { useT } from '../i18n'
import { link } from '../nav'
import { usePortal } from '../store'

/** Where each video's words send people. The emergency one goes nowhere: nothing should come between them and 911. */
const GO = { needs: ['choices', 'needs'], results: ['results', ''], video: ['appointments', ''] } as const

/**
 * #asl: the place for videos in American Sign Language. They have to be made
 * by a fluent Deaf signer, so until then the page says there are none and
 * shows the words each one will sign.
 */
export function Asl() {
  const { canSee } = usePortal()
  const { t } = useT()
  const x = t.asl
  return (
    <>
      <PageHead title={x.title} lead={x.lead} />
      <p className="note"><strong>{x.noneH}</strong> {x.none}</p>
      {x.videos.map(v => {
        const go = v.id === 'emergency' ? undefined : GO[v.id]
        return (
          <Card key={v.id} title={v.title}>
            <p><span className="badge">{x.notYet}</span></p>
            <h3 className="small">{x.words}</h3>
            {v.says.map(s => <p key={s}><Terms text={s} /></p>)}
            {go && canSee(go[0]) && <a className="btn ghost sm" href={link(go[0], go[1])}>{v.go}</a>}
          </Card>
        )
      })}
      <p className="muted small">{x.later}</p>
    </>
  )
}
