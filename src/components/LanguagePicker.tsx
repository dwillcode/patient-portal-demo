import { useConfig } from '../config/live'
import { languages, useT, type Lang } from '../i18n'
import { cx } from '../lib'

/** Language picker. Each option names its language in that language, marked with lang so screen readers say it right. */
export function LanguagePicker({ onChange, className }: { onChange?: (l: Lang) => void; className?: string }) {
  const { lang, setLang, t } = useT()
  const { features } = useConfig()
  // While Spanish is off, someone already reading in Spanish keeps the choice until they sign out.
  const choices = (Object.keys(languages) as Lang[]).filter(l => l !== 'es' || features.spanish || lang === 'es')
  if (choices.length < 2) return null
  return (
    <label className={cx('lang-pick', className)}>
      <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" /></svg>
      <span className="sr">{t.lang.label}</span>
      <select value={lang} onChange={e => { const l = e.target.value as Lang; setLang(l); onChange?.(l) }}>
        {choices.map(k => <option key={k} value={k} lang={languages[k].tag.slice(0, 2)}>{languages[k].name}</option>)}
      </select>
    </label>
  )
}

