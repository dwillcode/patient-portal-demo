import { isPreview, useConfig, DRAFT_KEY } from '../config/live'
import { noticeShows, parseConfig } from '../config/schema'
import { useT } from '../i18n'
import { Reveal } from './Reveal'
import { NameIn } from './PersonLink'

function draftReady() {
  try { return !!parseConfig(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null')?.config) } catch { return false }
}

/** The preview bar and the practice's own notice, both set in the admin app. `linked` marks names, which needs a signed-in account. */
export function SiteNotices({ linked }: { linked?: boolean }) {
  const { notice } = useConfig()
  const { t, lang } = useT()
  const text = (lang === 'es' && notice.es) || notice.en
  const l = lang === 'es' && notice.es ? 'es' : 'en'
  return (
    <>
      {isPreview() && <p className="preview-bar" role="note"><strong>{t.site.preview}</strong> {draftReady() ? t.site.previewBody : t.site.previewBad}</p>}
      <div role="status">
        <Reveal>{noticeShows(notice) && <p className="site-notice"><strong>{t.site.notice}</strong> <span lang={l}>{linked ? <NameIn text={text} /> : text}</span></p>}</Reveal>
      </div>
    </>
  )
}
